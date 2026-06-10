import { createContext, useContext, useState, ReactNode } from "react";

export interface SubItem {
  id: string;
  name: string;
  count: number;
  unitCost: number;
  expanded?: boolean;
  subItems?: SubItem[];
}

export interface BudgetItem {
  id: string;
  name: string;
  expanded: boolean;
  subItems: SubItem[];
}

export interface Budget {
  id: string;
  name: string;
  year: string;
  createdAt: Date;
  updatedAt: Date;
  items: BudgetItem[];
}

interface BudgetContextType {
  budgets: Budget[];
  currentBudget: Budget | null;
  setCurrentBudget: (budget: Budget | null) => void;
  addBudget: (budget: Budget) => void;
  updateBudget: (budget: Budget) => void;
  deleteBudget: (id: string) => void;
  calculateBudgetTotal: (budget: Budget) => number;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

export const useBudget = () => {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error("useBudget must be used within a BudgetProvider");
  }
  return context;
};

const calculateSubItemTotal = (subItem: SubItem): number => {
  const ownTotal = subItem.count * subItem.unitCost;
  const childrenTotal = (subItem.subItems || []).reduce(
    (sum, child) => sum + calculateSubItemTotal(child),
    0
  );
  return ownTotal + childrenTotal;
};

const calculateItemTotal = (item: BudgetItem) => {
  return item.subItems.reduce(
    (sum, sub) => sum + calculateSubItemTotal(sub),
    0
  );
};

export const BudgetProvider = ({ children }: { children: ReactNode }) => {
  const [budgets, setBudgets] = useState<Budget[]>([
    {
      id: "1",
      name: "موازنة الجمعية",
      year: "2024",
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: "1",
          name: "الرواتب والأجور",
          expanded: true,
          subItems: [
            { id: "1-1", name: "رواتب الموظفين", count: 12, unitCost: 5000 },
            { id: "1-2", name: "بدل سكن", count: 12, unitCost: 1500 },
            { id: "1-3", name: "بدل نقل", count: 12, unitCost: 500 },
          ],
        },
        {
          id: "2",
          name: "المصروفات التشغيلية",
          expanded: true,
          subItems: [
            { id: "2-1", name: "إيجار المقر", count: 12, unitCost: 3000 },
            { id: "2-2", name: "فواتير الكهرباء", count: 12, unitCost: 800 },
            { id: "2-3", name: "فواتير المياه", count: 12, unitCost: 200 },
          ],
        },
      ],
    },
  ]);

  const [currentBudget, setCurrentBudget] = useState<Budget | null>(null);

  const calculateBudgetTotal = (budget: Budget) => {
    return budget.items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const addBudget = (budget: Budget) => {
    setBudgets((prev) => [...prev, budget]);
  };

  const updateBudget = (updatedBudget: Budget) => {
    setBudgets((prev) =>
      prev.map((b) => (b.id === updatedBudget.id ? { ...updatedBudget, updatedAt: new Date() } : b))
    );
  };

  const deleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <BudgetContext.Provider
      value={{
        budgets,
        currentBudget,
        setCurrentBudget,
        addBudget,
        updateBudget,
        deleteBudget,
        calculateBudgetTotal,
      }}
    >
      {children}
    </BudgetContext.Provider>
  );
};
