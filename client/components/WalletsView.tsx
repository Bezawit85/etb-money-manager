"use client";

import { useState, type SubmitEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Wallet as WalletIcon,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { api } from "../lib/api";

export interface WalletItem {
  id: number;
  name: string;
  type: "CASH" | "BANK" | "MOBILE_MONEY";
  isSavings: boolean;
  balance: number | string;
}

interface WalletsViewProps {
  wallets: WalletItem[];
  formatEtb: (val: number | string | undefined) => string;
}

const TYPE_LABEL: Record<WalletItem["type"], string> = {
  CASH: "Cash",
  BANK: "Bank",
  MOBILE_MONEY: "Mobile money",
};

const inputCls =
  "w-full rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-sm text-[#ECECEF] placeholder:text-[#5E5E68] [color-scheme:dark] transition focus:border-[#E5262B]/60 focus:ring-2 focus:ring-[#E5262B]/20 focus:outline-none";

export function WalletsView({ wallets, formatEtb }: WalletsViewProps) {
  const queryClient = useQueryClient();

  // New extra wallet form
  const [name, setName] = useState("");
  const [type, setType] = useState<"CASH" | "BANK" | "MOBILE_MONEY">("BANK");
  const [balance, setBalance] = useState("");
  const [isSavings, setIsSavings] = useState(false);

  // Inline edit state for existing wallets
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editBalance, setEditBalance] = useState("");
  const [editIsSavings, setEditIsSavings] = useState(false);

  const refreshWallets = () => {
    queryClient.invalidateQueries({ queryKey: ["wallets"] });
    queryClient.invalidateQueries({ queryKey: ["summary"] });
  };

  const createWallet = useMutation({
    mutationFn: async () =>
      (
        await api.post("/wallets", {
          name: name.trim(),
          type,
          balance: Number(balance || 0),
          isSavings,
        })
      ).data,
    onSuccess: () => {
      setName("");
      setBalance("");
      setIsSavings(false);
      refreshWallets();
    },
  });

  const updateWallet = useMutation({
    mutationFn: async (id: number) =>
      (
        await api.patch(`/wallets/${id}`, {
          name: editName.trim(),
          balance: Number(editBalance),
          isSavings: editIsSavings,
        })
      ).data,
    onSuccess: () => {
      setEditingId(null);
      refreshWallets();
    },
  });

  const deleteWallet = useMutation({
    mutationFn: async (id: number) => (await api.delete(`/wallets/${id}`)).data,
    onSuccess: () => {
      refreshWallets();
    },
  });

  function startEdit(w: WalletItem) {
    setEditingId(w.id);
    setEditName(w.name);
    setEditBalance(String(Number(w.balance ?? 0)));
    setEditIsSavings(Boolean(w.isSavings));
  }

  function handleCreate(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    createWallet.mutate();
  }

  return (
    <div className="space-y-6">
      {/* Existing wallets, editable in place */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.map((w) => {
          const bal = Number(w.balance ?? 0);
          const isEditing = editingId === w.id;

          return (
            <div
              key={w.id}
              className="group rounded-3xl bg-[#141417] border border-white/[0.06] p-5 flex flex-col justify-between gap-5 transition hover:border-white/[0.12]"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`${inputCls} font-medium`}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={editBalance}
                    onChange={(e) => setEditBalance(e.target.value)}
                    placeholder="Balance (ETB)"
                    className={`${inputCls} num`}
                  />
                  <label className="flex items-center gap-2.5 text-xs text-[#B4B4BD] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editIsSavings}
                      onChange={(e) => setEditIsSavings(e.target.checked)}
                      className="accent-[#E5262B] w-4 h-4"
                    />
                    <span>Savings (excluded from spendable)</span>
                  </label>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.05] text-[#B4B4BD] hover:bg-white/10 hover:text-[#ECECEF] transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={updateWallet.isPending}
                      onClick={() => updateWallet.mutate(w.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E5262B] text-white hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {updateWallet.isPending ? "Saving..." : "Save"}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.05] text-[#B4B4BD] flex items-center justify-center shrink-0">
                        <WalletIcon className="w-[18px] h-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-[#ECECEF] truncate">
                          {w.name}
                        </p>
                        <p className="text-xs text-[#7C7C86]">
                          {TYPE_LABEL[w.type]}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full ${
                        w.isSavings
                          ? "bg-[#E5262B]/10 text-[#F05257]"
                          : "bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          w.isSavings ? "bg-[#F05257]" : "bg-emerald-400"
                        }`}
                      />
                      {w.isSavings ? "Savings" : "Spendable"}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <p
                      className={`text-2xl font-semibold tracking-tight num ${
                        bal >= 0 ? "text-[#F4F4F6]" : "text-[#F05257]"
                      }`}
                    >
                      {formatEtb(bal)}
                    </p>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => startEdit(w)}
                        title="Edit wallet"
                        aria-label="Edit wallet"
                        className="p-2 rounded-lg text-[#6B6B75] hover:bg-white/[0.06] hover:text-[#ECECEF] transition cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteWallet.mutate(w.id)}
                        title="Delete wallet"
                        aria-label="Delete wallet"
                        className="p-2 rounded-lg text-[#6B6B75] hover:bg-[#E5262B]/10 hover:text-[#F05257] transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </section>

      {/* Add extra wallet */}
      <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
        <h2 className="font-semibold text-[#F4F4F6] mb-1">Add wallet</h2>
        <p className="text-xs text-[#7C7C86] mb-5 max-w-xl">
          Cash, Telebirr and CBE are created automatically. Use the edit icon on
          a card to set its balance, or add another account here.
        </p>
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center"
        >
          <input
            type="text"
            required
            placeholder="Account name (e.g. Awash)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
          />

          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value as "CASH" | "BANK" | "MOBILE_MONEY")
            }
            className={inputCls}
          >
            <option value="CASH">Cash</option>
            <option value="MOBILE_MONEY">Mobile money (Telebirr)</option>
            <option value="BANK">Bank</option>
          </select>

          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="Starting balance (ETB)"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className={`${inputCls} num`}
          />

          <label className="flex items-center gap-2.5 text-sm text-[#B4B4BD] px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isSavings}
              onChange={(e) => setIsSavings(e.target.checked)}
              className="accent-[#E5262B] w-4 h-4"
            />
            <span>Savings</span>
          </label>

          <button
            type="submit"
            disabled={createWallet.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F03A3F] to-[#C41A1F] hover:brightness-110 text-white text-sm font-semibold px-4 py-2.5 shadow-[0_8px_24px_-8px_rgba(229,38,43,0.7)] transition disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
          >
            <Plus className="w-4 h-4" />
            <span>{createWallet.isPending ? "Adding..." : "Add wallet"}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
