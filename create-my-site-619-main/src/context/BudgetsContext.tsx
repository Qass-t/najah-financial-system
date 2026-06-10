import { createContext, useContext, type ReactNode } from "react";

import { useBudgets } from "@/hooks/useBudgets";

type BudgetsStore = ReturnType<typeof useBudgets>;

const BudgetsContext = createContext<BudgetsStore | null>(null);

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const store = useBudgets();
  return <BudgetsContext.Provider value={store}>{children}</BudgetsContext.Provider>;
}

export function useBudgetsStore() {
  const ctx = useContext(BudgetsContext);
  if (!ctx) {
    throw new Error("useBudgetsStore must be used within a BudgetsProvider");
  }
  return ctx;
}
