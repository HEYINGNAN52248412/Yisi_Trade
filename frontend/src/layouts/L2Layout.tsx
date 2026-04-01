import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  DashboardOutlined,
  TeamOutlined,
  ShoppingCartOutlined,
  ShopOutlined,
  FileTextOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import BaseLayout from "./BaseLayout";

export default function L2Layout() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <BaseLayout
      rolePrefix="l2"
      menuItems={[
        { key: "/l2", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/l2") },
        { key: "/l2/members", icon: <TeamOutlined />, label: t("l2.members"), onClick: () => navigate("/l2/members") },
        { key: "/l2/intents/buy", icon: <ShoppingCartOutlined />, label: t("l2.buyIntents"), onClick: () => navigate("/l2/intents/buy") },
        { key: "/l2/intents/sell", icon: <ShopOutlined />, label: t("l2.sellIntents"), onClick: () => navigate("/l2/intents/sell") },
        { key: "/l2/orders", icon: <FileTextOutlined />, label: t("l2.orders"), onClick: () => navigate("/l2/orders") },
        { key: "/l2/invites", icon: <LinkOutlined />, label: t("l2.invites"), onClick: () => navigate("/l2/invites") },
      ]}
    />
  );
}
