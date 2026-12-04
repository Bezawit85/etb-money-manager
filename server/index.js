const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Joi = require("joi");
const { PrismaClient } = require("@prisma/client");
require("dotenv").config();

const auth = require("./middleware/auth");
const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4000;

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, db: "postgresql", currency: "ETB" });
});

// Register + default ETB wallets & categories
app.post("/api/auth/register", async (req, res) => {
  const schema = Joi.object({
    name: Joi.string().min(2).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  const existing = await prisma.user.findUnique({
    where: { email: value.email },
  });
  if (existing)
    return res.status(409).json({ message: "Email already in use" });

  const passwordHash = await bcrypt.hash(value.password, 10);
  const user = await prisma.user.create({
    data: {
      name: value.name,
      email: value.email,
      passwordHash,
      wallets: {
        create: [
          { name: "Cash", type: "CASH", balance: 0 },
          { name: "Telebirr", type: "MOBILE_MONEY", balance: 0 },
          { name: "CBE", type: "BANK", balance: 0 },
        ],
      },
      categories: {
        create: [
          { name: "Transport", monthlyBudget: 0 },
          { name: "Food", monthlyBudget: 0 },
          { name: "Bills", monthlyBudget: 0 },
        ],
      },
    },
  });

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res
    .status(201)
    .json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// Login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  });
});

// Wallets
app.get("/api/wallets", auth, async (req, res) => {
  const wallets = await prisma.wallet.findMany({
    where: { userId: req.userId },
    orderBy: { id: "asc" },
  });
  res.json(wallets);
});

app.post("/api/wallets", auth, async (req, res) => {
  const schema = Joi.object({
    name: Joi.string().min(1).max(60).required(),
    type: Joi.string().valid("CASH", "BANK", "MOBILE_MONEY").default("CASH"),
    balance: Joi.number().min(0).default(0),
    isSavings: Joi.boolean().default(false),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  const wallet = await prisma.wallet.create({
    data: { ...value, userId: req.userId },
  });
  res.status(201).json(wallet);
});

app.patch("/api/wallets/:id", auth, async (req, res) => {
  const walletId = Number(req.params.id);
  if (Number.isNaN(walletId)) {
    return res.status(400).json({ message: "Invalid wallet id" });
  }

  const schema = Joi.object({
    name: Joi.string().min(1).max(60),
    type: Joi.string().valid("CASH", "BANK", "MOBILE_MONEY"),
    balance: Joi.number(),
    isSavings: Joi.boolean(),
  }).min(1);

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  const existing = await prisma.wallet.findFirst({
    where: { id: walletId, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ message: "Wallet not found" });

  const updated = await prisma.wallet.update({
    where: { id: walletId },
    data: value,
  });
  res.json(updated);
});

app.delete("/api/wallets/:id", auth, async (req, res) => {
  const walletId = Number(req.params.id);
  if (Number.isNaN(walletId)) {
    return res.status(400).json({ message: "Invalid wallet id" });
  }

  const existing = await prisma.wallet.findFirst({
    where: { id: walletId, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ message: "Wallet not found" });

  await prisma.wallet.delete({ where: { id: walletId } });
  res.json({ ok: true });
});

// Transactions (INCOME | EXPENSE | TRANSFER)
app.get("/api/transactions", auth, async (req, res) => {
  const where = { userId: req.userId };
  if (req.query.walletId) where.walletId = Number(req.query.walletId);
  if (req.query.categoryId) where.categoryId = Number(req.query.categoryId);
  if (req.query.type) where.type = String(req.query.type);

  const txns = await prisma.transaction.findMany({
    where,
    include: {
      wallet: { select: { id: true, name: true, type: true } },
      toWallet: { select: { id: true, name: true, type: true } },
      category: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
  });
  res.json(txns);
});

app.post("/api/transactions", auth, async (req, res) => {
  const schema = Joi.object({
    walletId: Joi.number().integer().required(),
    toWalletId: Joi.number().integer().allow(null),
    categoryId: Joi.number().integer().allow(null),
    type: Joi.string().valid("INCOME", "EXPENSE", "TRANSFER").required(),
    amount: Joi.number().positive().required(),
    note: Joi.string().max(255).allow("", null),
    date: Joi.date().optional(),
  });
  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const created = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findFirst({
        where: { id: value.walletId, userId: req.userId },
      });
      if (!wallet) throw new Error("WALLET_NOT_FOUND");

      const amt = Number(value.amount);
      if (value.type === "EXPENSE") {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: amt } },
        });
      } else if (value.type === "INCOME") {
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: amt } },
        });
      } else if (value.type === "TRANSFER") {
        if (!value.toWalletId) throw new Error("MISSING_TO_WALLET");
        const dest = await tx.wallet.findFirst({
          where: { id: value.toWalletId, userId: req.userId },
        });
        if (!dest) throw new Error("DEST_NOT_FOUND");
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: amt } },
        });
        await tx.wallet.update({
          where: { id: dest.id },
          data: { balance: { increment: amt } },
        });
      }

      return tx.transaction.create({
        data: {
          userId: req.userId,
          walletId: value.walletId,
          toWalletId: value.toWalletId ?? null,
          categoryId: value.categoryId ?? null,
          type: value.type,
          amount: amt,
          note: value.note ?? null,
          date: value.date ?? new Date(),
        },
      });
    });

    res.status(201).json(created);
  } catch (err) {
    if (err.message === "WALLET_NOT_FOUND")
      return res.status(404).json({ message: "Wallet not found" });
    if (err.message === "DEST_NOT_FOUND")
      return res.status(404).json({ message: "Destination wallet not found" });
    if (err.message === "MISSING_TO_WALLET")
      return res
        .status(400)
        .json({ message: "toWalletId is required for transfer" });
    res.status(500).json({ message: "Failed to record transaction" });
  }
});

