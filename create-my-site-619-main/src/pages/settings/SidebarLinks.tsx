import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Menu, ArrowLeft, Plus, Loader2, AlertTriangle, Save } from "lucide-react";
import { useSidebarLinks, SidebarLink } from "@/hooks/useSidebarLinks";
import SortableRow from "@/components/settings/SortableRow";
import { toast } from "sonner";

const availableIcons = [
  { value: "Home", label: "الرئيسية" },
  { value: "FileText", label: "ملف" },
  { value: "DollarSign", label: "المالية" },
  { value: "PieChart", label: "الرسوم البيانية" },
  { value: "Settings", label: "الإعدادات" },
  { value: "Users", label: "المستخدمين" },
  { value: "Calendar", label: "التقويم" },
  { value: "Bell", label: "الإشعارات" },
  { value: "Folder", label: "مجلد" },
  { value: "BarChart", label: "التقارير" },
  { value: "Wallet", label: "المحفظة" },
  { value: "MinusCircle", label: "مصروفات" },
  { value: "TrendingUp", label: "تحليل" },
  { value: "BarChart3", label: "مراقبة" },
  { value: "UserCircle", label: "الملف الشخصي" },
  { value: "LayoutDashboard", label: "لوحة التحكم" },
  { value: "TrendingDown", label: "مصروفات منخفضة" },
];

