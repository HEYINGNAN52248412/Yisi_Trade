import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  DashboardOutlined,
  FileAddOutlined,
  FileTextOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import BaseLayout from "./BaseLayout";

export default function BuyerLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <BaseLayout
      rolePrefix="buyer"
      showEmailBanner
      menuItems={[
        { key: "/buyer", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/buyer") },
        { key: "/buyer/intents", icon: <FileAddOutlined />, label: t("sidebar.myIntents"), onClick: () => navigate("/buyer/intents") },
        { key: "/buyer/orders", icon: <FileTextOutlined />, label: t("sidebar.myOrders"), onClick: () => navigate("/buyer/orders") },
        { key: "/buyer/messages", icon: <MessageOutlined />, label: t("sidebar.messages"), onClick: () => navigate("/buyer/messages") },
      ]}
    />
  );
}
