"use client";

import { useState, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  ArrowLeftRight,
  Trash2,
  Inbox,
} from "lucide-react";
import { api } from "../lib/api";
import type { WalletItem } from "./WalletsView";

export interface TransactionItem {
  id: number;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number | string;
  note: string | null;
  date: string;
  wallet?: { id: number; name: string };
  toWallet?: { id: number; name: string } | null;
}

interface CreateTxPayload {
  type: "EXPENSE" | "INCOME" | "TRANSFER";
  amount: number;
  walletId: number;
  toWalletId?: number | null;
  categoryId?: number | null;
  note: string;
}

interface TransactionsViewProps {
  transactions: TransactionItem[];
  wallets: WalletItem[];
  formatEtb: (val: number | string | undefined) => string;
  showForm?: boolean;
  showAllByDefault?: boolean;
}

const TYPE_LABEL = {
  ALL: "All",
  EXPENSE: "Expense",
  INCOME: "Income",
  TRANSFER: "Transfer",
} as const;

const inputCls =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-[#ECECEF] placeholder:text-[#5E5E68] [color-scheme:dark] transition focus:border-[#E5262B]/60 focus:ring-2 focus:ring-[#E5262B]/20 focus:outline-none";

export function TransactionsView({
  transactions,
  wallets,
  formatEtb,
  showForm = true,
  showAllByDefault = true,
}: TransactionsViewProps) {
  const queryClient = useQueryClient();

  const [txType, setTxType] = useState<"EXPENSE" | "INCOME" | "TRANSFER">(
    "EXPENSE",
  );
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [walletId, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [filterType, setFilterType] = useState<
    "ALL" | "EXPENSE" | "INCOME" | "TRANSFER"
  >("ALL");

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["summary"] });
    queryClient.invalidateQueries({ queryKey: ["wallets"] });
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
  };

  const createTx = useMutation({
    mutationFn: async (payload: CreateTxPayload) =>
      (await api.post("/transactions", payload)).data,
    onSuccess: () => {
      setAmount("");
      setNote("");
      setToWalletId("");
      refreshAll();
    },
  });

  const deleteTx = useMutation({
    mutationFn: async (id: number) =>
      (await api.delete(`/transactions/${id}`)).data,
    onSuccess: () => {
      refreshAll();
    },
  });

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amount || !walletId) return;

    createTx.mutate({
      type: txType,
      amount: Number(amount),
      walletId: Number(walletId),
      toWalletId:
        txType === "TRANSFER" && toWalletId ? Number(toWalletId) : null,
      categoryId: null,
      note: note.trim(),
    });
  }

  const filtered = transactions.filter((tx) =>
    filterType === "ALL" ? true : tx.type === filterType,
  );
  const visibleList = showAllByDefault ? filtered : filtered.slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Manual entry */}
      {showForm && (
        <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className="font-semibold text-[#F4F4F6]">New entry</h2>
            <div
              role="tablist"
              className="flex rounded-xl bg-white/[0.04] p-1 gap-1"
            >
              {(["EXPENSE", "INCOME", "TRANSFER"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={txType === t}
                  onClick={() => setTxType(t)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    txType === t
                      ? t === "EXPENSE"
                        ? "bg-[#E5262B]/15 text-[#F05257]"
                        : t === "INCOME"
                          ? "bg-emerald-400/15 text-emerald-400"
                          : "bg-white/10 text-[#ECECEF]"
                      : "text-[#8A8A94] hover:text-[#ECECEF]"
                  }`}
                >
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className={inputCls}
              required
            >
              <option value="">
                {txType === "TRANSFER" ? "From wallet" : "Select wallet"}
              </option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isSavings ? "(Savings)" : ""}
                </option>
              ))}
            </select>

            {txType === "TRANSFER" && (
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className={inputCls}
                required
              >
                <option value="">To wallet</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.isSavings ? "(Savings)" : ""}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              placeholder="Note (e.g. Taxi, Food)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputCls}
            />

            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Amount (ETB)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${inputCls} num`}
              required
            />

            <button
              type="submit"
              disabled={createTx.isPending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F03A3F] to-[#C41A1F] hover:brightness-110 text-white text-sm font-semibold px-4 py-2.5 shadow-[0_8px_24px_-8px_rgba(229,38,43,0.7)] transition disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
            >
              <Plus className="w-4 h-4" />
              <span>{createTx.isPending ? "Saving..." : "Save"}</span>
            </button>
          </form>
        </section>
      )}

      {/* List */}
      <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-semibold text-[#F4F4F6]">
            {showAllByDefault ? "All transactions" : "Recent transactions"}
          </h2>

          {showAllByDefault && (
            <div className="flex rounded-xl bg-white/[0.04] p-1 gap-1 overflow-x-auto">
              {(["ALL", "EXPENSE", "INCOME", "TRANSFER"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilterType(f)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    filterType === f
                      ? "bg-white/10 text-[#ECECEF]"
                      : "text-[#8A8A94] hover:text-[#ECECEF]"
                  }`}
                >
                  {TYPE_LABEL[f]}
                </button>
              ))}
            </div>
          )}
        </div>

        {visibleList.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="w-11 h-11 rounded-2xl bg-white/[0.04] flex items-center justify-center text-[#6B6B75]">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-sm text-[#7C7C86] max-w-xs">
              No transactions yet. Log an expense, income or transfer to see it
              here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {visibleList.map((tx) => {
              const isIncome = tx.type === "INCOME";
              const isTransfer = tx.type === "TRANSFER";
              return (
                <div
                  key={tx.id}
                  className="group py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? "bg-emerald-400/10 text-emerald-400"
                          : isTransfer
                            ? "bg-white/[0.05] text-[#B4B4BD]"
                            : "bg-[#E5262B]/10 text-[#F05257]"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#ECECEF] truncate">
                        {tx.note || TYPE_LABEL[tx.type]}
                      </p>
                      <p className="text-xs text-[#7C7C86] truncate">
                        {tx.wallet?.name ?? "Wallet"}
                        {tx.toWallet ? ` → ${tx.toWallet.name}` : ""} ·{" "}
                        {tx.date.slice(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-sm font-semibold num ${
                        isIncome
                          ? "text-emerald-400"
                          : isTransfer
                            ? "text-[#B4B4BD]"
                            : "text-[#F4F4F6]"
                      }`}
                    >
                      {isIncome ? "+" : isTransfer ? "" : "-"}
                      {formatEtb(tx.amount)}
                    </span>

                    <button
                      type="button"
                      onClick={() => deleteTx.mutate(tx.id)}
                      disabled={deleteTx.isPending}
                      title="Delete transaction"
                      aria-label="Delete transaction"
                      className="p-2 rounded-lg text-[#5E5E68] md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#E5262B]/10 hover:text-[#F05257] transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
