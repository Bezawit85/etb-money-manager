"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, CalendarClock } from "lucide-react";
import { api } from "../lib/api";
import type { WalletItem } from "./WalletsView";

interface RecurringBill {
  id: number;
  title: string;
  amount: number | string;
  dueDay: number;
  isPaidThisMonth: boolean;
  walletId: number;
}

interface FixedCostsViewProps {
  wallets: WalletItem[];
  formatEtb: (val: number | string | undefined) => string;
}

const inputCls =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-[#ECECEF] placeholder:text-[#5E5E68] [color-scheme:dark] transition focus:border-[#E5262B]/60 focus:ring-2 focus:ring-[#E5262B]/20 focus:outline-none";

export function FixedCostsView({ wallets, formatEtb }: FixedCostsViewProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("1");
  const [walletId, setWalletId] = useState("");

  const { data: bills = [] } = useQuery<RecurringBill[]>({
    queryKey: ["bills"],
    queryFn: async () => (await api.get<RecurringBill[]>("/bills")).data,
  });

  const addBill = useMutation({
    mutationFn: async () =>
      (
        await api.post("/bills", {
          title: title.trim(),
          amount: Number(amount),
          dueDay: Number(dueDay) || 1,
          walletId: Number(walletId),
        })
      ).data,
    onSuccess: () => {
      setTitle("");
      setAmount("");
      queryClient.invalidateQueries({ queryKey: ["bills"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || !amount || !walletId) return;
    addBill.mutate();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
        <h2 className="font-semibold text-[#F4F4F6] mb-1">Add fixed cost</h2>
        <p className="text-xs text-[#7C7C86] mb-5">
          Rent, groceries and other monthly costs are reserved from what you can
          spend.
        </p>
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Item (e.g. House rent)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputCls}
          />

          <input
            type="number"
            step="0.01"
            min="1"
            required
            placeholder="Monthly amount (ETB)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${inputCls} num`}
          />

          <select
            required
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className={inputCls}
          >
            <option value="">Select wallet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            max="31"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            placeholder="Due day (1-31)"
            className={`${inputCls} num`}
          />

          <button
            type="submit"
            disabled={addBill.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F03A3F] to-[#C41A1F] hover:brightness-110 text-white text-sm font-semibold px-4 py-2.5 shadow-[0_8px_24px_-8px_rgba(229,38,43,0.7)] transition disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
          >
            <Plus className="w-4 h-4" />
            <span>{addBill.isPending ? "Saving..." : "Add fixed cost"}</span>
          </button>
        </form>
      </section>

      <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
        <h2 className="font-semibold text-[#F4F4F6] mb-4">
          Monthly fixed costs
        </h2>
        {bills.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="w-11 h-11 rounded-2xl bg-white/[0.04] flex items-center justify-center text-[#6B6B75]">
              <CalendarClock className="w-5 h-5" />
            </div>
            <p className="text-sm text-[#7C7C86] max-w-xs">
              No fixed costs yet. Add rent or groceries above so they are
              reserved from your safe-to-spend amount.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {bills.map((b) => (
              <div
                key={b.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-white/[0.05] flex flex-col items-center justify-center leading-none">
                    <span className="text-[9px] text-[#7C7C86]">Due</span>
                    <span className="text-sm font-semibold text-[#ECECEF] num mt-0.5">
                      {b.dueDay}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#ECECEF] truncate">
                      {b.title}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        b.isPaidThisMonth
                          ? "bg-emerald-400/10 text-emerald-400"
                          : "bg-[#E5262B]/10 text-[#F05257]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          b.isPaidThisMonth ? "bg-emerald-400" : "bg-[#F05257]"
                        }`}
                      />
                      {b.isPaidThisMonth ? "Paid this month" : "Unpaid"}
                    </span>
                  </div>
                </div>
                <span className="text-sm font-semibold text-[#F4F4F6] num shrink-0">
                  {formatEtb(b.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
