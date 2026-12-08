"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface BagItem {
  id: string;
  title: string;
  price: number;
  url: string;
  img: string;
  variant?: string;
  qty: number;
}

interface BagContextValue {
  items: BagItem[];
  /** True once the saved bag has been restored from localStorage. */
  hydrated: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<BagItem, "qty">, opts?: { qty?: number; openDrawer?: boolean }) => void;
  removeItem: (id: string, variant?: string) => void;
  updateQty: (id: string, qty: number, variant?: string) => void;
  clearBag: () => void;
  totalCount: number;
  subtotal: number;
}

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("pr_bag") || "[]");
      if (Array.isArray(saved)) setItems(saved);
    } catch {
      // ignore storage parse failure
    }
    setHydrated(true);
  }, []);

  const persist = (next: BagItem[]) => {
    setItems(next);
    try {
      localStorage.setItem("pr_bag", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addItem = (item: Omit<BagItem, "qty">, opts: { qty?: number; openDrawer?: boolean } = {}) => {
    const add = Math.max(1, Math.floor(opts.qty ?? 1));
    const idx = items.findIndex((x) => x.id === item.id && (x.variant || "") === (item.variant || ""));
    let next: BagItem[];
    if (idx >= 0) {
      next = items.map((x, i) => (i === idx ? { ...x, qty: Math.min(x.qty + add, 20) } : x));
    } else {
      next = [...items, { ...item, qty: Math.min(add, 20) }];
    }
    persist(next);
    if (opts.openDrawer !== false) setDrawerOpen(true);
  };

  const removeItem = (id: string, variant?: string) => {
    persist(items.filter((x) => !(x.id === id && (x.variant || "") === (variant || ""))));
  };

  const updateQty = (id: string, qty: number, variant?: string) => {
    qty = Math.min(qty, 20);
    if (qty <= 0) {
      removeItem(id, variant);
      return;
    }
    persist(
      items.map((x) =>
        x.id === id && (x.variant || "") === (variant || "") ? { ...x, qty } : x
      )
    );
  };

  const clearBag = () => persist([]);

  const totalCount = items.reduce((s, it) => s + it.qty, 0);
  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);

  return (
    <BagContext.Provider
      value={{
        items,
        hydrated,
        drawerOpen,
        setDrawerOpen,
        addItem,
        removeItem,
        updateQty,
        clearBag,
        totalCount,
        subtotal,
      }}
    >
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used inside BagProvider");
  return ctx;
}
