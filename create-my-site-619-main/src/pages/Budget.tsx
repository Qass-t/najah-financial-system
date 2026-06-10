import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Plus, Trash2, Pencil, Loader2, Save, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { useBudgetsStore } from "@/context/BudgetsContext";
import type { BudgetItem, SubItem } from "@/hooks/useBudgets";
import { EditableCell } from "@/components/budget/EditableCell";
import { NestedSubItemForm, type FormSubItem } from "@/components/budget/NestedSubItemForm";
import { usePermissions } from "@/hooks/usePermissions";
import { useBudgetBalance } from "@/hooks/useBudgetBalance";

const ASSOCIATION_BUDGET_NAME = "موازنة الجمعية";

const BudgetPage = () => {
  const {
    budgets,
    loading,
    addBudget,
    addBudgetItem,
    updateBudgetItem,
    deleteBudgetItem,
    addSubItem,
    addNestedSubItem,
    updateSubItem,
    deleteSubItem,
    fetchBudgets,
  } = useBudgetsStore();

  const { canEdit, hasPermission } = usePermissions();
  const { totalAvailable, totalBudgetAllocated, remainingBalance, loading: balanceLoading } = useBudgetBalance();

  const associationBudget = useMemo(() => {
    return budgets.find((b) => (b.name || "").trim() === ASSOCIATION_BUDGET_NAME) ?? null;
  }, [budgets]);

  const [isBootstrapping, setIsBootstrapping] = useState(false);

  useEffect(() => {
    if (loading || associationBudget || isBootstrapping || !canEdit()) return;
    setIsBootstrapping(true);
    (async () => {
      try {
        await addBudget(ASSOCIATION_BUDGET_NAME, new Date().getFullYear().toString());
        await fetchBudgets();
      } finally {
        setIsBootstrapping(false);
      }
    })();
  }, [loading, associationBudget, isBootstrapping, canEdit, addBudget, fetchBudgets]);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [deleteId, setDeleteId] = useState<{ id: string; type: "item" | "subitem"; name: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [mainItem, setMainItem] = useState("");
  const [formSubItems, setFormSubItems] = useState<FormSubItem[]>([]);
  
  const [showNestedForm, setShowNestedForm] = useState(false);
  const [parentSubItemForNested, setParentSubItemForNested] = useState<{ id: string; name: string } | null>(null);
  const [nestedSubItemName, setNestedSubItemName] = useState("");
  const [nestedSubItemCount, setNestedSubItemCount] = useState(1);
  const [nestedSubItemUnitCost, setNestedSubItemUnitCost] = useState(0);
  
  const [showEditSubForm, setShowEditSubForm] = useState(false);
  const [subBeingEdited, setSubBeingEdited] = useState<SubItem | null>(null);
  const [editSubName, setEditSubName] = useState("");
  const [editSubCount, setEditSubCount] = useState(1);
  const [editSubUnitCost, setEditSubUnitCost] = useState(0);

  const resetForm = () => {
    setMainItem("");
    setFormSubItems([]);
    setEditingItem(null);
  };

  const calculateSubItemRowSpan = (sub: SubItem): number => {
    if (!sub.subItems || sub.subItems.length === 0) return 1;
    return sub.subItems.reduce((acc, child) => acc + calculateSubItemRowSpan(child), 0);
  };

  const calculateItemRowSpan = (item: BudgetItem): number => {
    if (!item.subItems || item.subItems.length === 0) return 1;
    return item.subItems.reduce((acc, sub) => acc + calculateSubItemRowSpan(sub), 0);
  };

  const openEditDialog = (item: BudgetItem) => {
    const convertToFormItems = (subs: SubItem[]): FormSubItem[] => {
      return subs.map(s => ({
        tempId: s.id, // We use existing ID as tempId for identifying existing items
        name: s.name,
        count: s.count,
        unitCost: s.unitCost,
        expanded: false,
        children: s.subItems ? convertToFormItems(s.subItems) : []
      }));
    };

    setEditingItem(item);
    setMainItem(item.name);
    setFormSubItems(convertToFormItems(item.subItems || []));
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!mainItem.trim() || !associationBudget) return;
    setIsSaving(true);
    try {
      if (editingItem) {
        await updateBudgetItem(editingItem.id, mainItem);
      } else {
        await addBudgetItem(associationBudget.id, mainItem);
      }
      await fetchBudgets();
      setShowForm(false);
      resetForm();
      toast.success("تم الحفظ بنجاح");
    } catch (e) {
      toast.error("حدث خطأ أثناء الحفظ");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsSaving(true);
    try {
      if (deleteId.type === "item") await deleteBudgetItem(deleteId.id);
      else await deleteSubItem(deleteId.id);
      toast.success("تم الحذف بنجاح");
      setDeleteId(null);
    } finally {
      setIsSaving(false);
    }
  };

  const openAddNested = (subId: string, subName: string) => {
    setParentSubItemForNested({ id: subId, name: subName });
    setNestedSubItemName("");
    setNestedSubItemCount(1);
    setNestedSubItemUnitCost(0);
    setShowNestedForm(true);
  };

  const handleAddNested = async () => {
    if (!parentSubItemForNested || !nestedSubItemName.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await addNestedSubItem(parentSubItemForNested.id, nestedSubItemName, nestedSubItemCount, nestedSubItemUnitCost);
      await fetchBudgets();
      setShowNestedForm(false);
      toast.success("تم الإضافة بنجاح");
    } catch (e) {
      toast.error("خطأ في الإضافة");
    } finally {
      setIsSaving(false);
    }
  };

  const openEditSub = (sub: SubItem) => {
    setSubBeingEdited(sub);
    setEditSubName(sub.name);
    setEditSubCount(sub.count);
    setEditSubUnitCost(sub.unitCost);
    setShowEditSubForm(true);
  };

  const handleUpdateSub = async () => {
    if (!subBeingEdited || !editSubName.trim() || isSaving) return;
    setIsSaving(true);
    try {
      await updateSubItem(subBeingEdited.id, {
        name: editSubName,
        count: editSubCount,
        unitCost: editSubUnitCost
      });
      await fetchBudgets();
      setShowEditSubForm(false);
      toast.success("تم التحديث بنجاح");
    } catch (e) {
      toast.error("خطأ في التحديث");
    } finally {
      setIsSaving(false);
    }
  };

  const renderRows = (item: BudgetItem) => {
    const totalItemRows = calculateItemRowSpan(item);
    
    interface FlatRow {
      sub: SubItem;
      isFirstOfMain: boolean;
      // List of parents to render in hierarchy columns
      parents: { name: string; id: string; rowSpan: number; shouldRender: boolean; level: number }[];
    }
    
    const flatRows: FlatRow[] = [];
    
    const flatten = (sub: SubItem, isFirstOfMain: boolean, parentHierarchy: { name: string; id: string; rowSpan: number; shouldRender: boolean; level: number }[]) => {
      const isLeaf = !sub.subItems || sub.subItems.length === 0;
      const rowSpan = calculateSubItemRowSpan(sub);

      const currentItemInfo = { name: sub.name, id: sub.id, rowSpan, shouldRender: true, level: parentHierarchy.length };
      const currentHierarchy = [...parentHierarchy, currentItemInfo];

      if (isLeaf) {
        flatRows.push({ sub, isFirstOfMain, parents: currentHierarchy });
      } else {
        sub.subItems.forEach((child, idx) => {
          // Pass down hierarchy, but mark parents as already rendered after the first child
          const adjustedHierarchy = currentHierarchy.map((h, i) => ({
            ...h,
            shouldRender: i === currentHierarchy.length - 1 ? idx === 0 : h.shouldRender
          }));
          flatten(child, isFirstOfMain && idx === 0, adjustedHierarchy);
        });
      }
    };

    if (!item.subItems || item.subItems.length === 0) {
      return [
        <TableRow key={item.id} className="bg-white border-b">
          <TableCell className="bg-[#1b4332] text-white text-center font-bold border-l p-2 w-[120px]">{item.name}</TableCell>
          <TableCell colSpan={7} className="text-center text-muted-foreground italic bg-slate-50 py-8">لا يوجد بنود فرعية. استخدم زر (+) للبدء.</TableCell>
          <TableCell className="text-center p-2">
             <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600" onClick={() => { setEditingItem(item); setShowForm(true); }}><Plus className="h-4 w-4" /></Button>
             <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => setDeleteId({id: item.id, type: "item", name: item.name})}><Trash2 className="h-4 w-4" /></Button>
          </TableCell>
        </TableRow>
      ];
    }

    item.subItems.forEach((sub, i) => flatten(sub, i === 0, []));

    return flatRows.map((row, idx) => {
      const { sub, isFirstOfMain, parents } = row;
      const annualTarget = sub.count * sub.unitCost;
      const monthlyAvg = Math.round(annualTarget / 12);

      // Find labels for Sub 1 and Sub 2 columns
      const sub1Info = parents.find(p => p.level === 0);
      const sub2Info = parents.find(p => p.level === 1);

      return (
        <TableRow key={sub.id} className="hover:bg-slate-50 border-b group">
          {/* Main Category */}
          {isFirstOfMain && (
            <TableCell rowSpan={totalItemRows} style={{ verticalAlign: 'middle' }} className="bg-[#1b4332] text-white text-center font-bold border-l w-[120px] sticky right-0 z-10 p-0">
               <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '12px 4px' }}>
                <span className="text-base leading-tight">{item.name}</span>
              </div>
            </TableCell>
          )}

          {/* Sub Row 1 */}
          {sub1Info?.shouldRender ? (
             <TableCell rowSpan={sub1Info.rowSpan} style={{ verticalAlign: 'middle' }} className="bg-[#f0f4f0] text-center font-bold border-l text-emerald-900 w-[120px] p-0">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '8px 4px' }}>
                   <EditableCell value={sub1Info.name} type="text" onSave={(v) => updateSubItem(sub1Info.id, { name: String(v) })} canEdit={canEdit()} className="text-sm" />
                </div>
             </TableCell>
          ) : !sub1Info && (
             <TableCell style={{ verticalAlign: 'middle' }} className="bg-slate-50/30 text-center border-l opacity-20 w-[120px] p-1 text-xs">—</TableCell>
          )}

          {/* Sub Row 2 */}
          {sub2Info?.shouldRender ? (
             <TableCell rowSpan={sub2Info.rowSpan} style={{ verticalAlign: 'middle' }} className="bg-[#f8faf8] text-center font-bold border-l text-slate-700 w-[120px] p-0">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '8px 4px' }}>
                   <EditableCell value={sub2Info.name} type="text" onSave={(v) => updateSubItem(sub2Info.id, { name: String(v) })} canEdit={canEdit()} className="text-sm" />
                </div>
             </TableCell>
          ) : !sub2Info && (
             <TableCell style={{ verticalAlign: 'middle' }} className="bg-slate-50/10 text-center border-l opacity-10 w-[120px] p-1 text-xs">—</TableCell>
          )}

          {/* 4. Detail / Item */}
          <TableCell className="text-right border-l font-medium min-w-[180px] bg-white p-2">
             <div className="flex items-center gap-2">
                {parents.length > 2 ? (
                  <EditableCell value={sub.name} type="text" onSave={(v) => updateSubItem(sub.id, { name: String(v) })} canEdit={canEdit()} className="text-sm" />
                ) : (
                  <span className="text-slate-300 text-xs">—</span>
                )}
                {parents.length > 3 && <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 px-1 rounded">+{parents.length - 3}</span>}
             </div>
          </TableCell>

          <TableCell className="text-center border-l w-16 bg-white p-1">
            <EditableCell value={sub.count} type="number" onSave={(v) => updateSubItem(sub.id, { count: Number(v) })} canEdit={canEdit()} className="text-xs" />
          </TableCell>
          <TableCell className="text-center border-l w-24 bg-white p-1">
            <EditableCell value={sub.unitCost} type="number" onSave={(v) => updateSubItem(sub.id, { unitCost: Number(v) })} canEdit={canEdit()} className="text-xs font-bold" />
          </TableCell>
          <TableCell className="text-center border-l font-black text-[#1b4332] bg-[#f0fdf4] w-28 p-1 text-sm">
            {annualTarget.toLocaleString("ar-SA")}
          </TableCell>
          <TableCell className="text-center border-l font-bold text-slate-600 bg-slate-50/50 w-28 p-1 text-sm">
            {monthlyAvg.toLocaleString("ar-SA")}
          </TableCell>

          <TableCell className="text-center w-32 bg-white p-1 print:hidden">
            <div className="flex items-center justify-center">
               {canEdit() && (
                 <div className="flex items-center gap-1 bg-slate-100/80 rounded-lg p-1 border border-slate-200/50">
                   <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800" onClick={() => openEditDialog(item)} title="إضافة/تعديل تفاصيل">
                     <Plus className="h-4 w-4" />
                   </Button>
                   <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-700 hover:bg-amber-100 hover:text-amber-800" onClick={() => openEditDialog(item)} title="تعديل الهيكل">
                     <Pencil className="h-3.5 w-3.5" />
                   </Button>
                   <Button variant="ghost" size="icon" className="h-7 w-7 text-red-700 hover:bg-red-100 hover:text-red-800" onClick={() => setDeleteId({id: sub.id, type: "subitem", name: sub.name})} title="حذف">
                     <Trash2 className="h-3.5 w-3.5" />
                   </Button>
                 </div>
               )}
            </div>
          </TableCell>
        </TableRow>
      );
    });
  };

  if (loading || isBootstrapping || balanceLoading) {
    return <div className="h-[400px] flex items-center justify-center"><Loader2 className="animate-spin text-[#1b4332] w-10 h-10" /></div>;
  }

  return (
    <main className="p-4 md:p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-[#1b4332]">{ASSOCIATION_BUDGET_NAME}</h1>
        <div className="flex gap-3">
          {hasPermission('create_budgets') && (
             <Button onClick={() => { resetForm(); setShowForm(true); }} className="bg-[#1b4332] hover:bg-[#081c15] text-white gap-2 font-bold px-6 h-12 rounded-xl shadow-lg border-none"><Plus className="w-5 h-5" /> إضافة موازنة جديدة</Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-top-4 duration-500">
        <Card className="p-6 bg-white border-2 border-emerald-100 rounded-3xl shadow-xl hover:shadow-2xl transition-all group overflow-hidden relative">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full opacity-50 group-hover:scale-125 transition-transform" />
          <div className="relative z-10 flex items-center gap-4">
             <div className="p-4 bg-emerald-600 rounded-2xl text-white shadow-lg"><Plus className="w-6 h-6" /></div>
             <div className="text-right">
               <p className="text-sm font-bold text-emerald-800/60 mb-1">إجمالي المخطط (المسجل)</p>
               <p className="text-3xl font-black text-emerald-950 tabular-nums">{totalBudgetAllocated.toLocaleString()} <span className="text-sm font-normal">ر.س</span></p>
             </div>
          </div>
        </Card>

        <Card className="p-6 bg-white border-2 border-slate-100 rounded-3xl shadow-xl hover:shadow-2xl transition-all group overflow-hidden relative">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-slate-50 rounded-full opacity-50 group-hover:scale-125 transition-transform" />
          <div className="relative z-10 flex items-center gap-4">
             <div className="p-4 bg-slate-700 rounded-2xl text-white shadow-lg"><Save className="w-6 h-6" /></div>
             <div className="text-right">
               <p className="text-sm font-bold text-slate-800/60 mb-1">الميزانية الكلية المتاحة</p>
               <p className="text-3xl font-black text-slate-950 tabular-nums">{totalAvailable.toLocaleString()} <span className="text-sm font-normal">ر.س</span></p>
             </div>
          </div>
        </Card>

        <Card className={`p-6 bg-white border-2 rounded-3xl shadow-xl hover:shadow-2xl transition-all group overflow-hidden relative ${remainingBalance < 0 ? 'border-red-100' : 'border-amber-100'}`}>
          <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-full opacity-50 group-hover:scale-125 transition-transform ${remainingBalance < 0 ? 'bg-red-50' : 'bg-amber-50'}`} />
          <div className="relative z-10 flex items-center gap-4">
             <div className={`p-4 rounded-2xl text-white shadow-lg ${remainingBalance < 0 ? 'bg-red-600' : 'bg-amber-600'}`}>
               <AlertTriangle className="w-6 h-6" />
             </div>
             <div className="text-right">
               <p className={`text-sm font-bold mb-1 ${remainingBalance < 0 ? 'text-red-800/60' : 'text-amber-800/60'}`}>الفائض المتبقي</p>
               <p className={`text-3xl font-black tabular-nums ${remainingBalance < 0 ? 'text-red-700' : 'text-amber-950'}`}>{remainingBalance.toLocaleString()} <span className="text-sm font-normal">ر.س</span></p>
             </div>
          </div>
        </Card>
      </div>

      <div className="bg-white rounded-2xl border-2 border-[#1b4332]/10 shadow-2xl overflow-hidden overflow-x-auto">
        <Table className="min-w-[1100px]">
          <TableHeader>
            <TableRow className="bg-[#1b4332] hover:bg-[#1b4332] border-none h-11">
              <TableHead className="text-center text-white font-black border-l border-white/10 text-sm py-1">التصنيف الرئيسي</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 text-sm py-1">بند هرمي ١</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 text-sm py-1">بند هرمي ٢</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 text-sm py-1">البيان / التفصيل</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-16 text-xs p-1">العدد</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-24 text-xs p-1">التكلفة</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-28 text-xs p-1">المستهدف</TableHead>
              <TableHead className="text-center text-white font-black border-l border-white/10 w-28 text-xs p-1">المتوسط</TableHead>
              <TableHead className="text-center text-white font-black w-32 text-xs p-1">العمليات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {associationBudget?.items.map((item) => renderRows(item))}
            {(!associationBudget || associationBudget.items.length === 0) && (
              <TableRow><TableCell colSpan={9} className="py-32 text-center text-muted-foreground italic font-medium">لا توجد بنود في الموازنة حالياً. ابدأ بإضافة تصنيف رئيسي أولاً.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Forms and Dialogs */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto rounded-xl p-4" dir="rtl">
          <DialogHeader><DialogTitle className="text-right font-black text-lg text-[#1b4332]">{editingItem ? "تعديل الهيكل" : "تصنيف جديد"}</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-1">
            <div className="space-y-1 text-right">
              <Label className="text-[#102a1e] font-bold text-xs">اسم التصنيف الرئيسي *</Label>
              <Input value={mainItem} onChange={e => setMainItem(e.target.value)} placeholder="مثال: الخدمات التشغيلية" className="text-right h-9 text-sm font-bold rounded-lg border focus:border-[#1b4332]" />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b pb-1">
                <Label className="text-slate-600 font-bold text-xs">البنود الفرعية</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => {
                  const newSub: FormSubItem = { name: "", count: 1, unitCost: 0, tempId: Math.random().toString(), children: [], expanded: true };
                  setFormSubItems([...formSubItems, newSub]);
                }} className="gap-1 text-[#1b4332] border-[#1b4332]/20 hover:bg-[#1b4332]/5 font-bold rounded-md px-2 h-7 text-[11px]">
                  <Plus className="w-3 h-3" /> إضافة بند
                </Button>
              </div>

              {formSubItems.length > 0 ? (
                <div className="p-6 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200">
                  <NestedSubItemForm 
                    items={formSubItems} 
                    level={0} 
                    onUpdate={(id, f, v) => {
                      const updateRecursive = (list: FormSubItem[]): FormSubItem[] => list.map(item => {
                        if (item.tempId === id) return { ...item, [f]: v };
                        return { ...item, children: updateRecursive(item.children) };
                      });
                      setFormSubItems(updateRecursive(formSubItems));
                    }} 
                    onRemove={async (id) => {
                      // التحقق مما إذا كان عنصراً موجوداً في قاعدة البيانات لحذفه فعلياً
                      const isExisting = id.length > 20 && id.includes('-');
                      if (isExisting) {
                        try {
                          await deleteSubItem(id);
                          toast.success("تم حذف البند بنجاح");
                          // لا حاجة لـ fetchBudgets هنا لأننا سنقوم بتحديث الحالة المحلية فوراً
                        } catch (e) {
                          toast.error("خطأ في الحذف من قاعدة البيانات");
                          return;
                        }
                      }
                      
                      const removeRecursive = (list: FormSubItem[]): FormSubItem[] => list.filter(item => {
                        if (item.tempId === id) return false;
                        item.children = removeRecursive(item.children);
                        return true;
                      });
                      setFormSubItems(removeRecursive(formSubItems));
                    }} 
                    onAddNested={(pid) => {
                      const addRecursive = (list: FormSubItem[]): FormSubItem[] => list.map(item => {
                        if (item.tempId === pid) return { ...item, expanded: true, children: [...item.children, { name: "", count: 1, unitCost: 0, tempId: Math.random().toString(), children: [], expanded: true }] };
                        return { ...item, children: addRecursive(item.children) };
                      });
                      setFormSubItems(addRecursive(formSubItems));
                    }}
                    onToggleExpand={(id) => {
                      const toggleRecursive = (list: FormSubItem[]): FormSubItem[] => list.map(item => {
                        if (item.tempId === id) return { ...item, expanded: !item.expanded };
                        return { ...item, children: toggleRecursive(item.children) };
                      });
                      setFormSubItems(toggleRecursive(formSubItems));
                    }}
                    calculateTotal={(item) => {
                      const sum = (node: FormSubItem): number => {
                        const self = (node.count || 0) * (node.unitCost || 0);
                        const kids = (node.children || []).reduce((acc, child) => acc + sum(child), 0);
                        return self + kids;
                      };
                      return sum(item);
                    }}
                  />
                </div>
              ) : (
                <div className="py-20 text-center text-muted-foreground bg-slate-50/30 rounded-2xl border-2 border-dashed border-slate-100 italic font-medium">
                  {editingItem ? "لا يوجد بنود فرعية مسجلة حالياً. أضف بنوداً جديدة للبدء." : "ابدأ ببناء الهيكل التنظيمي للموازنة من خلال إضافة بنود فرعية."}
                </div>
              )}
            </div>

            <Button onClick={async () => {
              if (!mainItem.trim() || !associationBudget || isSaving) return;
              setIsSaving(true);
              try {
                let itemId: string;
                if (editingItem) {
                  await updateBudgetItem(editingItem.id, mainItem);
                  itemId = editingItem.id;
                } else {
                  const newItem = await addBudgetItem(associationBudget.id, mainItem);
                  if (!newItem) return;
                  itemId = newItem.id;
                }

                // If we added new sub-items in the form that weren't in the original item
                // (Simplified: we only add new ones, or user can edit inline in table)
                // For a full "sync", we'd need more logic. 
                // But typically user wants to "finish" registration.
                
                const saveChildren = async (parentId: string, children: FormSubItem[], isLevel0: boolean) => {
                  for (const child of children) {
                    const isExisting = child.tempId.length > 20 && child.tempId.includes('-');
                    let currentId: string;
                    if (isExisting) {
                      await updateSubItem(child.tempId, { name: child.name, count: child.count, unitCost: child.unitCost });
                      currentId = child.tempId;
                    } else {
                      if (isLevel0) {
                        const created = await addSubItem(parentId, child.name, child.count, child.unitCost);
                        if (!created) continue;
                        currentId = created.id;
                      } else {
                        const created = await addNestedSubItem(parentId, child.name, child.count, child.unitCost);
                        if (!created) continue;
                        currentId = created.id;
                      }
                    }
                    if (child.children.length > 0) {
                      await saveChildren(currentId, child.children, false);
                    }
                  }
                };
                
                // If it's a new item or if user added new ones in editing form
                if (formSubItems.length > 0) {
                   await saveChildren(itemId, formSubItems, true);
                }

                await fetchBudgets();
                setShowForm(false);
                resetForm();
                toast.success("تم الحفظ بنجاح");
              } catch (e) {
                toast.error("خطأ أثناء الحفظ");
              } finally {
                setIsSaving(false);
              }
            }} disabled={isSaving} className="w-full h-10 text-base font-black bg-[#1b4332] hover:bg-[#081c15] text-white rounded-lg shadow-md mt-2">
               {isSaving ? "جاري الحفظ..." : "حفظ التغييرات"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Standard Sub-item Dialog */}
      <Dialog open={showNestedForm} onOpenChange={setShowNestedForm}>
         <DialogContent className="max-w-md rounded-3xl" dir="rtl">
            <DialogHeader><DialogTitle className="text-right font-black text-xl text-[#1b4332]">إضافة بند فرعي جديد</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4 text-right">
               <div className="space-y-2">
                  <Label className="text-[#1b4332] font-bold">اسم البيان / التفصيل *</Label>
                  <Input value={nestedSubItemName} onChange={e => setNestedSubItemName(e.target.value)} placeholder="مثال: صيانة دورية" className="text-right h-12 rounded-xl focus:border-[#1b4332]" autoFocus />
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-bold">العدد</Label>
                    <Input type="number" value={nestedSubItemCount} onChange={e => setNestedSubItemCount(Number(e.target.value))} className="text-center h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold">التكلفة (ر.س)</Label>
                    <Input type="number" value={nestedSubItemUnitCost} onChange={e => setNestedSubItemUnitCost(Number(e.target.value))} className="text-center h-12 rounded-xl" />
                  </div>
               </div>
               <div className="p-4 bg-emerald-50/50 rounded-2xl flex justify-between items-center border border-[#1b4332]/10">
                  <span className="text-[#1b4332] font-black text-xl">{(nestedSubItemCount * nestedSubItemUnitCost).toLocaleString()} ر.س</span>
                  <span className="text-sm text-emerald-800 font-bold">:الإجمالي المحتسب</span>
               </div>
               <Button onClick={handleAddNested} disabled={isSaving} className="w-full h-14 bg-[#1b4332] hover:bg-[#081c15] text-xl font-black text-white rounded-2xl">
                  {isSaving ? "جاري الإضافة..." : "تأكيد الإضافة"}
               </Button>
            </div>
         </DialogContent>
      </Dialog>

      {/* Edit Sub-item Dialog */}
      <Dialog open={showEditSubForm} onOpenChange={setShowEditSubForm}>
         <DialogContent className="max-w-md rounded-3xl" dir="rtl">
            <DialogHeader><DialogTitle className="text-right font-black text-xl text-[#1b4332]">تعديل البند الفرعي</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-4 text-right">
               <div className="space-y-2">
                  <Label className="text-[#1b4332] font-bold">اسم البيان / التفصيل *</Label>
                  <Input value={editSubName} onChange={e => setEditSubName(e.target.value)} className="text-right h-12 rounded-xl focus:border-[#1b4332]" />
               </div>
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-bold">العدد</Label>
                    <Input type="number" value={editSubCount} onChange={e => setEditSubCount(Number(e.target.value))} className="text-center h-12 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold">التكلفة (ر.س)</Label>
                    <Input type="number" value={editSubUnitCost} onChange={e => setEditSubUnitCost(Number(e.target.value))} className="text-center h-12 rounded-xl" />
                  </div>
               </div>
               <div className="p-4 bg-amber-50/50 rounded-2xl flex justify-between items-center border border-amber-200/50">
                  <span className="text-amber-900 font-black text-xl">{(editSubCount * editSubUnitCost).toLocaleString()} ر.س</span>
                  <span className="text-sm text-amber-800 font-bold">:الإجمالي الجديد</span>
               </div>
               <Button onClick={handleUpdateSub} disabled={isSaving} className="w-full h-14 bg-[#1b4332] hover:bg-[#081c15] text-xl font-black text-white rounded-2xl">
                  {isSaving ? "جاري الحفظ..." : "حفظ التغييرات"}
               </Button>
            </div>
         </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent dir="rtl" className="text-right rounded-3xl border-destructive/20 scale-105 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-700 flex items-center gap-3 justify-end text-2xl font-black">
               تأكيد إجراء الحذف <AlertTriangle className="w-8 h-8" />
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg font-medium py-2">
              هل أنت متأكد تماماً من حذف "{deleteId?.name}"؟ سيؤدي هذا الإجراء إلى حذف كافة البيانات المالية والبنود المرتبطة بهذا المسار بشكل نهائي.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3 mt-4">
            <AlertDialogCancel className="rounded-xl border-none bg-slate-100 hover:bg-slate-200 font-bold">تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-12 font-black shadow-lg shadow-red-600/20">تأكيد الحذف النهائي</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};

export default BudgetPage;
