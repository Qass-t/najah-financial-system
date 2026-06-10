import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Shield, ArrowRight, Loader2 } from "lucide-react";
import { useRolePermissions, type AppRole } from "@/hooks/useRolePermissions";

interface Permission {
  id: string;
  name: string;
  description: string;
}

const allPermissions: Permission[] = [
  { id: "view_dashboard", name: "عرض لوحة التحكم", description: "الوصول إلى لوحة التحكم الرئيسية" },
  { id: "view_budgets", name: "عرض الموازنات", description: "عرض جميع الموازنات" },
  { id: "create_budgets", name: "إنشاء الموازنات", description: "إنشاء موازنات جديدة" },
  { id: "edit_budgets", name: "تعديل الموازنات", description: "تعديل الموازنات الحالية" },
  { id: "delete_budgets", name: "حذف الموازنات", description: "حذف الموازنات" },
  { id: "view_revenues", name: "عرض الإيرادات", description: "عرض جميع الإيرادات" },
  { id: "create_revenues", name: "إضافة الإيرادات", description: "إضافة إيرادات جديدة" },
  { id: "view_expenses", name: "عرض المصروفات", description: "عرض جميع المصروفات" },
  { id: "create_expenses", name: "إضافة المصروفات", description: "إضافة مصروفات جديدة" },
  { id: "view_reports", name: "عرض التقارير", description: "عرض التقارير المالية" },
  { id: "export_reports", name: "تصدير التقارير", description: "تصدير التقارير بصيغ مختلفة" },
  { id: "manage_users", name: "إدارة المستخدمين", description: "إدارة حسابات المستخدمين" },
  { id: "manage_roles", name: "إدارة الأدوار", description: "إدارة الأدوار والصلاحيات" },
  { id: "manage_settings", name: "إدارة الإعدادات", description: "تعديل إعدادات النظام" },
];

const roleBadgeColors: Record<AppRole, string> = {
  admin: "bg-red-100 text-red-800 hover:bg-red-100",
  manager: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  user: "bg-green-100 text-green-800 hover:bg-green-100",
  viewer: "bg-gray-100 text-gray-800 hover:bg-gray-100",
};

const RolesPermissions = () => {
  const navigate = useNavigate();
  const { loading, rolePermissions, isAdmin, togglePermission } = useRolePermissions();

  if (loading) {
    return (
        <main className="flex-1 flex items-center justify-center">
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
            <ArrowRight className="w-4 h-4" />
            <span className="cursor-pointer hover:underline" onClick={() => navigate("/settings")}>
              مركز الإعدادات
            </span>
            <ArrowRight className="w-4 h-4" />
            <span>الأدوار والصلاحيات</span>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                الأدوار والصلاحيات
              </CardTitle>
              {!isAdmin && (
                <p className="text-sm text-muted-foreground">
                  لديك صلاحية العرض فقط. تحتاج إلى صلاحيات مدير النظام للتعديل.
                </p>
              )}
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right min-w-[200px]">الصلاحية</TableHead>
                      {rolePermissions.map((role) => (
                        <TableHead key={role.role} className="text-center min-w-[120px]">
                          <Badge className={roleBadgeColors[role.role]}>
                            {role.roleLabel}
                          </Badge>
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allPermissions.map((permission) => (
                      <TableRow key={permission.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{permission.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {permission.description}
                            </p>
                          </div>
                        </TableCell>
                        {rolePermissions.map((role) => (
                          <TableCell key={role.role} className="text-center">
                            <Checkbox
                              checked={role.permissions.includes(permission.id)}
                              onCheckedChange={() => togglePermission(role.role, permission.id)}
                              disabled={role.role === "admin" || !isAdmin}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </main>
  );
};

export default RolesPermissions;
