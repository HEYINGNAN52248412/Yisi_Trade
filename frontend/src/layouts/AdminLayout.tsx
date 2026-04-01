import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  DashboardOutlined,
  TeamOutlined,
  ApartmentOutlined,
  ShoppingCartOutlined,
  ShopOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import BaseLayout from "./BaseLayout";

export default function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <BaseLayout
      rolePrefix="admin"
      menuItems={[
        { key: "/admin", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/admin") },
        { key: "/admin/users", icon: <TeamOutlined />, label: t("sidebar.users"), onClick: () => navigate("/admin/users") },
        { key: "/admin/hierarchy", icon: <ApartmentOutlined />, label: t("sidebar.hierarchy"), onClick: () => navigate("/admin/hierarchy") },
        { key: "/admin/intents/buy", icon: <ShoppingCartOutlined />, label: t("sidebar.buyIntents"), onClick: () => navigate("/admin/intents/buy") },
        { key: "/admin/intents/sell", icon: <ShopOutlined />, label: t("sidebar.sellIntents"), onClick: () => navigate("/admin/intents/sell") },
        { key: "/admin/pairing-board", icon: <AppstoreOutlined />, label: t("sidebar.pairingBoard"), onClick: () => navigate("/admin/pairing-board") },
        { key: "/admin/orders", icon: <FileTextOutlined />, label: t("sidebar.orders"), onClick: () => navigate("/admin/orders") },
        { key: "/admin/messages", icon: <MessageOutlined />, label: t("sidebar.messages"), onClick: () => navigate("/admin/messages") },
      ]}
    />
  );
}
