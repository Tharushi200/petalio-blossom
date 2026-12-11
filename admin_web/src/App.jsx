import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Layouts
import AdminLayout from './layouts/AdminLayout';
import OfficerLayout from './layouts/OfficerLayout';

// Screens
import PublicLandingPage from './screens/public/PublicLandingPage';
import LoginPage from './screens/auth/LoginPage';
import ResetPasswordPage from './screens/auth/ResetPasswordPage';
import AdminDashboard from './screens/admin/AdminDashboard';
import UserManagement from './screens/admin/UserManagement';
import CustomerRegistry from './screens/admin/CustomerRegistry';
import AdminSuppliers from './screens/admin/AdminSuppliers';
import StaffManagement from './screens/admin/StaffManagement';
import AdminReports from './screens/admin/AdminReports';
import OfficerDashboard from './screens/officer/OfficerDashboard';
import FlowerCatalogue from './screens/officer/FlowerCatalogue';
import Suppliers from './screens/officer/Suppliers';
import Inventory from './screens/officer/Inventory';
import Orders from './screens/officer/Orders';
import Deliveries from './screens/officer/Deliveries';
import Invoices from './screens/officer/Invoices';
import DemandForecasting from './screens/officer/DemandForecasting';
import Reports from './screens/officer/Reports';
import SupplierCapacity from './screens/officer/SupplierCapacity';
import StockHistory from './screens/officer/StockHistory';
import PendingOrders from './screens/officer/PendingOrders';
import SupplierMatching from './screens/officer/SupplierMatching';
import SalesAnalytics from './screens/officer/SalesAnalytics';
import OperationalExpenses from './screens/officer/OperationalExpenses';
import SupplierPayments from './screens/officer/SupplierPayments';
import CustomerReviews from './screens/officer/CustomerReviews';
import OfficerNotifications from './screens/officer/OfficerNotifications';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Public Landing Page */}
          <Route path="/" element={<PublicLandingPage />} />

          {/* Admin Protected Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="customers" element={<CustomerRegistry />} />
            <Route path="suppliers" element={<AdminSuppliers />} />
            <Route path="staff" element={<StaffManagement />} />
            <Route path="reviews" element={<CustomerReviews />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>

          {/* Business Officer Protected Routes */}
          <Route path="/officer" element={<OfficerLayout />}>
            <Route index element={<Navigate to="/officer/dashboard" replace />} />
            <Route path="dashboard" element={<OfficerDashboard />} />
            <Route
              path="catalogue"
              element={<FlowerCatalogue />}
            />
            <Route
              path="suppliers"
              element={<Suppliers />}
            />
            <Route
              path="supplier-capacity"
              element={<SupplierCapacity />}
            />
            <Route
              path="inventory"
              element={<Inventory />}
            />
            <Route
              path="stock-history"
              element={<StockHistory />}
            />
            <Route
              path="orders"
              element={<Orders />}
            />
            <Route
              path="pending-orders"
              element={<PendingOrders />}
            />
            <Route
              path="supplier-matching"
              element={<SupplierMatching />}
            />
            <Route
              path="deliveries"
              element={<Deliveries />}
            />
            <Route
              path="invoices"
              element={<Invoices />}
            />
            <Route
              path="sales"
              element={<SalesAnalytics />}
            />
            <Route
              path="expenses"
              element={<OperationalExpenses />}
            />
            <Route
              path="supplier-payments"
              element={<SupplierPayments />}
            />
            <Route
              path="reviews"
              element={<CustomerReviews />}
            />
            <Route
              path="forecasting"
              element={<DemandForecasting />}
            />
            <Route
              path="reports"
              element={<Reports />}
            />
            <Route
              path="notifications"
              element={<OfficerNotifications />}
            />
          </Route>

          {/* Catch-all Wildcard Route */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
