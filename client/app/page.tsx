"use client";

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Sidebar, type NavTab } from "../components/Sidebar";
import { AuthScreen } from "../components/AuthScreen";
import { WalletsView, type WalletItem } from "../components/WalletsView";
import { FixedCostsView } from "../components/FixedCostsView";
import {
  TransactionsView,
  type TransactionItem,
} from "../components/TransactionsView";
import { useUiStore } from "../store/useUiStore";

interface Summary {
  currency: string;
  monthlySalary: number;
  spendableBalance: number;
  savingsBalance: number;
  unpaidFixedCosts: number;
  leftForMonth: number;
  leftForWeek: number;
  leftForToday: number;
  spentToday: number;
  spentThisWeek: number;
  spentThisMonth: number;
}

function formatEtb(value: number | string | undefined): string {
  const num = Number(value ?? 0);
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
}

const PAGE_TITLES: Record<NavTab, string> = {
  overview: "Overview",
  transactions: "Transactions",
  wallets: "Wallets",
  bills: "Fixed Costs",
};

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const token = useUiStore((s) => s.token);
  const hydrated = useUiStore((s) => s.hydrated);
  const setToken = useUiStore((s) => s.setToken);
  const hydrateAuth = useUiStore((s) => s.hydrateAuth);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("overview");

  useEffect(() => {
    hydrateAuth();
  }, [hydrateAuth]);

  const { data: summary } = useQuery<Summary>({
    queryKey: ["summary"],
    queryFn: async () => (await api.get<Summary>("/summary")).data,
    enabled: Boolean(token),
  });

  const { data: wallets = [] } = useQuery<WalletItem[]>({
    queryKey: ["wallets"],
    queryFn: async () => (await api.get<WalletItem[]>("/wallets")).data,
    enabled: Boolean(token),
  });

  const { data: transactions = [] } = useQuery<TransactionItem[]>({
    queryKey: ["transactions"],
    queryFn: async () =>
      (await api.get<TransactionItem[]>("/transactions")).data,
    enabled: Boolean(token),
  });

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0C0C0E] flex items-center justify-center p-4">
        <p className="text-sm text-[#7C7C86]">Loading...</p>
      </div>
    );
  }

  if (!token) {
    return (
      <AuthScreen
        onSuccess={(newToken, email) => {
          setToken(newToken);
          setUserEmail(email);
          queryClient.invalidateQueries();
        }}
      />
    );
  }

  function handleLogout() {
    setToken(null);
    setUserEmail(null);
    queryClient.clear();
  }

  // Share of today's allowance already spent (0-100)
  const spentToday = Number(summary?.spentToday ?? 0);
  const leftToday = Number(summary?.leftForToday ?? 0);
  const dailyAllowance = spentToday + Math.max(leftToday, 0);
  const spentPct =
    dailyAllowance > 0
      ? Math.min(100, Math.round((spentToday / dailyAllowance) * 100))
      : 0;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0C0C0E] text-[#ECECEF] selection:bg-[#E5262B]/40">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        userEmail={userEmail}
      />

      <main className="flex-1 min-w-0 max-w-6xl mx-auto w-full px-4 pt-6 pb-28 md:px-10 md:py-10 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#F4F4F6]">
              {PAGE_TITLES[activeTab]}
            </h1>
            <p className="text-sm text-[#7C7C86] mt-1">
              What you can safely spend after savings and fixed costs
            </p>
          </div>
          <div className="self-start sm:self-auto flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] pl-3 pr-4 py-2 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/60 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-[#8A8A94]">Spendable</span>
            <span className="font-semibold text-emerald-400 num">
              {formatEtb(summary?.spendableBalance)}
            </span>
          </div>
        </header>

        {activeTab === "overview" && (
          <>
            <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Hero: today */}
              <div className="relative overflow-hidden md:col-span-2 rounded-3xl p-6 bg-gradient-to-br from-[#E5262B] via-[#B3141A] to-[#4A0A0D] ring-1 ring-white/10 shadow-[0_24px_60px_-20px_rgba(229,38,43,0.55)]">
                <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
                <div className="relative">
                  <p className="text-sm font-medium text-white/75">
                    Left today
                  </p>
                  <p className="text-4xl sm:text-5xl font-semibold tracking-tight mt-3 num text-white">
                    {formatEtb(summary?.leftForToday)}
                  </p>

                  <div className="mt-8">
                    <div className="h-1.5 w-full rounded-full bg-black/25 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white/90 transition-[width] duration-700 ease-out"
                        style={{ width: `${spentPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2.5 text-xs text-white/75 num">
                      <span>Spent {formatEtb(summary?.spentToday)}</span>
                      <span>{spentPct}% of daily allowance</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Week */}
              <div className="rounded-3xl p-6 bg-[#141417] border border-white/[0.06] flex flex-col justify-between gap-8">
                <div>
                  <p className="text-sm font-medium text-[#8A8A94]">
                    Left this week
                  </p>
                  <p className="text-2xl font-semibold tracking-tight text-[#F4F4F6] mt-3 num">
                    {formatEtb(summary?.leftForWeek)}
                  </p>
                </div>
                <p className="text-xs text-[#7C7C86] num">
                  Spent {formatEtb(summary?.spentThisWeek)}
                </p>
              </div>

              {/* Month */}
              <div className="rounded-3xl p-6 bg-[#141417] border border-white/[0.06] flex flex-col justify-between gap-8">
                <div>
                  <p className="text-sm font-medium text-[#8A8A94]">
                    Left this month
                  </p>
                  <p className="text-2xl font-semibold tracking-tight text-emerald-400 mt-3 num">
                    {formatEtb(summary?.leftForMonth)}
                  </p>
                </div>
                <p className="text-xs text-[#7C7C86] num">
                  {formatEtb(summary?.unpaidFixedCosts)} reserved for fixed
                  costs
                </p>
              </div>
            </section>

            <section className="rounded-3xl bg-[#141417] border border-white/[0.06] p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-[#F4F4F6]">Wallets</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("wallets")}
                  className="text-xs font-medium text-[#F05257] hover:text-[#FF7A7E] transition cursor-pointer focus-visible:outline-none focus-visible:underline"
                >
                  Manage wallets
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {wallets.map((w) => {
                  const bal = Number(w.balance ?? 0);
                  return (
                    <div
                      key={w.id}
                      className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:bg-white/[0.04] hover:border-white/[0.1]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm text-[#C9C9D1] truncate">
                          {w.name}
                        </span>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${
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
                      <p
                        className={`text-xl font-semibold tracking-tight mt-4 num ${
                          bal >= 0 ? "text-[#F4F4F6]" : "text-[#F05257]"
                        }`}
                      >
                        {formatEtb(bal)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <TransactionsView
              transactions={transactions}
              wallets={wallets}
              formatEtb={formatEtb}
              showForm={false}
              showAllByDefault={false}
            />
          </>
        )}

        {activeTab === "wallets" && (
          <WalletsView wallets={wallets} formatEtb={formatEtb} />
        )}

        {activeTab === "bills" && (
          <FixedCostsView wallets={wallets} formatEtb={formatEtb} />
        )}

        {activeTab === "transactions" && (
          <TransactionsView
            transactions={transactions}
            wallets={wallets}
            formatEtb={formatEtb}
            showForm={true}
            showAllByDefault={true}
          />
        )}
      </main>
    </div>
  );
}
