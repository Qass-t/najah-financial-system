import React, { useState, useMemo, useEffect } from "react";
import { Plus, RefreshCw, Filter, Loader2, Coins, ArrowRight, X, Edit2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useBudgetsStore } from "@/context/BudgetsContext";
import type { BudgetItem, SubItem } from "@/hooks/useBudgets";
import { useExpenses } from "@/hooks/useExpenses";
import { useRevenueAllocations } from "@/hooks/useRevenueAllocations";
import { useBudgetBalance } from "@/hooks/useBudgetBalance";
import { toast } from "sonner";
import { EditableCell } from "@/components/budget/EditableCell";

interface ViewState {
  type: "budgets" | "items" | "subitems";
  budgetId?: string;
  budgetName?: string;
  itemId?: string;
  itemName?: string;
  parentSubItemId?: string;
  parentSubItemName?: string;
  parentItemId?: string;
  parentItemName?: string;
}

const ASSOCIATION_BUDGET_NAME = "موازنة الجمعية";

const Budgets = () => {
  const { 
    budgets = [], 
    loading: budgetsLoading, 
    addBudget, 
    deleteBudget, 
    fetchBudgets,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    addSubItem,
    addNestedSubItem,
    updateSubItem,
    deleteSubItem
  } = useBudgetsStore();
  
  const { expenses = [], loading: expensesLoading } = useExpenses();
  const { getAllocatedForSubItem, loading: allocationsLoading, refetch: refetchAllocations } = useRevenueAllocations();
  const { totalAvailable, loading: balanceLoading, refetch: refetchBalance } = useBudgetBalance();
  const { hasPermission } = usePermissions();
  
  const [isOpen, setIsOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; type: "budget" | "item" | "subitem" } | null>(null);
  const [viewState, setViewState] = useState<ViewState>({ type: "budgets" });
  const [hasAutoNavigated, setHasAutoNavigated] = useState(false);
  const [isBootstrappingAssociation, setIsBootstrappingAssociation] = useState(false);

  useEffect(() => {
    if (budgetsLoading) return;
    if (budgets.find(b => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME)) return;
    if (isBootstrappingAssociation) return;
    
    setIsBootstrappingAssociation(true);
    const bootstrap = async () => {
      try {
        await addBudget(ASSOCIATION_BUDGET_NAME, new Date().getFullYear().toString());
        await fetchBudgets();
      } catch (e) {
        console.error("Bootstrap error:", e);
      } finally {
        setIsBootstrappingAssociation(false);
      }
    };
    bootstrap();
  }, [budgetsLoading, budgets]);
  
  useEffect(() => {
    const assoc = budgets.find(b => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME);
    if (!budgetsLoading && !hasAutoNavigated && assoc) {
      setViewState({ type: "items", budgetId: assoc.id, budgetName: assoc.name });
      setHasAutoNavigated(true);
    }
  }, [budgetsLoading, hasAutoNavigated, budgets]);

  const associationBudget = useMemo(() => 
    budgets.find(b => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME) || null, 
  [budgets]);

  const countLeafNodes = (subItem: SubItem): number => {
    if (!subItem.subItems || subItem.subItems.length === 0) return 1;
    return subItem.subItems.reduce((acc, child) => acc + countLeafNodes(child), 0);
  };

  const calculateSubItemValue = (subItem: SubItem): number => {
    const base = (subItem.count || 0) * (subItem.unitCost || 0);
    const additional = getAllocatedForSubItem ? getAllocatedForSubItem(subItem.id) : 0;
    const childrenTotal = (subItem.subItems || []).reduce((sum, child) => sum + calculateSubItemValue(child), 0);
    return base + additional + childrenTotal;
  };

  const getSubItemRowSpan = (sub: SubItem): number => {
    const childrenCount = (sub.subItems || []).reduce((acc, child) => acc + getSubItemRowSpan(child), 0);
    return 1 + childrenCount;
  };

  const calculateItemRowSpan = (item: BudgetItem): number => {
    if (!item.subItems || item.subItems.length === 0) return 1;
    return item.subItems.reduce((acc, sub) => acc + getSubItemRowSpan(sub), 0);
  };

  const calculateItemValue = (item: BudgetItem): number => {
    return (item.subItems || []).reduce((sum, sub) => sum + calculateSubItemValue(sub), 0);
  };

  const totalBudgetValue = useMemo(() => {
    // Priority: Display total available resources (Initial + All Revenues) 
    // as the "Comprehensive Budget" per user requirement.
    return totalAvailable || 0;
  }, [totalAvailable]);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{ id: string; name: string; type: "budget" | "item" | "subitem" } | null>(null);
  const [editName, setEditName] = useState("");

  const formatNumber = (num: number) => (num || 0).toLocaleString("ar-SA");
  
  const handleRefresh = async () => {
    try {
      await Promise.all([fetchBudgets(), refetchAllocations(), refetchBalance()]);
      toast.success("تم تحديث البيانات");
    } catch (e) {
      toast.error("خطأ في التحديث");
    }
  };

  const currentBudget = useMemo(() => 
    viewState.budgetId ? budgets.find(b => b.id === viewState.budgetId) : null, 
  [budgets, viewState.budgetId]);

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;
    try {
      if (viewState.type === "budgets") await addBudget(newItemName, new Date().getFullYear().toString());
      else if (viewState.type === "items" && viewState.budgetId) await addBudgetItem(viewState.budgetId, newItemName);
      else if (viewState.type === "subitems") {
        if (viewState.parentSubItemId) {
          await addNestedSubItem(viewState.parentSubItemId, newItemName, 1, 0);
        } else if (viewState.itemId) {
          await addSubItem(viewState.itemId, newItemName, 1, 0);
        }
      }
      setNewItemName(""); 
      setIsOpen(false); 
      toast.success("تم الإضافة بنجاح");
    } catch (e) { 
      toast.error("حدث خطأ أثناء الإضافة"); 
    }
  };

  const loading = budgetsLoading || expensesLoading || isBootstrappingAssociation || allocationsLoading || balanceLoading;

  if (loading && budgets.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">جاري تحميل الميزانية المعتمدة...</p>
      </div>
    );
  }

  return (
    <main className="flex-1 p-4 md:p-6 overflow-auto bg-background" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-6 text-right font-sans">
        {/* Main Dashboard Summary */}
        <div className="flex justify-center mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            <Card className="bg-card rounded-[2rem] px-10 py-6 shadow-2xl border border-primary/10 flex items-center gap-8 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-16 translate-x-16 blur-3xl pointer-events-none" />
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
                <Coins className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-black tracking-widest mb-1 opacity-70">إجمالي الميزانية الكلية (رصيد + إيرادات)</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-black text-foreground tabular-nums tracking-tighter">
                    {formatNumber(totalAvailable)} <span className="text-sm font-normal not-italic">ر.س</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <p className="text-muted-foreground text-sm font-bold">المبالغ الواردة فعلياً</p>
                </div>
              </div>
            </Card>

            <Card className="bg-white rounded-[2rem] px-10 py-6 shadow-xl border border-emerald-100 flex items-center gap-8 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-50 rounded-full translate-y-16 -translate-x-16 blur-3xl pointer-events-none" />
              <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg group-hover:-rotate-6 transition-transform">
                <Target className="w-8 h-8 text-white" />
              </div>
              <div>
                <p className="text-xs text-emerald-800/60 uppercase font-black tracking-widest mb-1">إجمالي المخطط (موازنة الجمعية)</p>
                <p className="text-4xl font-black text-emerald-950 tabular-nums tracking-tighter">
                  {(associationBudget?.items || []).reduce((sum, item) => sum + calculateItemValue(item), 0).toLocaleString("ar-SA")} <span className="text-sm font-normal not-italic">ر.س</span>
                </p>
                <div className="flex items-center gap-2 mt-1">
                  {totalAvailable >= (associationBudget?.items || []).reduce((sum, item) => sum + calculateItemValue(item), 0) ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <p className="text-emerald-700 text-sm font-bold">مغطى بالكامل</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <p className="text-amber-700 text-sm font-bold">يحتاج تمويل إضافي</p>
                    </>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Floating Top Controls */}
        <div className="bg-card/50 backdrop-blur-md rounded-2xl p-4 shadow-sm border border-border flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10">
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                 <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center"><Filter className="w-4 h-4 text-muted-foreground" /></div>
                 <span className="font-black text-lg">{viewState.budgetName || "الميزانية"}</span>
              </div>
              {hasPermission('create_budgets') && (
                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="rounded-xl shadow-lg hover:shadow-primary/20 transition-all font-bold">
                       <Plus className="w-4 h-4 ml-2" /> إضافة بند رئيسي
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="text-right rounded-2xl" dir="rtl">
                    <DialogHeader>
                      <DialogTitle className="font-bold">
                        {viewState.type === "items" ? "إضافة بند موازنة رئيسي" : 
                         viewState.type === "subitems" ? `إضافة بند فرعي إلى: ${viewState.parentSubItemName || viewState.itemName}` : 
                         "إضافة موازنة جديدة"}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <Label className="text-xs font-bold opacity-70">اسم البند أو النشاط</Label>
                      <Input value={newItemName} onChange={e => setNewItemName(e.target.value)} placeholder="مثلاً: الرواتب والأجور..." className="rounded-xl h-12" autoFocus />
                      <Button onClick={handleAddItem} className="w-full rounded-xl py-6 font-bold text-lg">تأكيد الإضافة</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
           </div>
           <Button onClick={handleRefresh} variant="ghost" size="sm" className="hover:bg-muted font-bold text-muted-foreground">
             <RefreshCw className={`w-4 h-4 ml-2 ${loading ? 'animate-spin' : ''}`} /> 
             {loading ? 'جاري التحديث...' : 'تزامن البيانات'}
           </Button>
        </div>

        {/* Hierarchical Analysis Table */}
        <div className="bg-card rounded-[1.5rem] shadow-xl border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b-2 border-primary/20">
                <TableHead className="w-[140px] bg-primary/95 text-primary-foreground font-black text-base text-center p-2 rounded-tr-xl">البند الرئيسي</TableHead>
                <TableHead className="w-[140px] bg-primary/90 text-primary-foreground font-black text-base text-center p-2">البند الفرعي</TableHead>
                <TableHead className="bg-primary/80 text-primary-foreground font-black text-base text-center p-2">التفاصيل والتسلسل</TableHead>
                <TableHead className="w-[110px] bg-primary/70 text-primary-foreground font-black text-sm text-center p-2">المسجل بالموازنة</TableHead>
                <TableHead className="w-[110px] bg-primary/60 text-primary-foreground font-black text-sm text-center p-2">المدفوع/المحقق</TableHead>
                <TableHead className="w-[110px] bg-primary/50 text-white font-black text-sm text-center p-2">الإجمالي الفعلي</TableHead>
                <TableHead className="w-[80px] bg-primary/40 text-primary-foreground font-black text-base text-center p-2 rounded-tl-xl ml-2">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(currentBudget?.items || []).map((item) => {
                const totalItemRows = calculateItemRowSpan(item);
                
                // Recursive function to render the tree items
                const renderSubItemTree = (sub: SubItem, level: number, parentIds: { itemId: string, level0Id?: string, isFirstOfItem: boolean, isFirstOfLevel0: boolean, itemRowSpan: number, level0RowSpan: number }) => {
                  const subRowSpan = getSubItemRowSpan(sub);
                  const children = sub.subItems || [];
                  const isLevel0 = level === 0;

                  return (
                    <React.Fragment key={sub.id}>
                      {/* Render current item row */}
                      <TableRow className={`hover:bg-muted/30 group border-b border-border/50 transition-colors ${
                        level === 0 ? 'bg-primary/[0.02]' : 
                        level === 1 ? 'bg-primary/[0.04]' : 
                        level === 2 ? 'bg-primary/[0.06]' : 
                        'bg-primary/[0.08]'
                      }`}>
                        {parentIds.isFirstOfItem && (
                          <TableCell rowSpan={parentIds.itemRowSpan} className="text-right font-black border-l border-border bg-primary/10 text-base p-4 leading-relaxed relative align-top">
                            <div className="sticky top-20">
                              {item.name}
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="mt-2 opacity-0 group-hover:opacity-100 h-6 w-6 rounded-full bg-white shadow-sm border block"
                                onClick={() => {
                                  setViewState(prev => ({ ...prev, type: 'subitems', itemId: item.id, itemName: item.name, parentSubItemId: undefined }));
                                  setIsOpen(true);
                                }}
                              >
                                <Plus className="h-3 w-3 text-primary" />
                              </Button>
                            </div>
                          </TableCell>
                        )}

                        {isLevel0 && (
                          <TableCell rowSpan={subRowSpan} className="text-center font-bold border-l border-border bg-primary/5 text-sm p-3 relative align-top">
                            <div className="sticky top-24">
                              {sub.name}
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="mt-2 opacity-0 group-hover:opacity-100 h-5 w-5 mx-auto rounded-full bg-white shadow-sm border block"
                                onClick={() => {
                                  setViewState(prev => ({ ...prev, type: 'subitems', parentSubItemId: sub.id, parentSubItemName: sub.name }));
                                  setIsOpen(true);
                                }}
                              >
                                <Plus className="h-2 w-2 text-primary" />
                              </Button>
                            </div>
                          </TableCell>
                        )}

                        {/* Hierarchical Details Column (handles Levels 1 to 10+) */}
                        {!isLevel0 && (
                          <TableCell className="text-right border-l border-border p-2">
                            <div 
                              className="flex items-center gap-2 group/label relative"
                              style={{ paddingRight: `${level * 24}px` }}
                            >
                              {/* Connector Lines */}
                              <div className="flex items-center shrink-0">
                                <div className="absolute top-0 bottom-0 w-[1px] bg-primary/20" style={{ right: `${(level * 24) - 12}px` }} />
                                <div className="w-4 h-[1px] bg-primary/30" />
                                <div className="w-1.5 h-1.5 rounded-full bg-primary/40 shrink-0" />
                              </div>
                              
                              <div className="flex flex-col">
                                <span className={`font-medium transition-all ${
                                  level === 1 ? 'text-sm text-foreground' : 
                                  level === 2 ? 'text-[13px] text-foreground/90' : 
                                  'text-xs text-foreground/80'
                                }`}>
                                  {sub.name}
                                </span>
                                {level > 1 && (
                                  <span className="text-[10px] text-primary/50 font-bold uppercase tracking-tighter">مستوى {level + 1}</span>
                                )}
                              </div>

                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="opacity-0 group-hover:opacity-100 h-5 w-5 mr-auto rounded-full bg-primary/5 hover:bg-primary/20 transition-all"
                                onClick={() => {
                                  setViewState(prev => ({ ...prev, type: 'subitems', parentSubItemId: sub.id, parentSubItemName: sub.name }));
                                  setIsOpen(true);
                                }}
                              >
                                <Plus className="h-2.5 w-2.5 text-primary" />
                              </Button>
                            </div>
                          </TableCell>
                        )}

                        {/* If level 0, show empty Details cell for children to fill in below */}
                        {isLevel0 && (
                          <TableCell className="text-center border-l border-border bg-primary/[0.01] opacity-20 text-xs">
                            —
                          </TableCell>
                        )}

                        <TableCell className="text-center border-l border-border tabular-nums text-base">
                          <EditableCell 
                            value={sub.unitCost * sub.count} 
                            type="number" 
                            onSave={(v) => updateSubItem(sub.id, { unitCost: Number(v), count: 1 })} 
                          />
                        </TableCell>
                        <TableCell className="text-center border-l border-border font-black text-primary tabular-nums text-base">
                          {(getAllocatedForSubItem(sub.id)).toLocaleString()} ر.س
                        </TableCell>
                        <TableCell className="text-center font-black text-primary tabular-nums text-xl bg-primary/[0.04]">
                          {((sub.count * sub.unitCost) + getAllocatedForSubItem(sub.id)).toLocaleString()} ر.س
                        </TableCell>
                        <TableCell className="p-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-primary hover:bg-primary/20" onClick={() => { setEditingItem({id: sub.id, name: sub.name, type: "subitem"}); setEditName(sub.name); setEditDialogOpen(true); }}><Edit2 className="h-3 w-3" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/20" onClick={() => { setItemToDelete({id: sub.id, type: "subitem"}); setDeleteDialogOpen(true); }}><X className="h-3 w-3" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Recurse for children */}
                      {children.map((child, idx) => 
                        renderSubItemTree(child, level + 1, { 
                          itemId: item.id, 
                          isFirstOfItem: false, 
                          isFirstOfLevel0: false, 
                          itemRowSpan: 0, 
                          level0RowSpan: 0 
                        })
                      )}
                    </React.Fragment>
                  );
                };

                if (item.subItems.length === 0) {
                  return (
                    <TableRow key={item.id} className="hover:bg-muted/30 group border-b border-border/50">
                      <TableCell className="text-right font-black border-l border-border bg-primary/[0.08] text-sm p-2 leading-tight relative min-w-[140px]">
                        {item.name}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 h-5 w-5 rounded-full bg-white shadow-sm border"
                          onClick={() => {
                            setViewState(prev => ({ ...prev, type: 'subitems', itemId: item.id, itemName: item.name, parentSubItemId: undefined }));
                            setIsOpen(true);
                          }}
                        >
                          <Plus className="h-2 w-2 text-primary" />
                        </Button>
                      </TableCell>
                      <TableCell className="text-center border-l border-border opacity-30">—</TableCell>
                      <TableCell className="text-center border-l border-border opacity-30">—</TableCell>
                      <TableCell className="text-center border-l border-border font-medium tabular-nums text-sm">0 ر.س</TableCell>
                      <TableCell className="text-center border-l border-border font-bold text-primary tabular-nums text-sm">0 ر.س</TableCell>
                      <TableCell className="text-center font-black text-primary tabular-nums text-sm">0 ر.س</TableCell>
                      <TableCell className="p-2 text-center">
                         <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/10" onClick={() => { setEditingItem({id: item.id, name: item.name, type: "item"}); setEditName(item.name); setEditDialogOpen(true); }}><Edit2 className="h-3 w-3" /></Button>
                         <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => { setItemToDelete({id: item.id, type: "item"}); setDeleteDialogOpen(true); }}><X className="h-3 w-3" /></Button>
                      </TableCell>
                    </TableRow>
                  );
                }

                return item.subItems.flatMap((level1Sub, l1Idx) => 
                  renderSubItemTree(level1Sub, 0, { 
                    itemId: item.id, 
                    isFirstOfItem: l1Idx === 0, 
                    isFirstOfLevel0: true, 
                    itemRowSpan: totalItemRows, 
                    level0RowSpan: getSubItemRowSpan(level1Sub) 
                  })
                );
              })}
              {(!currentBudget?.items || currentBudget.items.length === 0) && (
                <TableRow>
                   <TableCell colSpan={7} className="py-20 text-center">
                      <div className="flex flex-col items-center gap-4 opacity-40">
                         <AlertCircle className="w-12 h-12" />
                         <p className="font-bold">لم يتم العثور على بنود موازنة لهذا العام.</p>
                      </div>
                   </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Navigation / Footer Logic if needed */}
        {budgets.length > 1 && (
           <div className="flex justify-end gap-2 pt-4">
              <span className="text-xs text-muted-foreground font-bold italic">نظام موازنة الجمعية (إصدار {new Date().getFullYear()})</span>
           </div>
        )}
      </div>
      
      {/* Edit Dialog Logic */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="text-right rounded-3xl" dir="rtl">
          <DialogHeader><DialogTitle className="font-black text-xl">تعديل المسميات والمصطلحات</DialogTitle></DialogHeader>
          <div className="space-y-6 pt-4 pb-2">
            <div className="space-y-2">
              <Label className="text-xs font-black uppercase tracking-widest text-primary">الاسم الجديد للمدخل المالي</Label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} className="rounded-xl h-12 font-bold" autoFocus />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="rounded-xl">إلغاء</Button>
              <Button className="rounded-xl font-bold" onClick={async () => {
                if (!editName.trim()) return;
                try {
                  if (editingItem?.type === "item") await updateBudgetItem(editingItem.id, editName);
                  else if (editingItem?.type === "subitem") await updateSubItem(editingItem.id, { name: editName });
                  setEditDialogOpen(false); 
                  toast.success("تم تحديث المسمى بنجاح");
                } catch (e) { toast.error("فشل التحديث"); }
              }}>حفظ التغييرات</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Permanent Deletion Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent dir="rtl" className="text-right rounded-3xl border-destructive/20 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive font-black text-2xl flex items-center gap-3">
              <AlertCircle className="w-8 h-8" /> حذف بند الميزانية؟
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg font-medium text-foreground/80 pt-2 leading-relaxed">
              تحذير: أنت على وشك حذف هذا البند وجميع تفرعاته المالية بشكل نهائي. لن تتمكن من التراجع عن هذه العملية لاحقاً.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-3 mt-6">
            <AlertDialogCancel className="rounded-xl border-none bg-muted hover:bg-muted/80">تراجع وإلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!itemToDelete) return;
              try {
                if (itemToDelete.type === "budget") await deleteBudget(itemToDelete.id);
                else if (itemToDelete.type === "item") await deleteBudgetItem(itemToDelete.id);
                else if (itemToDelete.type === "subitem") await deleteSubItem(itemToDelete.id);
                setDeleteDialogOpen(false); 
                toast.success("تم الحذف بنجاح");
              } catch (e) { toast.error("فشل الحذف"); }
            }} className="bg-destructive hover:bg-destructive/90 rounded-xl px-10 font-bold shadow-lg shadow-destructive/20">تأكيد الحذف النهائي</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};

export default Budgets;
