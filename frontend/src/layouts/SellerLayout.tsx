import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  DashboardOutlined,
  FileAddOutlined,
  FileTextOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import BaseLayout from "./BaseLayout";

export default function SellerLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <BaseLayout
      rolePrefix="seller"
      showEmailBanner
      menuItems={[
        { key: "/seller", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/seller") },
        { key: "/seller/intents", icon: <FileAddOutlined />, label: t("sidebar.myIntents"), onClick: () => navigate("/seller/intents") },
        { key: "/seller/orders", icon: <FileTextOutlined />, label: t("sidebar.myOrders"), onClick: () => navigate("/seller/orders") },
        { key: "/seller/messages", icon: <MessageOutlined />, label: t("sidebar.messages"), onClick: () => navigate("/seller/messages") },
      ]}
    />
  );
}