const SidebarLinks = () => {
  const navigate = useNavigate();
  const { links, loading, addLink, updateLink, deleteLink, toggleActive, updateSortOrder, setLinks } = useSidebarLinks();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<SidebarLink | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<{ id: string; name: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasOrderChanged, setHasOrderChanged] = useState(false);
  
  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [formIcon, setFormIcon] = useState("Home");

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const resetForm = () => {
    setFormTitle("");
    setFormUrl("");
    setFormIcon("Home");
    setEditingLink(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = links.findIndex((link) => link.id === active.id);
      const newIndex = links.findIndex((link) => link.id === over.id);
      
      const newLinks = arrayMove(links, oldIndex, newIndex);
      setLinks(newLinks);
      setHasOrderChanged(true);
    }
  };

  const handleAddLink = async () => {
    if (!formTitle || !formUrl) {
      return;
    }

    setIsSubmitting(true);
    const maxSortOrder = links.length > 0 
      ? Math.max(...links.map(l => l.sort_order || 0)) 
      : 0;

    await addLink({
      title: formTitle,
      url: formUrl,
      icon: formIcon,
      sort_order: maxSortOrder + 1,
      is_active: true,
      parent_id: null,
    });

    setIsAddDialogOpen(false);
    resetForm();
    setIsSubmitting(false);
  };

  const handleEditLink = async () => {
    if (!editingLink || !formTitle || !formUrl) {
      return;
    }

    setIsSubmitting(true);
    await updateLink(editingLink.id, {
      title: formTitle,
      url: formUrl,
      icon: formIcon,
    });

    setIsEditDialogOpen(false);
    resetForm();
    setIsSubmitting(false);
  };

  const handleDeleteLink = async () => {
    if (!deleteId) return;
    
    setIsSubmitting(true);
    await deleteLink(deleteId.id);
    setDeleteId(null);
    setIsSubmitting(false);
  };

  const handleToggleActive = async (id: string, currentState: boolean | null) => {
    await toggleActive(id, !currentState);
  };

  const openEditDialog = (link: SidebarLink) => {
    setEditingLink(link);
    setFormTitle(link.title);
    setFormUrl(link.url);
    setFormIcon(link.icon || "Home");
    setIsEditDialogOpen(true);
  };

  const handleSaveOrder = async () => {
    setIsSubmitting(true);
    const orderedIds = links.map(l => l.id);
    await updateSortOrder(orderedIds);
    setHasOrderChanged(false);
    toast.success("تم حفظ الترتيب بنجاح");
    setIsSubmitting(false);
  };

  if (loading) {
    return (
        <main className="flex-1 p-4 md:p-6 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
    );
  }

  return (
      <main className="flex-1 p-4 md:p-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-primary mb-6">
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/")}>
              الرئيسية
            </span>
            <ArrowLeft className="w-4 h-4" />
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/settings")}>
              مركز الإعدادات
            </span>
            <ArrowLeft className="w-4 h-4" />
            <span>روابط الشريط الجانبي</span>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <CardTitle className="flex items-center gap-2 text-xl">
                <Menu className="w-5 h-5" />
                روابط الشريط الجانبي
              </CardTitle>
              <div className="flex gap-2">
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={resetForm} className="bg-primary hover:bg-primary/90">
                      <Plus className="w-4 h-4 ml-2" />
                      إضافة رابط
                    </Button>
                  </DialogTrigger>
                  <DialogContent dir="rtl">
                    <DialogHeader>
                      <DialogTitle>إضافة رابط جديد</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label>عنوان الرابط</Label>
                        <Input
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          placeholder="مثال: التقارير"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>الرابط (URL)</Label>
                        <Input
                          value={formUrl}
                          onChange={(e) => setFormUrl(e.target.value)}
                          placeholder="/reports"
                          dir="ltr"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>الأيقونة</Label>
                        <Select value={formIcon} onValueChange={setFormIcon}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableIcons.map((icon) => (
                              <SelectItem key={icon.value} value={icon.value}>
                                {icon.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button 
                        onClick={handleAddLink} 
                        className="w-full"
                        disabled={isSubmitting || !formTitle || !formUrl}
                      >
                        {isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin ml-2" />
                        ) : null}
                        إضافة
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button 
                  variant={hasOrderChanged ? "default" : "outline"} 
                  onClick={handleSaveOrder}
                  disabled={isSubmitting || !hasOrderChanged}
                  className={hasOrderChanged ? "bg-green-600 hover:bg-green-700" : ""}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  ) : (
                    <Save className="w-4 h-4 ml-2" />
                  )}
                  حفظ الترتيب
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {links.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Menu className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>لا توجد روابط مضافة حتى الآن</p>
                  <p className="text-sm mt-2">اضغط على "إضافة رابط" لإضافة رابط جديد</p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="w-12"></TableHead>
                        <TableHead className="text-right font-semibold">العنوان</TableHead>
                        <TableHead className="text-right font-semibold">الرابط</TableHead>
                        <TableHead className="text-right font-semibold">الأيقونة</TableHead>
                        <TableHead className="text-center font-semibold">الحالة</TableHead>
                        <TableHead className="text-center font-semibold">الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <SortableContext
                        items={links.map(l => l.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {links.map((link) => (
                          <SortableRow
                            key={link.id}
                            link={link}
                            availableIcons={availableIcons}
                            onToggleActive={handleToggleActive}
                            onEdit={openEditDialog}
                            onDelete={(id, name) => setDeleteId({ id, name })}
                            onUpdateTitle={async (id, newTitle) => {
                              return await updateLink(id, { title: newTitle });
                            }}
                          />
                        ))}
                      </SortableContext>
                    </TableBody>
                  </Table>
                </DndContext>
              )}
            </CardContent>
          </Card>

          {/* Edit Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent dir="rtl">
              <DialogHeader>
                <DialogTitle>تعديل الرابط</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>عنوان الرابط</Label>
                  <Input
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>الرابط (URL)</Label>
                  <Input
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    dir="ltr"
                  />
                </div>
                <div className="space-y-2">
                  <Label>الأيقونة</Label>
                  <Select value={formIcon} onValueChange={setFormIcon}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableIcons.map((icon) => (
                        <SelectItem key={icon.value} value={icon.value}>
                          {icon.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={handleEditLink} 
                  className="w-full"
                  disabled={isSubmitting || !formTitle || !formUrl}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  ) : null}
                  حفظ التغييرات
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Delete Confirmation Dialog */}
          <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
            <AlertDialogContent dir="rtl">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  تأكيد الحذف
                </AlertDialogTitle>
                <AlertDialogDescription>
                  هل أنت متأكد من حذف الرابط "{deleteId?.name}"؟
                  <br />
                  <span className="text-destructive">هذا الإجراء لا يمكن التراجع عنه.</span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="flex gap-2">
                <AlertDialogCancel>إلغاء</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteLink}
                  className="bg-destructive hover:bg-destructive/90"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  ) : null}
                  حذف
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </main>
  );
};

export default SidebarLinks;
