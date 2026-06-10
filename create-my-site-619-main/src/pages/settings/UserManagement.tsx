import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, Users, Search, Edit, Trash2, ArrowRight, UserCheck, UserX, Eye, Save, Camera, LogIn } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saveAdminReturnLink } from "@/lib/impersonation";

interface UserWithProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  job_title: string | null;
  department: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Auth data
  auth_created_at: string | null;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
}

interface AuthUserData {
  id: string;
  email: string;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
}

interface EditUserForm {
  full_name: string;
  job_title: string;
  department: string;
  phone: string;
  role: string;
  is_active: boolean;
}

const roleLabels: Record<string, string> = {
  admin: "مدير النظام",
  manager: "مدير",
  user: "مستخدم",
  viewer: "مشاهد",
};

const roleBadgeColors: Record<string, string> = {
  admin: "bg-red-100 text-red-800",
  manager: "bg-blue-100 text-blue-800",
  user: "bg-green-100 text-green-800",
  viewer: "bg-gray-100 text-gray-800",
};

const UserManagement = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<UserWithProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithProfile | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [editForm, setEditForm] = useState<EditUserForm>({
    full_name: "",
    job_title: "",
    department: "",
    phone: "",
    role: "user",
    is_active: false,
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchUsers();
    }
  }, [user]);

  const fetchUsers = async () => {
    try {
      // Fetch profiles
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch roles
      const { data: roles } = await supabase
        .from("user_roles")
        .select("*");

      // Fetch auth data from edge function
      let authUsersMap: Record<string, AuthUserData> = {};
      try {
        const { data: authData, error: authError } = await supabase.functions.invoke(
          "get-users-auth-data"
        );
        
        if (!authError && authData?.users) {
          authUsersMap = authData.users.reduce((acc: Record<string, AuthUserData>, u: AuthUserData) => {
            acc[u.id] = u;
            return acc;
          }, {});
        }
      } catch (e) {
        console.warn("Could not fetch auth data:", e);
      }

      const usersWithRoles: UserWithProfile[] = (profiles || []).map((profile: any) => {
        const userRole = roles?.find((r: any) => r.user_id === profile.user_id);
        const authUser = authUsersMap[profile.user_id];
        return {
          id: profile.id,
          user_id: profile.user_id,
          email: authUser?.email || "-",
          full_name: profile.full_name,
          job_title: profile.job_title,
          department: profile.department,
          phone: profile.phone,
          avatar_url: profile.avatar_url,
          role: userRole?.role || "user",
          is_active: profile.is_active ?? false,
          created_at: profile.created_at,
          updated_at: profile.updated_at,
          auth_created_at: authUser?.created_at || null,
          email_confirmed_at: authUser?.email_confirmed_at || null,
          last_sign_in_at: authUser?.last_sign_in_at || null,
        };
      });

      setUsers(usersWithRoles);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("حدث خطأ أثناء جلب بيانات المستخدمين");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (u: UserWithProfile) => {
    setSelectedUser(u);
    setEditAvatarUrl(u.avatar_url);
    setEditForm({
      full_name: u.full_name || "",
      job_title: u.job_title || "",
      department: u.department || "",
      phone: u.phone || "",
      role: u.role,
      is_active: u.is_active,
    });
    setIsEditDialogOpen(true);
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedUser) return;
    
    try {
      setUploadingAvatar(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        return;
      }

      const file = event.target.files[0];
      
      // Check file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast.error("حجم الصورة يجب أن يكون أقل من 2 ميجابايت");
        return;
      }

      const fileExt = file.name.split('.').pop();
      const filePath = `${selectedUser.user_id}/avatar.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // Add timestamp to force refresh
      const urlWithTimestamp = `${publicUrl}?t=${Date.now()}`;

      // Update profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlWithTimestamp })
        .eq('user_id', selectedUser.user_id);

      if (updateError) throw updateError;

      setEditAvatarUrl(urlWithTimestamp);
      toast.success("تم تحديث الصورة بنجاح");
      
      // Dispatch event to sync avatar across components
      window.dispatchEvent(new Event("profileUpdated"));
    } catch (error) {
      console.error("Error uploading avatar:", error);
      toast.error("حدث خطأ أثناء رفع الصورة");
    } finally {
      setUploadingAvatar(false);
      // Reset input
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
    }
  };

  const handleOpenView = (u: UserWithProfile) => {
    setSelectedUser(u);
    setIsViewDialogOpen(true);
  };

  const handleImpersonateUser = async (u: UserWithProfile) => {
    if (u.user_id === user?.id) {
      toast.error("لا يمكنك الدخول على حسابك الحالي");
      return;
    }

    if (!u.is_active) {
      toast.error("لا يمكن الدخول لحساب غير مفعل");
      return;
    }

    try {
      toast.message("جارٍ فتح الحساب...");
      
      // Get current admin's profile info
      const { data: adminProfile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user?.id)
        .maybeSingle();

      const { data, error } = await supabase.functions.invoke("impersonate-user", {
        body: {
          userId: u.user_id,
          redirectTo: `${window.location.origin}/auth/callback`,
          generateReturnLink: true,
        },
      });

      if (error) throw error;
      if (!data?.action_link) throw new Error("Missing action_link");

      // Save admin return link before switching
      if (data.admin_return_link) {
        saveAdminReturnLink(data.admin_return_link, {
          email: user?.email || "",
          name: adminProfile?.full_name || "المدير",
          timestamp: Date.now(),
        });
      }

      // This will switch the current session to the selected user.
      window.location.href = data.action_link;
    } catch (err: any) {
      console.error("Error impersonating user:", err);
      toast.error(err?.message || "حدث خطأ أثناء الدخول لحساب المستخدم");
    }
  };

  const handleSaveUser = async () => {
    if (!selectedUser) return;

    setSaving(true);
    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: editForm.full_name.trim() || null,
          job_title: editForm.job_title.trim() || null,
          department: editForm.department.trim() || null,
          phone: editForm.phone.trim() || null,
          is_active: editForm.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", selectedUser.user_id);

      if (profileError) throw profileError;

      // Update role
      const { error: roleError } = await supabase
        .from("user_roles")
        .upsert(
          {
            user_id: selectedUser.user_id,
            role: editForm.role as "admin" | "manager" | "user" | "viewer",
          },
          { onConflict: "user_id" }
        );

      if (roleError) throw roleError;

      toast.success("تم حفظ بيانات المستخدم بنجاح");
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      console.error("Error saving user:", error);
      toast.error(error?.message || "حدث خطأ أثناء حفظ البيانات");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (userId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ is_active: !currentStatus, updated_at: new Date().toISOString() })
        .eq("user_id", userId);

      if (error) throw error;

      toast.success(currentStatus ? "تم إلغاء تفعيل المستخدم" : "تم تفعيل المستخدم بنجاح");
      fetchUsers();
    } catch (error: any) {
      console.error("Error toggling user status:", error);
      toast.error(error?.message || "حدث خطأ أثناء تغيير حالة المستخدم");
    }
  };

  const handleDeleteUser = async (u: UserWithProfile) => {
    // Prevent deleting self
    if (u.user_id === user?.id) {
      toast.error("لا يمكنك حذف حسابك الخاص");
      return;
    }

    try {
      // Delete role first
      await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", u.user_id);

      // Delete profile
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("user_id", u.user_id);

      if (error) throw error;

      toast.success("تم حذف المستخدم بنجاح");
      fetchUsers();
    } catch (error: any) {
      console.error("Error deleting user:", error);
      toast.error(error?.message || "حدث خطأ أثناء حذف المستخدم");
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.job_title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
      <main className="flex-1 p-4 md:p-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-primary mb-6">
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/")}>
              الرئيسية
            </span>
            <ArrowRight className="w-4 h-4" />
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/settings")}>
              مركز الإعدادات
            </span>
            <ArrowRight className="w-4 h-4" />
            <span>إدارة المستخدمين</span>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                إدارة المستخدمين
                <Badge variant="secondary" className="mr-2">
                  {users.length} مستخدم
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search and Stats */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث عن مستخدم..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-10"
                  />
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <UserCheck className="w-4 h-4 text-green-500" />
                    {users.filter((u) => u.is_active).length} مفعل
                  </span>
                  <span className="flex items-center gap-1">
                    <UserX className="w-4 h-4 text-red-500" />
                    {users.filter((u) => !u.is_active).length} غير مفعل
                  </span>
                </div>
              </div>

              {/* Users Table */}
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المستخدم</TableHead>
                      <TableHead className="text-right">البريد الإلكتروني</TableHead>
                      <TableHead className="text-right">الدور</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">تاريخ التسجيل</TableHead>
                      <TableHead className="text-right">آخر دخول</TableHead>
                      <TableHead className="text-right">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          لا يوجد مستخدمين
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage src={u.avatar_url || undefined} alt={u.full_name || ""} />
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {getInitials(u.full_name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{u.full_name || "بدون اسم"}</p>
                                <p className="text-xs text-muted-foreground">{u.job_title || "-"}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm" dir="ltr">{u.email}</span>
                          </TableCell>
                          <TableCell>
                            <Badge className={roleBadgeColors[u.role] || "bg-gray-100"}>
                              {roleLabels[u.role] || u.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={u.is_active}
                                onCheckedChange={() => handleToggleActive(u.user_id, u.is_active)}
                                disabled={u.user_id === user?.id}
                              />
                              <span className={`text-sm ${u.is_active ? "text-green-600" : "text-red-600"}`}>
                                {u.is_active ? "مفعل" : "معطل"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {u.auth_created_at 
                              ? new Date(u.auth_created_at).toLocaleDateString("ar-SA")
                              : "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {u.last_sign_in_at 
                              ? new Date(u.last_sign_in_at).toLocaleDateString("ar-SA", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "لم يسجل دخول"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {/* View as User Button */}
                              {u.user_id !== user?.id && u.is_active && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleImpersonateUser(u)}
                                  title="الدخول كمستخدم"
                                  className="text-primary hover:text-primary hover:bg-primary/10"
                                >
                                  <LogIn className="w-4 h-4" />
                                </Button>
                              )}

                              {/* View Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenView(u)}
                                title="عرض التفاصيل"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>

                              {/* Edit Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEdit(u)}
                                title="تعديل"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>

                              {/* Delete Button */}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive hover:text-destructive"
                                    disabled={u.user_id === user?.id}
                                    title="حذف"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent dir="rtl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>هل أنت متأكد من حذف هذا المستخدم؟</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      سيتم حذف المستخدم "{u.full_name || "بدون اسم"}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter className="gap-2">
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteUser(u)}
                                      className="bg-destructive hover:bg-destructive/90"
                                    >
                                      حذف
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* View User Dialog */}
          <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
            <DialogContent dir="rtl" className="max-w-md">
              <DialogHeader>
                <DialogTitle>تفاصيل المستخدم</DialogTitle>
              </DialogHeader>
              {selectedUser && (
                <div className="space-y-4">
                  <div className="flex flex-col items-center py-4">
                    <Avatar className="h-20 w-20 mb-3">
                      <AvatarImage src={selectedUser.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xl">
                        {getInitials(selectedUser.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="font-semibold text-lg">{selectedUser.full_name || "بدون اسم"}</h3>
                    <Badge className={`mt-1 ${roleBadgeColors[selectedUser.role]}`}>
                      {roleLabels[selectedUser.role]}
                    </Badge>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">البريد الإلكتروني</span>
                      <span className="font-medium" dir="ltr">{selectedUser.email}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">المسمى الوظيفي</span>
                      <span className="font-medium">{selectedUser.job_title || "-"}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">القسم</span>
                      <span className="font-medium">{selectedUser.department || "-"}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">رقم الهاتف</span>
                      <span className="font-medium">{selectedUser.phone || "-"}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">الحالة</span>
                      <span className={`font-medium ${selectedUser.is_active ? "text-green-600" : "text-red-600"}`}>
                        {selectedUser.is_active ? "مفعل" : "غير مفعل"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">تاريخ التسجيل</span>
                      <span className="font-medium">
                        {selectedUser.auth_created_at 
                          ? new Date(selectedUser.auth_created_at).toLocaleDateString("ar-SA", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">تأكيد البريد</span>
                      <span className={`font-medium ${selectedUser.email_confirmed_at ? "text-green-600" : "text-amber-600"}`}>
                        {selectedUser.email_confirmed_at 
                          ? new Date(selectedUser.email_confirmed_at).toLocaleDateString("ar-SA")
                          : "غير مؤكد"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">آخر تسجيل دخول</span>
                      <span className="font-medium">
                        {selectedUser.last_sign_in_at 
                          ? new Date(selectedUser.last_sign_in_at).toLocaleDateString("ar-SA", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "لم يسجل دخول"}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">آخر تحديث للملف</span>
                      <span className="font-medium">
                        {new Date(selectedUser.updated_at).toLocaleDateString("ar-SA")}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      variant="default"
                      className="flex-1"
                      onClick={() => {
                        setIsViewDialogOpen(false);
                        handleOpenEdit(selectedUser);
                      }}
                    >
                      <Edit className="w-4 h-4 ml-2" />
                      تعديل
                    </Button>
                    <DialogClose asChild>
                      <Button variant="outline" className="flex-1">
                        إغلاق
                      </Button>
                    </DialogClose>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Edit User Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent dir="rtl" className="max-w-lg">
              <DialogHeader>
                <DialogTitle>تعديل بيانات المستخدم</DialogTitle>
              </DialogHeader>
              {selectedUser && (
                <Tabs defaultValue="info" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="info">المعلومات الأساسية</TabsTrigger>
                    <TabsTrigger value="access">الصلاحيات والوصول</TabsTrigger>
                  </TabsList>

                  <TabsContent value="info" className="space-y-4 mt-4">
                    <div className="flex items-center gap-4 mb-4">
                      {/* Avatar with upload capability */}
                      <div className="relative group">
                        <Avatar className="h-16 w-16">
                          <AvatarImage src={editAvatarUrl || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-lg">
                            {getInitials(editForm.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <button
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={uploadingAvatar}
                          className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                        >
                          {uploadingAvatar ? (
                            <Loader2 className="w-5 h-5 text-white animate-spin" />
                          ) : (
                            <Camera className="w-5 h-5 text-white" />
                          )}
                        </button>
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </div>
                      <div>
                        <p className="font-medium">{editForm.full_name || "بدون اسم"}</p>
                        <p className="text-sm text-muted-foreground">
                          عضو منذ {new Date(selectedUser.created_at).toLocaleDateString("ar-SA")}
                        </p>
                        <p className="text-xs text-primary mt-1">انقر على الصورة لتغييرها</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>الاسم الكامل</Label>
                      <Input
                        value={editForm.full_name}
                        onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                        placeholder="أدخل الاسم الكامل"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>المسمى الوظيفي</Label>
                      <Input
                        value={editForm.job_title}
                        onChange={(e) => setEditForm({ ...editForm, job_title: e.target.value })}
                        placeholder="مثال: مدير مالي"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>القسم</Label>
                      <Input
                        value={editForm.department}
                        onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                        placeholder="مثال: الإدارة المالية"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>رقم الهاتف</Label>
                      <Input
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        placeholder="أدخل رقم الهاتف"
                        type="tel"
                        dir="ltr"
                        className="text-left"
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="access" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>الدور</Label>
                      <Select
                        value={editForm.role}
                        onValueChange={(value) => setEditForm({ ...editForm, role: value })}
                        disabled={selectedUser.user_id === user?.id}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">مدير النظام</SelectItem>
                          <SelectItem value="manager">مدير</SelectItem>
                          <SelectItem value="user">مستخدم</SelectItem>
                          <SelectItem value="viewer">مشاهد</SelectItem>
                        </SelectContent>
                      </Select>
                      {selectedUser.user_id === user?.id && (
                        <p className="text-xs text-muted-foreground">
                          لا يمكنك تغيير دورك الخاص
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>حالة الحساب</Label>
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">
                            {editForm.is_active ? "الحساب مفعل" : "الحساب معطل"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {editForm.is_active
                              ? "المستخدم يمكنه الوصول للنظام"
                              : "المستخدم لا يمكنه الوصول للنظام"}
                          </p>
                        </div>
                        <Switch
                          checked={editForm.is_active}
                          onCheckedChange={(checked) =>
                            setEditForm({ ...editForm, is_active: checked })
                          }
                          disabled={selectedUser.user_id === user?.id}
                        />
                      </div>
                      {selectedUser.user_id === user?.id && (
                        <p className="text-xs text-muted-foreground">
                          لا يمكنك تعطيل حسابك الخاص
                        </p>
                      )}
                    </div>

                    <div className="p-3 bg-muted/50 rounded-lg text-sm">
                      <h4 className="font-medium mb-2">صلاحيات الدور: {roleLabels[editForm.role]}</h4>
                      <p className="text-muted-foreground">
                        {editForm.role === "admin" && "صلاحية كاملة على جميع الوظائف والإعدادات"}
                        {editForm.role === "manager" && "إدارة الميزانيات والإيرادات والمصروفات وعرض التقارير"}
                        {editForm.role === "user" && "عرض لوحة التحكم والميزانيات والتقارير"}
                        {editForm.role === "viewer" && "عرض لوحة التحكم والميزانيات فقط"}
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>
              )}
              <DialogFooter className="gap-2 mt-4">
                <DialogClose asChild>
                  <Button variant="outline">إلغاء</Button>
                </DialogClose>
                <Button onClick={handleSaveUser} disabled={saving}>
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  ) : (
                    <Save className="w-4 h-4 ml-2" />
                  )}
                  حفظ التغييرات
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </main>
  );
};

export default UserManagement;
