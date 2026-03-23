import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Spin } from "antd";
import { useAuthStore } from "./stores/authStore";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AdminLayout from "./layouts/AdminLayout";
import BuyerLayout from "./layouts/BuyerLayout";
import SellerLayout from "./layouts/SellerLayout";
import AdminDashboardPage from "./pages/admin/DashboardPage";
import AdminUsersPage from "./pages/admin/UsersPage";
import AdminBuyIntentsPage from "./pages/admin/BuyIntentsPage";
import AdminSellIntentsPage from "./pages/admin/SellIntentsPage";
import AdminPairingBoardPage from "./pages/admin/PairingBoardPage";
import AdminOrdersPage from "./pages/admin/OrdersPage";
import AdminOrderDetailPage from "./pages/admin/OrderDetailPage";
import AdminMessagesPage from "./pages/admin/MessagesPage";
import BuyerDashboardPage from "./pages/buyer/DashboardPage";
import BuyerIntentsPage from "./pages/buyer/IntentsPage";
import BuyerOrdersPage from "./pages/buyer/OrdersPage";
import BuyerOrderDetailPage from "./pages/buyer/OrderDetailPage";
import BuyerMessagesPage from "./pages/buyer/MessagesPage";
import SellerDashboardPage from "./pages/seller/DashboardPage";
import SellerIntentsPage from "./pages/seller/IntentsPage";
import SellerOrdersPage from "./pages/seller/OrdersPage";
import SellerOrderDetailPage from "./pages/seller/OrderDetailPage";
import SellerMessagesPage from "./pages/seller/MessagesPage";
import SettingsPage from "./pages/shared/SettingsPage";

export default function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const loading = useAuthStore((s) => s.loading);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="intents/buy" element={<AdminBuyIntentsPage />} />
        <Route path="intents/sell" element={<AdminSellIntentsPage />} />
        <Route path="pairing-board" element={<AdminPairingBoardPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="messages" element={<AdminMessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route
        path="/buyer"
        element={
          <ProtectedRoute requiredRole="BUYER">
            <BuyerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<BuyerDashboardPage />} />
        <Route path="intents" element={<BuyerIntentsPage />} />
        <Route path="orders" element={<BuyerOrdersPage />} />
        <Route path="orders/:id" element={<BuyerOrderDetailPage />} />
        <Route path="messages" element={<BuyerMessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route
        path="/seller"
        element={
          <ProtectedRoute requiredRole="SELLER">
            <SellerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SellerDashboardPage />} />
        <Route path="intents" element={<SellerIntentsPage />} />
        <Route path="orders" element={<SellerOrdersPage />} />
        <Route path="orders/:id" element={<SellerOrderDetailPage />} />
        <Route path="messages" element={<SellerMessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/" element={<LandingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
