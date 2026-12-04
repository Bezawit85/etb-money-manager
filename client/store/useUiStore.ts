import { create } from "zustand";

interface UiState {
  token: string | null;
  hydrated: boolean;
  selectedWalletId: number | null;
  setToken: (token: string | null) => void;
  hydrateAuth: () => void;
  setSelectedWalletId: (walletId: number | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  token: null,
  hydrated: false,
  selectedWalletId: null,
  setToken: (token) => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
    set({ token });
  },
  hydrateAuth: () => {
    const saved = localStorage.getItem("token");
    set({ token: saved, hydrated: true });
  },
  setSelectedWalletId: (walletId) => set({ selectedWalletId: walletId }),
}));
