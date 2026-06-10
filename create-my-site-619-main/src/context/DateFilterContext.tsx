import { createContext, useContext, useState, ReactNode } from "react";
import { format, startOfMonth, endOfMonth } from "date-fns";

interface DateFilterContextType {
  dateFrom: string;
  dateTo: string;
  setDateFrom: (date: string) => void;
  setDateTo: (date: string) => void;
  setDateRange: (from: string, to: string) => void;
  resetToCurrentMonth: () => void;
}

const DateFilterContext = createContext<DateFilterContextType | undefined>(undefined);

export const useDateFilter = () => {
  const context = useContext(DateFilterContext);
  if (!context) {
    throw new Error("useDateFilter must be used within a DateFilterProvider");
  }
  return context;
};

export const DateFilterProvider = ({ children }: { children: ReactNode }) => {
  const today = new Date();
  const [dateFrom, setDateFrom] = useState(format(startOfMonth(today), "yyyy-MM-dd"));
  const [dateTo, setDateTo] = useState(format(endOfMonth(today), "yyyy-MM-dd"));

  const setDateRange = (from: string, to: string) => {
    setDateFrom(from);
    setDateTo(to);
  };

  const resetToCurrentMonth = () => {
    setDateFrom(format(startOfMonth(today), "yyyy-MM-dd"));
    setDateTo(format(endOfMonth(today), "yyyy-MM-dd"));
  };

  return (
    <DateFilterContext.Provider
      value={{
        dateFrom,
        dateTo,
        setDateFrom,
        setDateTo,
        setDateRange,
        resetToCurrentMonth,
      }}
    >
      {children}
    </DateFilterContext.Provider>
  );
};