app.delete("/api/transactions/:id", auth, async (req, res) => {
  const txId = Number(req.params.id);
  if (Number.isNaN(txId)) {
    return res.status(400).json({ message: "Invalid transaction id" });
  }

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findFirst({
        where: { id: txId, userId: req.userId },
      });
      if (!existing) throw new Error("NOT_FOUND");

      const amt = Number(existing.amount);

      if (existing.type === "EXPENSE") {
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: { increment: amt } },
        });
      } else if (existing.type === "INCOME") {
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: { decrement: amt } },
        });
      } else if (existing.type === "TRANSFER" && existing.toWalletId) {
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: { increment: amt } },
        });
        await tx.wallet.update({
          where: { id: existing.toWalletId },
          data: { balance: { decrement: amt } },
        });
      }

      await tx.transaction.delete({ where: { id: txId } });
    });

    res.json({ ok: true });
  } catch (err) {
    if (err.message === "NOT_FOUND") {
      return res.status(404).json({ message: "Transaction not found" });
    }
    res.status(500).json({ message: "Failed to delete transaction" });
  }
});

// Update monthly salary
app.patch("/api/auth/salary", auth, async (req, res) => {
  const monthlySalary = Number(req.body.monthlySalary);
  if (Number.isNaN(monthlySalary) || monthlySalary < 0) {
    return res.status(400).json({ message: "Invalid salary" });
  }
  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { monthlySalary },
    select: { id: true, name: true, email: true, monthlySalary: true },
  });
  res.json(user);
});

// Fixed costs (rent, groceries, etc.)
app.get("/api/bills", auth, async (req, res) => {
  const bills = await prisma.recurringBill.findMany({
    where: { userId: req.userId },
    orderBy: { dueDay: "asc" },
  });
  res.json(bills);
});

app.post("/api/bills", auth, async (req, res) => {
  const { title, amount, walletId, categoryId, dueDay } = req.body;
  if (!title || !amount || !walletId) {
    return res
      .status(400)
      .json({ message: "title, amount, and walletId are required" });
  }
  const bill = await prisma.recurringBill.create({
    data: {
      userId: req.userId,
      title,
      amount: Number(amount),
      walletId: Number(walletId),
      categoryId: categoryId ? Number(categoryId) : null,
      dueDay: Number(dueDay) || 1,
    },
  });
  res.status(201).json(bill);
});

// Safe-to-Spend summary: Today, This Week, This Month
app.get("/api/summary", auth, async (req, res) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentDay = now.getDate();
  const daysLeftInMonth = Math.max(daysInMonth - currentDay + 1, 1);

  // Days left until end of current week (Sunday = 0 -> 7 days)
  const dayOfWeek = now.getDay(); // 0 (Sun) - 6 (Sat)
  const daysLeftInWeek = Math.min(
    daysLeftInMonth,
    dayOfWeek === 0 ? 1 : 8 - dayOfWeek,
  );

  const monthStart = new Date(year, month, 1);
  const weekStart = new Date(
    year,
    month,
    currentDay - (dayOfWeek === 0 ? 6 : dayOfWeek - 1),
  );
  const todayStart = new Date(year, month, currentDay);

  const [user, wallets, bills, monthExpenses, weekExpenses, todayExpenses] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: req.userId },
        select: { monthlySalary: true },
      }),
      prisma.wallet.findMany({ where: { userId: req.userId } }),
      prisma.recurringBill.findMany({
        where: { userId: req.userId, isPaidThisMonth: false },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: req.userId,
          type: "EXPENSE",
          date: { gte: monthStart },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: req.userId,
          type: "EXPENSE",
          date: { gte: weekStart },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          userId: req.userId,
          type: "EXPENSE",
          date: { gte: todayStart },
        },
        _sum: { amount: true },
      }),
    ]);

  // Spendable balance excludes savings/emergency wallets
  const spendableBalance = wallets
    .filter((w) => !w.isSavings)
    .reduce((sum, w) => sum + Number(w.balance), 0);

  const savingsBalance = wallets
    .filter((w) => w.isSavings)
    .reduce((sum, w) => sum + Number(w.balance), 0);

  const unpaidFixedCosts = bills.reduce((sum, b) => sum + Number(b.amount), 0);
  const spentThisMonth = Number(monthExpenses._sum.amount || 0);
  const spentThisWeek = Number(weekExpenses._sum.amount || 0);
  const spentToday = Number(todayExpenses._sum.amount || 0);

  // Net pool available for discretionary spending after unpaid fixed costs
  const netAvailableForMonth = Math.max(spendableBalance - unpaidFixedCosts, 0);
  const dailyAllowance = netAvailableForMonth / daysLeftInMonth;
  const weeklyAllowance = Math.min(
    netAvailableForMonth,
    dailyAllowance * daysLeftInWeek,
  );

  res.json({
    currency: "ETB",
    monthlySalary: Number(user?.monthlySalary || 0),
    spendableBalance,
    savingsBalance,
    unpaidFixedCosts,
    leftForMonth: netAvailableForMonth,
    leftForWeek: Math.max(weeklyAllowance - spentThisWeek, 0),
    leftForToday: Math.max(dailyAllowance - spentToday, 0),
    spentToday,
    spentThisWeek,
    spentThisMonth,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
