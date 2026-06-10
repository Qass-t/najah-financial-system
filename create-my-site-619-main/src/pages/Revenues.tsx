import { useState, useEffect, useMemo } from "react";
import { Plus, Trash2, Edit2, Check, X, DollarSign, PieChart, Loader2, Split, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import GlobalDateFilter from "@/components/dashboard/GlobalDateFilter";
import { useRevenues, Revenue, RevenueAllocation } from "@/hooks/useRevenues";
import { usePermissions } from "@/hooks/usePermissions";
import { useDateFilter } from "@/context/DateFilterContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Revenues = () => {
  const {
    revenues,
    loading,
    addRevenue,
    updateRevenue,
    deleteRevenue,
    addAllocation,
    updateAllocation,
    deleteAllocation,
    getTotalRevenues,
    getTotalAllocated,
  } = useRevenues();

  const { isAdmin, hasPermission } = usePermissions();
  const { dateFrom, dateTo } = useDateFilter();

  const filteredRevenues = useMemo(() => {
    return (revenues || []).filter(r => r.date >= dateFrom && r.date <= dateTo);
  }, [revenues, dateFrom, dateTo]);

  const [isAddingGeneral, setIsAddingGeneral] = useState(false);
  const [newGeneral, setNewGeneral] = useState({ name: "", source: "", amount: 0, date: new Date().toISOString().split('T')[0] });
  
  const [isAddingDetailed, setIsAddingDetailed] = useState(false);
  const [activeRevenueId, setActiveRevenueId] = useState<string | null>(null);
  const [editingAllocationId, setEditingAllocationId] = useState<string | null>(null);
  const [newDetailed, setNewDetailed] = useState({ 
    name: "", 
    percentage: 0,
    budgetItemId: "" as string,
    selectedPath: [] as string[]
  });

  const [showOutputDialog, setShowOutputDialog] = useState(false);

  interface BudgetItem {
    id: string;
    name: string;
    budget_id: string;
  }

  interface BudgetSubItem {
    id: string;
    name: string;
    budget_item_id: string | null;
    parent_sub_item_id: string | null;
  }

  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [budgetSubItems, setBudgetSubItems] = useState<BudgetSubItem[]>([]);
  const [filteredSubItems, setFilteredSubItems] = useState<BudgetSubItem[]>([]);
  const [filteredSubSubItems, setFilteredSubSubItems] = useState<BudgetSubItem[]>([]);

  useEffect(() => {
    const fetchBudgetData = async () => {
      const { data: items } = await supabase.from("budget_items").select("*").order("name");
      const { data: subs } = await supabase.from("budget_sub_items").select("*").order("name");
      
      if (items) setBudgetItems(items);
      if (subs) setBudgetSubItems(subs);
    };
    fetchBudgetData();
  }, []);

  const totalGeneralRevenue = useMemo(() => {
    return filteredRevenues.reduce((sum, r) => sum + r.amount, 0);
  }, [filteredRevenues]);

  const totalAllocated = useMemo(() => {
    return filteredRevenues.reduce((sum, r) => sum + r.allocations.reduce((s, a) => s + a.allocatedAmount, 0), 0);
  }, [filteredRevenues]);

  const handleAddGeneralRevenue = async () => {
    if (!newGeneral.name || !newGeneral.source || newGeneral.amount <= 0 || !newGeneral.date) {
      toast.error("يرجى إكمال جميع البيانات");
      return;
    }
    await addRevenue(newGeneral.name, newGeneral.source, newGeneral.amount, newGeneral.date);
    setNewGeneral({ name: "", source: "", amount: 0, date: new Date().toISOString().split('T')[0] });
    setIsAddingGeneral(false);
  };

  const handleDeleteGeneralRevenue = async (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذا الإيراد؟")) {
      await deleteRevenue(id);
    }
  };

  const handleUpdateDetailedPercentage = async (generalId: string, detailedId: string, newPercentage: number) => {
    if (isNaN(newPercentage) || detailedId.startsWith("empty-")) return;
    
    const revenue = revenues.find((r) => r.id === generalId);
    if (!revenue) return;

    const otherTotal = revenue.allocations
      .filter((d) => d.id !== detailedId)
      .reduce((s, d) => s + d.percentage, 0);

    if (otherTotal + newPercentage > 100.01) {
      toast.error("مجموع النسب لا يمكن أن يتجاوز 100%");
      return;
    }

    await updateAllocation(generalId, detailedId, { percentage: newPercentage });
  };

  const handleAddAllocationSubmit = async () => {
    if (!activeRevenueId || newDetailed.percentage < 0) {
      toast.error("يرجى إدخال نسبة صحيحة");
      return;
    }

    const revenue = revenues.find(r => r.id === activeRevenueId);
    if (!revenue) return;

    const currentTotal = revenue.allocations
      .filter(a => a.id !== editingAllocationId) // Don't count the one we are editing
      .reduce((s, a) => s + a.percentage, 0);

    if (currentTotal + newDetailed.percentage > 100.01) {
      toast.error("سيتم تجاوز إجمالي المبلغ المتاح");
      return;
    }

    // Determine the most specific item selected
    const selectedSubId = newDetailed.selectedPath[newDetailed.selectedPath.length - 1] || null;
    const selectedMainId = newDetailed.budgetItemId || null;

    if (!selectedMainId) {
      toast.error("يرجى اختيار البند الرئيسي على الأقل");
      return;
    }

    const mainItem = budgetItems.find(i => i.id === selectedMainId);
    const subItem = budgetSubItems.find(s => s.id === selectedSubId);
    
    const allocationName = subItem ? subItem.name : (mainItem?.name || "توزيع عام");

    if (editingAllocationId) {
      await updateAllocation(activeRevenueId, editingAllocationId, {
        name: allocationName,
        percentage: newDetailed.percentage,
        budgetItemId: selectedMainId,
        budgetSubItemId: selectedSubId
      });
    } else {
      await addAllocation(
        activeRevenueId, 
        allocationName, 
        newDetailed.percentage,
        selectedMainId,
        selectedSubId
      );
    }

    setIsAddingDetailed(false);
    setEditingAllocationId(null);
    setNewDetailed({ name: "", percentage: 0, budgetItemId: "", selectedPath: [] });
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="p-4 md:p-6 space-y-6 text-right font-sans" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الإيرادات وتوزيع الميزانية</h1>
          <p className="text-muted-foreground">توزيع الإيرادات بناءً على بنود موازنة الجمعية المعتمدة</p>
        </div>
        <div className="bg-primary rounded-lg px-3 py-1.5 flex items-center gap-2">
          <GlobalDateFilter />
          <Button variant="outline" size="sm" className="bg-white/10 text-white border-white/20 hover:bg-white/20" onClick={() => setShowOutputDialog(true)}>
             <ExternalLink className="w-4 h-4 ml-1" /> مخرجات التوزيع
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full"><DollarSign className="w-6 h-6 text-primary" /></div>
            <div>
              <p className="text-base text-muted-foreground">إجمالي الإيرادات</p>
              <p className="text-2xl font-bold text-primary">{totalGeneralRevenue.toLocaleString()} ر.س</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-green-50/50 border-green-200">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-full"><PieChart className="w-6 h-6 text-green-600" /></div>
            <div>
              <p className="text-base text-muted-foreground">المبالغ الموزعة</p>
              <p className="text-2xl font-bold text-green-600">{totalAllocated.toLocaleString()} ر.س</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-orange-50/50 border-orange-200">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 bg-orange-100 rounded-full"><DollarSign className="w-6 h-6 text-orange-600" /></div>
            <div>
              <p className="text-base text-muted-foreground">غير موزع</p>
              <p className="text-2xl font-bold text-orange-600">{(totalGeneralRevenue - totalAllocated).toLocaleString()} ر.س</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
          <h2 className="font-bold flex items-center gap-2 text-primary">
            <Split className="w-5 h-5" /> الربط الهيكلي بالميزانية
          </h2>
          {hasPermission('create_revenues') && (
            <Button onClick={() => setIsAddingGeneral(true)} size="sm" className="font-bold">
              <Plus className="w-4 h-4 ml-2" /> إيراد جديد
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-primary transition-none border-none">
                <TableHead className="bg-primary text-primary-foreground text-center font-bold border-l border-white/10 h-16 text-base uppercase tracking-tight">الإيراد</TableHead>
                <TableHead className="bg-primary/90 text-primary-foreground text-center font-bold border-l border-white/10 text-base">المصدر</TableHead>
                <TableHead className="bg-primary/80 text-primary-foreground text-center font-bold border-l border-white/10 text-base text-primary-foreground">المبلغ</TableHead>
                <TableHead className="bg-primary/95 text-primary-foreground text-center font-bold border-l border-white/10 text-sm text-primary-foreground">البند الرئيسي</TableHead>
                <TableHead className="bg-primary/90 text-primary-foreground text-center font-bold border-l border-white/10 text-sm text-primary-foreground">تفاصيل البنود الفرعية</TableHead>
                <TableHead className="bg-primary/70 text-primary-foreground text-center font-bold border-l border-white/10 text-base w-[120px]">النسبة (%)</TableHead>
                <TableHead className="bg-primary/65 text-primary-foreground text-center font-bold border-l border-white/10 text-base w-[120px]">المبلغ المتبقي</TableHead>
                <TableHead className="bg-primary/60 text-primary-foreground text-center font-bold w-20 text-sm text-primary-foreground">الإجراء</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isAddingGeneral && (
                <TableRow className="bg-primary/5">
                  <TableCell><Input className="h-8 text-center text-sm" placeholder="مسمى الإيراد" value={newGeneral.name} onChange={(e) => setNewGeneral({...newGeneral, name: e.target.value})} /></TableCell>
                  <TableCell><Input className="h-8 text-center text-sm" placeholder="المصدر" value={newGeneral.source} onChange={(e) => setNewGeneral({...newGeneral, source: e.target.value})} /></TableCell>
                  <TableCell><Input className="h-8 text-center text-sm" type="number" placeholder="المبلغ" value={newGeneral.amount || ""} onChange={(e) => setNewGeneral({...newGeneral, amount: Number(e.target.value)})} /></TableCell>
                  <TableCell colSpan={5} className="text-center text-muted-foreground text-sm italic">سيتم تطبيق التوزيع التلقائي فور الحفظ</TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-center">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleAddGeneralRevenue}><Check className="w-4 h-4 text-green-600" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsAddingGeneral(false)}><X className="w-4 h-4 text-red-600" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {filteredRevenues.length === 0 && !isAddingGeneral && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-20 text-muted-foreground italic text-lg">لا توجد سجلات حالية</TableCell>
                </TableRow>
              )}

              {filteredRevenues.map((revenue) => {
                const is_empty = revenue.allocations.length === 0;
                const allocations = !is_empty ? revenue.allocations : [{ id: `empty-${revenue.id}`, name: "غير موزع", percentage: 0, budgetItemId: null, budgetSubItemId: null, allocatedAmount: 0 }];
                const rowSpan = allocations.length;
                const totalAllocatedPercentage = revenue.allocations.reduce((sum, a) => sum + a.percentage, 0);
                const remainingAmount = revenue.amount * (1 - (totalAllocatedPercentage / 100));

                return allocations.map((allocation, index) => {
                  const budgetItem = budgetItems.find(i => i.id === allocation.budgetItemId);
                  const subItem = budgetSubItems.find(s => s.id === allocation.budgetSubItemId);
                  const is_placeholder = allocation.id.startsWith("empty-");
                  
                  const pathParts: string[] = [];
                  const buildPath = (sId: string) => {
                    const s = budgetSubItems.find(x => x.id === sId);
                    if (s) {
                      pathParts.unshift(s.name);
                      if (s.parent_sub_item_id) buildPath(s.parent_sub_item_id);
                    }
                  };

                  if (subItem) {
                    buildPath(subItem.id);
                  }
                  
                  const mainName = budgetItem?.name || (is_placeholder ? "بانتظار التوزيع" : "—");
                  const subPath = pathParts.join(" ← ") || "—";

                  return (
                    <TableRow key={allocation.id} className="hover:bg-muted/30 transition-colors group">
                      {index === 0 && (
                        <>
                          <TableCell rowSpan={rowSpan} className="text-center font-bold border-l border-border bg-primary/10 min-w-[140px]">
                            <input 
                              id={`name-input-${revenue.id}`}
                              key={`name-${revenue.id}`}
                              defaultValue={revenue.name} 
                              onBlur={(e) => updateRevenue(revenue.id, { name: e.target.value })}
                              className="bg-transparent border-none w-full text-center focus:ring-1 focus:ring-primary rounded p-1 outline-none font-bold"
                            />
                          </TableCell>
                          <TableCell rowSpan={rowSpan} className="text-center border-l border-border min-w-[110px]">
                            <input 
                              key={`source-${revenue.id}`}
                              defaultValue={revenue.source} 
                              onBlur={(e) => updateRevenue(revenue.id, { source: e.target.value })}
                              className="bg-transparent border-none w-full text-center focus:ring-1 focus:ring-primary rounded p-1 outline-none"
                            />
                          </TableCell>
                          <TableCell rowSpan={rowSpan} className="text-center font-bold border-l border-border text-primary min-w-[120px]">
                            <div className="flex items-center justify-center gap-1">
                                <input 
                                  key={`amount-${revenue.id}`}
                                  type="number"
                                  defaultValue={revenue.amount} 
                                  onBlur={(e) => updateRevenue(revenue.id, { amount: Number(e.target.value) })}
                                  className="bg-transparent border-none w-20 text-center font-bold text-primary focus:ring-1 focus:ring-primary rounded p-1 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <span className="text-[10px]">ر.س</span>
                            </div>
                          </TableCell>
                        </>
                      )}
                      
                      <TableCell className={`text-center border-l border-border min-w-[140px] ${is_placeholder ? "text-orange-500 italic text-lg" : "font-medium text-lg"}`}>
                        {mainName}
                      </TableCell>
                      
                      <TableCell className="text-center border-l border-border min-w-[200px] text-base font-medium text-primary/80">
                        {subPath}
                      </TableCell>
                      
                      <TableCell className="text-center border-l border-border bg-green-50/20">
                        {!is_placeholder ? (
                          <div className="flex items-center justify-center gap-1 group/input">
                            <input 
                              key={`perc-${allocation.id}`}
                              type="number"
                              defaultValue={allocation.percentage}
                              onBlur={(e) => handleUpdateDetailedPercentage(revenue.id, allocation.id, Number(e.target.value))}
                              className="bg-white/50 border border-transparent hover:border-green-200 w-20 text-center font-bold text-green-600 rounded h-10 text-lg outline-none focus:bg-white focus:border-green-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-all"
                            />
                            <span className="text-base text-green-600">%</span>
                          </div>
                        ) : (
                          <span className="text-base text-muted-foreground italic">أضف توزيع (+)</span>
                        )}
                      </TableCell>
                      
                      {index === 0 && (
                        <TableCell rowSpan={rowSpan} className="text-center border-l border-border bg-orange-50/20 font-bold text-orange-600 text-lg">
                          {Math.max(0, remainingAmount).toLocaleString()} <span className="text-sm">ر.س</span>
                        </TableCell>
                      )}
                      
                      <TableCell className="text-center font-bold text-base p-1.5 align-middle border-l border-border/10">
                        <div className="flex items-center justify-center gap-1">
                          {index === 0 && (
                            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50/80 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-sm">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-emerald-600 hover:bg-emerald-100/50 rounded-lg transition-colors" 
                                title="إضافة تخصيص جديد" 
                                onClick={() => {
                                  setActiveRevenueId(revenue.id);
                                  setEditingAllocationId(null);
                                  setNewDetailed({ name: "", percentage: 0, budgetItemId: "", selectedPath: [] });
                                  setIsAddingDetailed(true);
                                }}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>

                              <div className="w-[1px] h-4 bg-slate-300/50" />

                               <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-amber-600 hover:bg-amber-100/50 rounded-lg transition-colors" 
                                title="تعديل الإيراد" 
                                onClick={() => {
                                  setActiveRevenueId(revenue.id);
                                  if (!is_placeholder) {
                                    const alloc = revenue.allocations[0];
                                    setEditingAllocationId(alloc.id);
                                    const path: string[] = [];
                                    const getParents = (sId: string) => {
                                       const s = budgetSubItems.find(x => x.id === sId);
                                       if (s) {
                                         path.unshift(s.id);
                                         if (s.parent_sub_item_id) getParents(s.parent_sub_item_id);
                                       }
                                    };
                                    if (alloc.budgetSubItemId) getParents(alloc.budgetSubItemId);
                                    setNewDetailed({
                                      name: alloc.name,
                                      percentage: alloc.percentage,
                                      budgetItemId: alloc.budgetItemId || "",
                                      selectedPath: path
                                    });
                                  } else {
                                    setEditingAllocationId(null);
                                    setNewDetailed({ name: "", percentage: 0, budgetItemId: "", selectedPath: [] });
                                  }
                                  setIsAddingDetailed(true);
                                }}
                              >
                                 <Edit2 className="h-3.5 w-3.5" />
                               </Button>

                               <div className="w-[1px] h-4 bg-slate-300/50" />

                               <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-rose-600 hover:bg-rose-100/50 rounded-lg transition-colors" 
                                title="حذف الإيراد" 
                                onClick={() => deleteRevenue(revenue.id)}
                              >
                                 <Trash2 className="h-3.5 w-3.5" />
                               </Button>
                            </div>
                          )}
                          {!is_placeholder && index > 0 && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all px-1.5 py-1 bg-slate-100/50 rounded-xl border border-slate-200">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6 text-amber-600 hover:bg-amber-100 rounded-lg" 
                                title="تعديل هذا التوزيع" 
                                onClick={() => {
                                  setActiveRevenueId(revenue.id);
                                  setEditingAllocationId(allocation.id);
                                  const path: string[] = [];
                                  const getParents = (sId: string) => {
                                    const s = budgetSubItems.find(x => x.id === sId);
                                    if (s) {
                                      path.unshift(s.id);
                                      if (s.parent_sub_item_id) getParents(s.parent_sub_item_id);
                                    }
                                  };
                                  if (allocation.budgetSubItemId) getParents(allocation.budgetSubItemId);
                                  setNewDetailed({
                                    name: allocation.name,
                                    percentage: allocation.percentage,
                                    budgetItemId: allocation.budgetItemId || "",
                                    selectedPath: path
                                  });
                                  setIsAddingDetailed(true);
                                }}
                              >
                                <Edit2 className="h-3 w-3" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-6 w-6 text-rose-600 hover:bg-rose-100 rounded-lg" 
                                title="حذف هذا السطر" 
                                onClick={() => deleteAllocation(revenue.id, allocation.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                });
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add Allocation Dialog - Enhanced for Society Budget Structure */}
      <Dialog open={isAddingDetailed} onOpenChange={setIsAddingDetailed}>
        <DialogContent className="max-w-md text-right border-primary/20 shadow-xl" dir="rtl">
          <DialogHeader className="border-b pb-2 mb-2">
            <DialogTitle className="flex items-center gap-2 text-primary">
                <PieChart className="w-5 h-5" /> {editingAllocationId ? "تعديل تخصيص الإيراد" : "ربط الإيراد بموازنة الجمعية"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-4">
            <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground mr-1">البند الرئيسي</label>
                <Select onValueChange={(val) => {
                    setNewDetailed({...newDetailed, budgetItemId: val, selectedPath: []});
                }}>
                    <SelectTrigger className="text-right border-primary/20 focus:ring-primary"><SelectValue placeholder="اختر البند الرئيسي" /></SelectTrigger>
                    <SelectContent className="text-right">{budgetItems.map(i => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}</SelectContent>
                </Select>
            </div>
            
            {newDetailed.budgetItemId && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                {[...newDetailed.selectedPath, null].map((currentSelectedId, levelIdx) => {
                  const parentId = levelIdx === 0 ? null : newDetailed.selectedPath[levelIdx - 1];
                  const options = budgetSubItems.filter(s => 
                    levelIdx === 0 
                      ? (s.budget_item_id === newDetailed.budgetItemId && !s.parent_sub_item_id)
                      : (s.parent_sub_item_id === parentId)
                  );

                  if (options.length === 0 && levelIdx > 0) return null;
                  if (options.length === 0 && levelIdx === 0) return <p key="no-subs" className="text-xs text-muted-foreground mr-2 italic">لا توجد بنود فرعية متاحة</p>;

                  return (
                    <div key={levelIdx} className="space-y-1">
                      <label className="text-xs font-bold text-primary/60 mr-1">
                        {levelIdx === 0 ? "البند الفرعي" : `مستوى إضافي ${levelIdx + 1}`}
                      </label>
                      <Select 
                        value={currentSelectedId || "none"}
                        onValueChange={(val) => {
                          const newPath = newDetailed.selectedPath.slice(0, levelIdx);
                          if (val !== "none") newPath.push(val);
                          setNewDetailed({...newDetailed, selectedPath: newPath});
                        }}
                      >
                        <SelectTrigger className="text-right border-primary/10 h-9 text-xs">
                          <SelectValue placeholder="— اختر —" />
                        </SelectTrigger>
                        <SelectContent className="text-right">
                          <SelectItem value="none" className="text-muted-foreground italic">توقف عند هذا المستوى</SelectItem>
                          {options.map(o => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2">
                <div className="p-3 bg-primary/5 rounded-lg border border-primary/10">
                    <label className="text-sm font-bold block mb-2">نسبة التخصيص (%)</label>
                    <div className="relative">
                        <Input 
                            type="number" 
                            value={newDetailed.percentage || ""} 
                            onChange={(e) => setNewDetailed({...newDetailed, percentage: Number(e.target.value)})} 
                            placeholder="مثال: 50" 
                            className="text-center font-bold text-green-700 border-primary/30 h-12 text-lg"
                        />
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-primary">%</span>
                    </div>
                </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-start">
            <Button variant="outline" className="flex-1" onClick={() => { setIsAddingDetailed(false); setEditingAllocationId(null); }}>إلغاء</Button>
            <Button className="flex-1 font-bold" onClick={handleAddAllocationSubmit}>{editingAllocationId ? "حفظ التعديلات" : "حفظ التوزيع"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showOutputDialog} onOpenChange={setShowOutputDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] text-right" dir="rtl">
          <DialogHeader><DialogTitle className="text-primary border-b pb-2">مخرجات التوزيع التفصيلية</DialogTitle></DialogHeader>
          <div className="py-10 text-center">
            <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">جاري إنشاء التقارير المالية وحساب الأرصدة المتبقية بناءً على موازنة الجمعية...</p>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
};

export default Revenues;
