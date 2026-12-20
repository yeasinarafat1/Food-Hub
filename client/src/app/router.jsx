import { Navigate, Route, Routes } from 'react-router-dom'
import { GuestOnly, RequireAuth, RequireRole } from './RouteGuards.jsx'
import { AdminLayout } from '../components/layout/AdminLayout.jsx'
import { AuthLayout } from '../components/layout/AuthLayout.jsx'
import { CustomerLayout } from '../components/layout/CustomerLayout.jsx'
import { SignInPage } from '../pages/auth/SignInPage.jsx'
import { SignUpPage } from '../pages/auth/SignUpPage.jsx'
import { HomePage } from '../pages/customer/HomePage.jsx'
import { MenuPage } from '../pages/customer/MenuPage.jsx'
import { OrdersPage as CustomerOrdersPage } from '../pages/customer/OrdersPage.jsx'
import { PaymentResultPage } from '../pages/customer/PaymentResultPage.jsx'
import { ProfilePage } from '../pages/customer/ProfilePage.jsx'
import { ReservationsPage } from '../pages/customer/ReservationsPage.jsx'
import { CategoriesPage } from '../pages/admin/CategoriesPage.jsx'
import { CustomersPage } from '../pages/admin/CustomersPage.jsx'
import { DashboardPage } from '../pages/admin/DashboardPage.jsx'
import { FoodMenuPage } from '../pages/admin/FoodMenuPage.jsx'
import { OrdersPage } from '../pages/admin/OrdersPage.jsx'
import { PaymentRecordsPage } from '../pages/admin/PaymentRecordsPage.jsx'
import { PaymentsPage } from '../pages/admin/PaymentsPage.jsx'
import { ReportsPage } from '../pages/admin/ReportsPage.jsx'
import { SettingsPage } from '../pages/admin/SettingsPage.jsx'
import { StaffPage } from '../pages/admin/StaffPage.jsx'
import { StocksPage } from '../pages/admin/StocksPage.jsx'
import { TablesPage } from '../pages/admin/TablesPage.jsx'
import { UsersPage } from '../pages/admin/UsersPage.jsx'
import { NotFoundPage } from '../pages/NotFoundPage.jsx'
import { STAFF_ROLES } from '../lib/roles.js'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<HomePage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route
          path="my-orders"
          element={
            <RequireAuth>
              <CustomerOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route path="payment/result" element={<PaymentResultPage />} />
        <Route path="reservations" element={<ReservationsPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route
          path="signin"
          element={
            <GuestOnly>
              <SignInPage />
            </GuestOnly>
          }
        />
        <Route
          path="signup"
          element={
            <GuestOnly>
              <SignUpPage />
            </GuestOnly>
          }
        />
      </Route>

      <Route
        path="/admin"
        element={
          <RequireRole roles={STAFF_ROLES}>
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="menu" element={<FoodMenuPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route
          path="stocks"
          element={
            <RequireRole roles={['manager', 'admin']}>
              <StocksPage />
            </RequireRole>
          }
        />
        <Route path="tables" element={<TablesPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route
          path="payments"
          element={
            <RequireRole roles={['manager', 'admin']}>
              <PaymentsPage />
            </RequireRole>
          }
        />
        <Route
          path="payment-records"
          element={
            <RequireRole roles={['manager', 'admin']}>
              <PaymentRecordsPage />
            </RequireRole>
          }
        />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="users"
          element={
            <RequireRole roles={['admin']}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
