"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  ReceiptText,
  Wallet,
  CalendarClock,
  Lock,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

export type NavTab = "overview" | "transactions" | "wallets" | "bills";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onLogout: () => void;
  userEmail?: string | null;
}

const navItems: {
  id: NavTab;
  label: string;
  short: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", short: "Home", icon: LayoutDashboard },
  {
    id: "transactions",
    label: "Transactions",
    short: "Activity",
    icon: ReceiptText,
  },
  { id: "wallets", label: "Wallets", short: "Wallets", icon: Wallet },
  { id: "bills", label: "Fixed Costs", short: "Fixed", icon: CalendarClock },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="relative w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#F03A3F] to-[#9F0F13] text-white text-sm font-bold flex items-center justify-center shadow-[0_0_24px_-4px_rgba(229,38,43,0.6)] ring-1 ring-white/10">
        Br
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="font-semibold text-[15px] text-[#ECECEF] leading-tight tracking-tight">
            BirrFlow
          </p>
          <p className="text-xs text-[#7C7C86] truncate">
            Personal ETB tracker
          </p>
        </div>
      )}
    </div>
  );
}

export function Sidebar({
  activeTab,
  onSelectTab,
  onLogout,
  userEmail,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex sticky top-0 h-screen shrink-0 flex-col justify-between border-r border-white/[0.06] bg-[#0F0F12] p-3 transition-[width] duration-300 ease-out ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <div className="space-y-8">
          <div
            className={`flex items-center pt-2 ${
              collapsed ? "justify-center" : "justify-between px-2"
            }`}
          >
            {collapsed ? (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
              >
                <Logo compact />
              </button>
            ) : (
              <>
                <Logo />
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="p-1.5 rounded-lg text-[#6B6B75] hover:text-[#ECECEF] hover:bg-white/5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60 ${
                    collapsed ? "justify-center px-0" : "px-3.5"
                  } ${
                    active
                      ? "bg-white/[0.06] text-[#ECECEF]"
                      : "text-[#8A8A94] hover:bg-white/[0.04] hover:text-[#ECECEF]"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#E5262B] shadow-[0_0_12px_rgba(229,38,43,0.8)]" />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition ${
                      active ? "text-[#F05257]" : "group-hover:text-[#ECECEF]"
                    }`}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-white/[0.06]">
          {collapsed ? (
            <div className="flex justify-center py-1" title="Private mode">
              <Lock className="w-4 h-4 text-[#F05257]" />
            </div>
          ) : (
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.05] px-3.5 py-3 space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#C9C9D1]">
                <Lock className="w-3.5 h-3.5 text-[#F05257]" />
                <span>Private mode</span>
              </div>
              {userEmail && (
                <p className="truncate text-xs text-[#7C7C86]">{userEmail}</p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? "Sign out" : undefined}
            className={`w-full flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium text-[#8A8A94] hover:bg-[#E5262B]/10 hover:text-[#F05257] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5262B]/60 ${
              collapsed ? "justify-center px-0" : "px-3.5"
            }`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full flex justify-center rounded-xl py-2.5 text-[#6B6B75] hover:text-[#ECECEF] hover:bg-white/5 transition cursor-pointer"
            >
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.06] bg-[#0C0C0E]/80 px-4 py-3 backdrop-blur-xl">
        <Logo />
        <button
          type="button"
          onClick={onLogout}
          aria-label="Sign out"
          className="p-2 rounded-xl text-[#8A8A94] hover:text-[#F05257] hover:bg-[#E5262B]/10 transition cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px]" />
        </button>
      </header>

      {/* Mobile floating tab bar */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex rounded-2xl border border-white/[0.08] bg-[#141417]/90 p-1.5 shadow-[0_12px_40px_-8px_rgba(0,0,0,0.8)] backdrop-blur-xl"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex-1 flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition cursor-pointer ${
                active
                  ? "bg-white/[0.07] text-[#ECECEF]"
                  : "text-[#7C7C86] active:bg-white/5"
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] ${active ? "text-[#F05257]" : ""}`}
              />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
