import React, { useState, useMemo } from "react";
import GlobalDateFilter from "@/components/dashboard/GlobalDateFilter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Receipt, Loader2, Coins, Search, Check, X, Edit2, ChevronDown, ChevronUp, Trash2, Plus, AlertTriangle, Pencil } from "lucide-react";
import { useExpenses } from "@/hooks/useExpenses";
import { useBudgetsStore } from "@/context/BudgetsContext";
import type { BudgetItem, SubItem } from "@/hooks/useBudgets";
import { usePermissions } from "@/hooks/usePermissions";
import { useRevenueAllocations } from "@/hooks/useRevenueAllocations";
import { useDateFilter } from "@/context/DateFilterContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const ASSOCIATION_BUDGET_NAME = "موازنة الجمعية";

const Expenses = () => {
  const {
    expenses = [],
    loading: expensesLoading,
    addExpense,
    updateExpense,
    deleteExpense,
    getTotalExpenses,
  } = useExpenses();

  const { budgets = [], loading: budgetsLoading } = useBudgetsStore();
  const { getAllocatedForSubItem } = useRevenueAllocations();
  const { hasPermission } = usePermissions();
  const { dateFrom, dateTo } = useDateFilter();

  const [searchTerm, setSearchTerm] = useState("");
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", amount: 0 });
  const [isSaving, setIsSaving] = useState(false);

  const filteredExpenses = useMemo(() => {
    return (expenses || []).filter(e => e.date >= dateFrom && e.date <= dateTo);
  }, [expenses, dateFrom, dateTo]);
  
  const [entryForm, setEntryForm] = useState({
    rowId: "",
    name: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
  });

  const associationBudget = useMemo(() => {
    return budgets?.find((b) => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME) ?? null;
  }, [budgets]);

  const selectableItems = useMemo(() => {
    const list: { id: string, label: string, mainId: string }[] = [];
    const flatten = (subs: SubItem[], path: string, mainId: string) => {
      subs.forEach(s => {
        const currentPath = path ? `${path} ← ${s.name}` : s.name;
        if (!s.subItems || s.subItems.length === 0) {
          list.push({ id: s.id, label: currentPath, mainId });
        } else {
          flatten(s.subItems || [], currentPath, mainId);
        }
      });
    };
    associationBudget?.items.forEach(item => flatten(item.subItems || [], item.name, item.id));
    return list;
  }, [associationBudget]);

  const handleUpdate = async (id: string) => {
     try {
       await updateExpense(id, { name: editForm.name, amount: editForm.amount });
       setEditingExpId(null);
     } catch (e) {
       toast.error("حدث خطأ أثناء التحديث");
     }
  };

  const handleEntrySubmit = async () => {
    if (!entryForm.rowId || !entryForm.amount || Number(entryForm.amount) <= 0 || isSaving) {
      toast.error("يرجى اختيار البند وإدخال المبلغ");
      return;
    }

    const selectedOpt = selectableItems.find(o => o.id === entryForm.rowId);
    if (!selectedOpt) return;

    setIsSaving(true);
    try {
      await addExpense(
        entryForm.name || selectedOpt.label.split(" ← ").pop() || "مصروف",
        Number(entryForm.amount),
        entryForm.date,
        undefined,
        selectedOpt.mainId,
        selectedOpt.id,
        "إدخال يدوي"
      );
      setEntryForm({ ...entryForm, amount: "", name: "" });
    } finally {
      setIsSaving(false);
    }
  };

  // Hierarchy Helpers
  const calculateSubItemRowSpan = (sub: SubItem): number => {
    if (!sub.subItems || sub.subItems.length === 0) return 1;
    return sub.subItems.reduce((acc, child) => acc + calculateSubItemRowSpan(child), 0);
  };

  const calculateItemRowSpan = (item: BudgetItem): number => {
    if (!item.subItems || item.subItems.length === 0) return 1;
    return item.subItems.reduce((acc, sub) => acc + calculateSubItemRowSpan(sub), 0);
  };

  const renderRecursiveRows = (item: BudgetItem) => {
    const totalItemRows = calculateItemRowSpan(item);
    
    interface FlatRow {
      sub: SubItem;
      isFirstOfMain: boolean;
      parents: { name: string; id: string; rowSpan: number; shouldRender: boolean; level: number }[];
    }
    
    const flatRows: FlatRow[] = [];
    
    const flatten = (sub: SubItem, isFirstOfMain: boolean, parentHierarchy: { name: string; id: string; rowSpan: number; shouldRender: boolean; level: number }[]) => {
      const isLeaf = !sub.subItems || sub.subItems.length === 0;
      const rowSpan = calculateSubItemRowSpan(sub);
      const currentHierarchy = [...parentHierarchy, { name: sub.name, id: sub.id, rowSpan, shouldRender: true, level: parentHierarchy.length }];

      if (isLeaf) {
        flatRows.push({ sub, isFirstOfMain, parents: currentHierarchy });
      } else {
        sub.subItems.forEach((child, idx) => {
          const adjusted = currentHierarchy.map((h, i) => ({
             ...h,
             shouldRender: i === currentHierarchy.length - 1 ? idx === 0 : h.shouldRender
          }));
          flatten(child, isFirstOfMain && idx === 0, adjusted);
        });
      }
    };

    if (!item.subItems || item.subItems.length === 0) return [];
    item.subItems.forEach((sub, i) => flatten(sub, i === 0, []));

    return flatRows.filter(row => {
      if (!searchTerm.trim()) return true;
      const search = searchTerm.toLowerCase();
      return item.name.toLowerCase().includes(search) || row.sub.name.toLowerCase().includes(search) || row.parents.some(p => p.name.toLowerCase().includes(search));
    }).map((row, idx) => {
      const { sub, isFirstOfMain, parents } = row;
      const sub1 = parents.find(p => p.level === 0);
      const sub2 = parents.find(p => p.level === 1);
      
      const rowExpensesFiltered = (filteredExpenses || []).filter(e => e.budgetSubItemId === sub.id);
      const totalSpent = rowExpensesFiltered.reduce((sum, e) => sum + (e.amount || 0), 0);
      const totalBudget = (sub.count * sub.unitCost) + (getAllocatedForSubItem ? getAllocatedForSubItem(sub.id) : 0);
      const remaining = totalBudget - totalSpent;
      const isExpanded = expandedRowId === sub.id;

      return (
        <React.Fragment key={`${sub.id}-${idx}`}>
          <TableRow className={`hover:bg-slate-50 border-b group ${isExpanded ? 'bg-emerald-50/30' : 'bg-white'}`}>
            {/* 1. Main Category */}
            {isFirstOfMain && (
              <TableCell rowSpan={totalItemRows} style={{ verticalAlign: 'middle' }} className="bg-[#1b4332] text-white text-center font-bold border-l w-[140px] p-0 sticky right-0 z-10">
                 <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '20px 8px' }}>
                    <span className="text-base leading-tight">{item.name}</span>
                 </div>
              </TableCell>
            )}

            {/* 2. Sub Row 1 */}
            {sub1?.shouldRender ? (
               <TableCell rowSpan={sub1.rowSpan} style={{ verticalAlign: 'middle' }} className="bg-[#f0f4f0] text-center font-bold border-l text-emerald-900 w-[120px] p-0">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '12px 8px' }}>
                    <span className="text-sm">{sub1.name}</span>
                  </div>
               </TableCell>
            ) : !sub1 && (
               <TableCell style={{ verticalAlign: 'middle' }} className="bg-slate-50/30 text-center border-l opacity-20 w-[120px]">—</TableCell>
            )}

            {/* 3. Sub Row 2 */}
            {sub2?.shouldRender ? (
               <TableCell rowSpan={sub2.rowSpan} style={{ verticalAlign: 'middle' }} className="bg-[#f8faf8] text-center font-bold border-l text-slate-700 w-[120px] p-0">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '12px 8px' }}>
                    <span className="text-sm">{sub2.name}</span>
                  </div>
               </TableCell>
            ) : !sub2 && (
               <TableCell style={{ verticalAlign: 'middle' }} className="bg-slate-50/10 text-center border-l opacity-10 w-[120px]">—</TableCell>
            )}

            {/* 4. Detail / Item */}
            <TableCell className="text-right border-l font-medium min-w-[180px] bg-white">
               <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-800">
                    {parents.length > 2 ? sub.name : "—"}
                  </span>
                  {parents.length > 2 && parents.length > 3 && <span className="text-[10px] text-emerald-600 font-bold">بند متفرع</span>}
               </div>
            </TableCell>

            {/* 5-8. Financials */}
            <TableCell className="text-center border-l bg-white text-slate-600 font-bold">{(sub.count * sub.unitCost).toLocaleString()}</TableCell>
            <TableCell className="text-center border-l bg-slate-50/30 text-emerald-700 font-bold">{(getAllocatedForSubItem ? getAllocatedForSubItem(sub.id) : 0).toLocaleString()}</TableCell>
            <TableCell className="text-center border-l bg-emerald-50/20 font-black text-[#1b4332]">{totalBudget.toLocaleString()}</TableCell>
            
            <TableCell className="text-center border-l bg-white">
               <div className="flex items-center justify-center gap-2">
                  <span className="text-xl font-black text-destructive">{totalSpent.toLocaleString()}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-emerald-600" onClick={() => setExpandedRowId(isExpanded ? null : sub.id)}>
                     {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
               </div>
            </TableCell>

            <TableCell className={`text-center font-black text-base border-l ${remaining < 0 ? 'text-red-600 bg-red-50' : 'text-green-700 bg-green-50'}`}>
               {remaining.toLocaleString()}
            </TableCell>

            {/* 9. Fast Add Cell */}
            <TableCell className="text-center bg-white w-32">
               <div className="flex items-center gap-1">
                  <Input 
                    type="number" 
                    placeholder="مبلغ..." 
                    className="h-8 text-xs text-center border-emerald-100" 
                    onKeyDown={async (e) => {
                       if (e.key === 'Enter') {
                          const amt = Number((e.target as HTMLInputElement).value);
                          if (amt > 0) {
                             await addExpense(sub.name, amt, new Date().toISOString().split("T")[0], undefined, item.id, sub.id, "إدخال سريع");
                             (e.target as HTMLInputElement).value = "";
                             toast.success("تم الإضافة");
                          }
                       }
                    }}
                  />
                  <Plus className="w-4 h-4 text-emerald-600 opacity-50" />
               </div>
            </TableCell>
          </TableRow>

          {/* History Reveal */}
          {isExpanded && (
             <TableRow className="bg-slate-50/80 border-b">
                <TableCell colSpan={10} className="p-4">
                   <div className="flex items-center gap-2 mb-3 text-emerald-900 border-r-4 border-emerald-600 pr-3">
                      <Receipt className="w-5 h-5" />
                      <span className="font-black text-lg">سجل العمليات لـ "{sub.name}":</span>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {rowExpensesFiltered.length > 0 ? rowExpensesFiltered.map(exp => (
                         <div key={exp.id} className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm group/exp">
                            {editingExpId === exp.id ? (
                               <div className="flex gap-2">
                                  <Input value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="h-9 text-sm" />
                                  <Input type="number" value={editForm.amount} onChange={e => setEditForm({...editForm, amount: Number(e.target.value)})} className="h-9 text-sm w-24" />
                                  <Button onClick={() => handleUpdate(exp.id)} className="h-9 bg-emerald-600 px-3 flex items-center justify-center"><Check className="w-4 h-4 text-white" /></Button>
                               </div>
                            ) : (
                               <div className="flex justify-between items-center">
                                  <div>
                                     <p className="font-bold text-slate-800">{exp.name || "صرف موازنة"}</p>
                                     <p className="text-[11px] text-slate-400 font-medium">{new Date(exp.date).toLocaleDateString("ar-SA")}</p>
                                  </div>
                                  <div className="flex items-center gap-3">
                                     <span className="text-lg font-black text-destructive">{exp.amount.toLocaleString()}</span>
                                     <div className="flex opacity-0 group-hover/exp:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingExpId(exp.id); setEditForm({ name: exp.name || "", amount: exp.amount || 0 }); }}><Edit2 className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if(confirm("حذف؟")) deleteExpense(exp.id); }}><Trash2 className="h-4 w-4" /></Button>
                                     </div>
                                  </div>
                               </div>
                            )}
                         </div>
                      )) : (
                         <div className="col-span-full py-6 text-center text-slate-400 italic">لا توجد عمليات مسجلة لهذا البند.</div>
                      )}
                   </div>
                </TableCell>
             </TableRow>
          )}
        </React.Fragment>
      );
    });
  };

  const totals = useMemo(() => {
    let budget = 0;
    
    const calculateTotalsSync = (subs: SubItem[]) => {
      subs.forEach(s => {
        if (!s.subItems || s.subItems.length === 0) {
          budget += (s.count * s.unitCost) + (getAllocatedForSubItem ? getAllocatedForSubItem(s.id) : 0);
        } else {
          calculateTotalsSync(s.subItems || []);
        }
      });
    };

    if (associationBudget) {
      associationBudget.items.forEach(item => calculateTotalsSync(item.subItems || []));
    }
    const spent = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    return { budget, spent, remaining: budget - spent };
  }, [associationBudget, getAllocatedForSubItem, filteredExpenses]);

  if (expensesLoading || budgetsLoading) {
    return <div className="h-[400px] flex items-center justify-center"><Loader2 className="animate-spin text-[#1b4332] w-10 h-10" /></div>;
  }

  return (
    <main className="p-4 md:p-6 space-y-6 text-right" dir="rtl">
      {/* Header Wrapper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-[#1b4332]">الرقابة المالية والمصروفات</h1>
          <p className="text-slate-500 font-bold">متابعة دقيقة للميزانية المرصودة مقابل الصرف الفعلي</p>
        </div>
        <div className="bg-[#1b4332]/5 backdrop-blur px-4 py-2 rounded-2xl border border-[#1b4332]/10 flex items-center gap-4">
          <GlobalDateFilter />
          <div className="h-8 w-[1px] bg-[#1b4332]/20" />
          <Button variant="ghost" size="sm" className="font-bold text-[#1b4332]" onClick={() => window.location.reload()}>تحديث</Button>
        </div>
      </div>

      {/* Modern Stats Board */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-white border-2 border-[#1b4332]/10 shadow-sm">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-2xl"><Coins className="w-8 h-8 text-[#1b4332]" /></div>
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">الميزانية الإجمالية</p>
              <p className="text-2xl font-black text-[#1b4332]">{totals.budget.toLocaleString()} <span className="text-xs font-normal">ر.س</span></p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-red-100 shadow-sm">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3 bg-red-50 rounded-2xl"><Receipt className="w-8 h-8 text-red-600" /></div>
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">إجمالي المصروفات</p>
              <p className="text-2xl font-black text-red-600">{totals.spent.toLocaleString()} <span className="text-xs font-normal">ر.س</span></p>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-white border-2 shadow-sm ${totals.remaining < 0 ? 'border-amber-200' : 'border-emerald-100'}`}>
          <CardContent className="p-5 flex items-center gap-4">
            <div className={`p-3 rounded-2xl ${totals.remaining < 0 ? 'bg-amber-50' : 'bg-emerald-50'}`}>
               <AlertTriangle className={`w-8 h-8 ${totals.remaining < 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 mb-1">المبلغ المتبقي</p>
              <p className={`text-2xl font-black ${totals.remaining < 0 ? 'text-amber-600' : 'text-emerald-700'}`}>{totals.remaining.toLocaleString()} <span className="text-xs font-normal">ر.س</span></p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-2 border-[#1b4332]/10 shadow-sm flex items-center px-4 hover:border-[#1b4332]/30 transition-colors">
          <Search className="w-5 h-5 text-slate-400 ml-3" />
          <Input placeholder="بحث وتصفية..." className="border-none shadow-none focus-visible:ring-0 text-lg font-bold p-0" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </Card>
      </div>

      {/* Standalone Entry Form (Restored) */}
      <Card className="bg-white border-2 border-[#1b4332]/20 shadow-lg rounded-[2rem] overflow-hidden">
        <CardContent className="p-4 flex flex-col md:flex-row items-center gap-4">
          <div className="flex items-center gap-3 bg-[#1b4332]/10 px-6 py-3 rounded-2xl shrink-0">
             <Plus className="w-6 h-6 text-[#1b4332]" />
             <span className="text-lg font-black text-[#1b4332] whitespace-nowrap">تسجيل مصروف جديد:</span>
          </div>
          
          <div className="flex-1 w-full">
            <Select 
              value={entryForm.rowId} 
              onValueChange={(val) => setEntryForm({ ...entryForm, rowId: val })}
            >
              <SelectTrigger className="h-14 text-lg border-slate-200 bg-slate-50 rounded-xl focus:ring-[#1b4332]">
                <SelectValue placeholder="اختر البند المستهدف من الموازنة..." />
              </SelectTrigger>
              <SelectContent className="max-h-[400px]">
                {selectableItems.map((opt) => (
                  <SelectItem key={opt.id} value={opt.id} className="text-right text-base" dir="rtl">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="w-full md:w-48">
            <Input 
              type="number" 
              placeholder="المبلغ" 
              className="h-14 text-center text-xl font-black border-slate-200 bg-slate-50 rounded-xl focus:ring-[#1b4332]"
              value={entryForm.amount}
              onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && handleEntrySubmit()}
            />
          </div>

          <Button 
            disabled={isSaving}
            className="h-14 px-12 font-black bg-[#1b4332] hover:bg-[#081c15] text-white w-full md:w-auto shadow-xl text-xl rounded-xl transition-all hover:scale-105 active:scale-95" 
            onClick={handleEntrySubmit}
          >
            {isSaving ? "جاري الحفظ..." : "إضافة الآن"}
          </Button>
        </CardContent>
      </Card>

      {/* Main Table View */}
      <div className="bg-white rounded-[2rem] border-2 border-[#1b4332]/10 shadow-2xl overflow-hidden overflow-x-auto">
        <Table className="min-w-[1300px]">
          <TableHeader>
            <TableRow className="bg-[#1b4332] hover:bg-[#1b4332] h-16 border-none">
              <TableHead className="text-center text-white font-black border-l border-white/10 w-[140px]">البند الرئيسي</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-[120px]">البند الفرعي</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-[120px]">البند الفرعي ٢</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10">البيان / التفصيل</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-28">الميزانية المرصودة</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-28">الميزانية الإضافية</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-32">المجموع</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-40">المصروف المنفذ</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-32">المتبقي</TableHead>
              <TableHead className="text-center text-white font-black w-40">صرف سريع</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {associationBudget?.items.map(item => renderRecursiveRows(item))}
            {(!associationBudget || associationBudget.items.length === 0) && (
              <TableRow><TableCell colSpan={11} className="py-32 text-center text-slate-400 italic">لا توجد بيانات متاحة للموازنة.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

    </main>
  );
};

export default Expenses;
