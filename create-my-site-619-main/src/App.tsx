import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { BudgetProvider } from "@/context/BudgetContext";
import { BudgetsProvider } from "@/context/BudgetsContext";
import { AuthProvider } from "@/hooks/useAuth";
import { DateFilterProvider } from "@/context/DateFilterContext";
import { SidebarLinksProvider } from "@/context/SidebarLinksContext";
import { ViewAsUserProvider } from "@/context/ViewAsUserContext";
import ViewAsUserBanner from "@/components/admin/ViewAsUserBanner";
import ImpersonationReturnBanner from "@/components/admin/ImpersonationReturnBanner";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import Index from "./pages/Index";
import Budget from "./pages/Budget";
import Budgets from "./pages/Budgets";
import Revenues from "./pages/Revenues";
import Expenses from "./pages/Expenses";
import FinancialMonitoring from "./pages/FinancialMonitoring";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import UserManagement from "./pages/settings/UserManagement";
import RolesPermissions from "./pages/settings/RolesPermissions";
import SystemSettings from "./pages/settings/SystemSettings";
import SidebarLinks from "./pages/settings/SidebarLinks";
import CostAnalysis from "./pages/CostAnalysis";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <DateFilterProvider>
        <SidebarLinksProvider>
          <BudgetsProvider>
            <BudgetProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <ViewAsUserProvider>
                    <ImpersonationReturnBanner />
                    <ViewAsUserBanner />
                    <Routes>
                      <Route path="/auth" element={<Auth />} />
                      <Route path="/auth/callback" element={<AuthCallback />} />

                      <Route
                        element={
                          <ProtectedRoute>
                            <DashboardLayout />
                          </ProtectedRoute>
                        }
                      >
                        <Route
                          index
                          element={
                            <ProtectedRoute requiredPermission="view_dashboard">
                              <Index />
                            </ProtectedRoute>
                          }
                        />
                        <Route path="profile" element={<Profile />} />
                        <Route
                          path="settings"
                          element={
                            <ProtectedRoute requiredPermission="manage_settings">
                              <Settings />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="settings/users"
                          element={
                            <ProtectedRoute requiredPermission="manage_users">
                              <UserManagement />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="settings/roles"
                          element={
                            <ProtectedRoute requiredPermission="manage_roles">
                              <RolesPermissions />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="settings/system"
                          element={
                            <ProtectedRoute requiredPermission="manage_settings">
                              <SystemSettings />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="settings/sidebar"
                          element={
                            <ProtectedRoute requiredPermission="manage_settings">
                              <SidebarLinks />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="budget"
                          element={
                            <ProtectedRoute requiredPermission="view_budgets">
                              <Budget />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="budget/:id"
                          element={
                            <ProtectedRoute requiredPermission="view_budgets">
                              <Budget />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="budgets"
                          element={
                            <ProtectedRoute requiredPermission="view_budgets">
                              <Budget />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="revenues"
                          element={
                            <ProtectedRoute requiredPermission="view_revenues">
                              <Revenues />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="expenses"
                          element={
                            <ProtectedRoute requiredPermission="view_expenses">
                              <Expenses />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="monitoring"
                          element={
                            <ProtectedRoute requiredPermission="view_reports">
                              <FinancialMonitoring />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="cost-analysis"
                          element={
                            <ProtectedRoute requiredPermission="view_reports">
                              <CostAnalysis />
                            </ProtectedRoute>
                          }
                        />
                      </Route>

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </ViewAsUserProvider>
                </BrowserRouter>
              </TooltipProvider>
            </BudgetProvider>
          </BudgetsProvider>
        </SidebarLinksProvider>
      </DateFilterProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
