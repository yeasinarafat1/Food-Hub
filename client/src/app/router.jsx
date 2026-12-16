import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../components/layout/AdminLayout.jsx'
import { AuthLayout } from '../components/layout/AuthLayout.jsx'
import { CustomerLayout } from '../components/layout/CustomerLayout.jsx'
import { SignInPage } from '../pages/auth/SignInPage.jsx'
import { SignUpPage } from '../pages/auth/SignUpPage.jsx'
import { HomePage } from '../pages/customer/HomePage.jsx'
import { MenuPage } from '../pages/customer/MenuPage.jsx'
import { OrdersPage as CustomerOrdersPage } from '../pages/customer/OrdersPage.jsx'
import { CategoriesPage } from '../pages/admin/CategoriesPage.jsx'
import { CustomersPage } from '../pages/admin/CustomersPage.jsx'
import { DashboardPage } from '../pages/admin/DashboardPage.jsx'
import { FoodMenuPage } from '../pages/admin/FoodMenuPage.jsx'
import { OrdersPage } from '../pages/admin/OrdersPage.jsx'
import { PaymentsPage } from '../pages/admin/PaymentsPage.jsx'
import { ReportsPage } from '../pages/admin/ReportsPage.jsx'
import { SettingsPage } from '../pages/admin/SettingsPage.jsx'
import { StaffPage } from '../pages/admin/StaffPage.jsx'
import { TablesPage } from '../pages/admin/TablesPage.jsx'
import { NotFoundPage } from '../pages/NotFoundPage.jsx'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<HomePage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="my-orders" element={<CustomerOrdersPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="signin" element={<SignInPage />} />
        <Route path="signup" element={<SignUpPage />} />
      </Route>

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="menu" element={<FoodMenuPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="tables" element={<TablesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
