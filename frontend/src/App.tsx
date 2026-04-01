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
import L1Layout from "./layouts/L1Layout";
import L2Layout from "./layouts/L2Layout";
import AdminDashboardPage from "./pages/admin/DashboardPage";
import AdminUsersPage from "./pages/admin/UsersPage";
import AdminBuyIntentsPage from "./pages/admin/BuyIntentsPage";
import AdminSellIntentsPage from "./pages/admin/SellIntentsPage";
import AdminPairingBoardPage from "./pages/admin/PairingBoardPage";
import AdminHierarchyPage from "./pages/admin/HierarchyPage";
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
import L1DashboardPage from "./pages/l1/DashboardPage";
import L1DownstreamPage from "./pages/l1/DownstreamPage";
import L1InvitesPage from "./pages/l1/InvitesPage";
import L1OrdersPage from "./pages/l1/OrdersPage";
import L1TradeCreditsPage from "./pages/l1/TradeCreditsPage";
import L2DashboardPage from "./pages/l2/DashboardPage";
import L2MembersPage from "./pages/l2/MembersPage";
import L2BuyIntentsPage from "./pages/l2/BuyIntentsPage";
import L2SellIntentsPage from "./pages/l2/SellIntentsPage";
import L2OrdersPage from "./pages/l2/OrdersPage";
import L2OrderDetailPage from "./pages/l2/OrderDetailPage";
import L2InvitesPage from "./pages/l2/InvitesPage";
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
        <Route path="hierarchy" element={<AdminHierarchyPage />} />
        <Route path="intents/buy" element={<AdminBuyIntentsPage />} />
        <Route path="intents/sell" element={<AdminSellIntentsPage />} />
        <Route path="pairing-board" element={<AdminPairingBoardPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="messages" element={<AdminMessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route
        path="/l1"
        element={
          <ProtectedRoute requiredRole="L1_REFERRER">
            <L1Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<L1DashboardPage />} />
        <Route path="downstream" element={<L1DownstreamPage />} />
        <Route path="orders" element={<L1OrdersPage />} />
        <Route path="invites" element={<L1InvitesPage />} />
        <Route path="trade-credits" element={<L1TradeCreditsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route
        path="/l2"
        element={
          <ProtectedRoute requiredRole="L2_GROUP">
            <L2Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<L2DashboardPage />} />
        <Route path="members" element={<L2MembersPage />} />
        <Route path="intents/buy" element={<L2BuyIntentsPage />} />
        <Route path="intents/sell" element={<L2SellIntentsPage />} />
        <Route path="orders" element={<L2OrdersPage />} />
        <Route path="orders/:id" element={<L2OrderDetailPage />} />
        <Route path="invites" element={<L2InvitesPage />} />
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
