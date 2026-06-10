import { useEffect, useState } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useDateFilter } from "@/context/DateFilterContext";
import { TrendingUp, TrendingDown, Receipt } from "lucide-react";

interface TransactionsTableProps {
  title: string;
  type: "income" | "expense";
}

interface Transaction {
  id: string;
  name: string;
  amount: number;
  category?: string;
}

const TransactionsTable = ({ title, type }: TransactionsTableProps) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { dateFrom, dateTo } = useDateFilter();

  const fetchTransactions = async () => {
    setLoading(true);
    
    if (type === "income") {
      const { data } = await supabase
        .from("revenues")
        .select("id, name, amount, source")
        .gte("date", dateFrom)
        .lte("date", dateTo)
        .order("date", { ascending: false })
        .limit(10);
      
      setTransactions(
        (data || []).map((r) => ({
          id: r.id, name: r.name, amount: Number(r.amount), category: r.source,
        }))
      );
    } else {
      const { data } = await supabase
        .from("expenses")
        .select("id, name, amount, category")
        .gte("date", dateFrom)
        .lte("date", dateTo)
        .order("date", { ascending: false })
        .limit(10);
      
      setTransactions(
        (data || []).map((e) => ({
          id: e.id, name: e.name, amount: Number(e.amount), category: e.category || undefined,
        }))
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTransactions();

    const tableName = type === "income" ? "revenues" : "expenses";
    const channel = supabase
      .channel(`transactions-${type}-realtime`)
      .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, () => fetchTransactions())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [type, dateFrom, dateTo]);

  const emptyMessage = type === "income" 
    ? "لا توجد إيرادات في الفترة المحددة" 
    : "لا توجد مصروفات في الفترة المحددة";

  const isIncome = type === "income";

  return (
    <div className="bg-card rounded-2xl shadow-md overflow-hidden border-0 animate-fade-in">
      {/* Header */}
      <div className={`flex items-center gap-3 px-6 py-4 border-b border-border/50 ${
        isIncome ? 'bg-emerald-50/50' : 'bg-red-50/50'
      }`}>
        <div className={`p-2 rounded-xl ${isIncome ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
          {isIncome ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
        </div>
        <h3 className="font-bold text-base text-foreground">{title}</h3>
        <div className="mr-auto">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
            isIncome ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}>
            {transactions.length} عملية
          </span>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="text-right font-bold text-xs text-muted-foreground">التصنيف</TableHead>
            <TableHead className="text-right font-bold text-xs text-muted-foreground">المبلغ</TableHead>
            <TableHead className="text-right font-bold text-xs text-muted-foreground">الوصف</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center py-10 text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <span className="text-sm">جاري التحميل...</span>
                </div>
              </TableCell>
            </TableRow>
          ) : transactions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center py-10 text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                  <Receipt className="w-8 h-8 text-muted-foreground/40" />
                  <span className="text-sm">{emptyMessage}</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            transactions.map((t, i) => (
              <TableRow key={t.id} className="hover:bg-muted/30 transition-colors" style={{ animationDelay: `${i * 50}ms` }}>
                <TableCell className="text-sm">
                  <span className="px-2 py-0.5 bg-muted/60 rounded-md text-xs font-medium">
                    {t.category || "-"}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={`font-bold text-sm tabular-nums ${isIncome ? "text-emerald-600" : "text-red-600"}`}>
                    {t.amount.toLocaleString()} ر.س
                  </span>
                </TableCell>
                <TableCell className="text-sm text-foreground">{t.name}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default TransactionsTable;
