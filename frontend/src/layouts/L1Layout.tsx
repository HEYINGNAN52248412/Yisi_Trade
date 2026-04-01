import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  DashboardOutlined,
  ApartmentOutlined,
  FileTextOutlined,
  LinkOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import BaseLayout from "./BaseLayout";

export default function L1Layout() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <BaseLayout
      rolePrefix="l1"
      menuItems={[
        { key: "/l1", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/l1") },
        { key: "/l1/downstream", icon: <ApartmentOutlined />, label: t("l1.downstream"), onClick: () => navigate("/l1/downstream") },
        { key: "/l1/orders", icon: <FileTextOutlined />, label: t("l1.orders"), onClick: () => navigate("/l1/orders") },
        { key: "/l1/invites", icon: <LinkOutlined />, label: t("l1.invites"), onClick: () => navigate("/l1/invites") },
        { key: "/l1/trade-credits", icon: <TrophyOutlined />, label: t("l1.tradeCredits"), onClick: () => navigate("/l1/trade-credits") },
      ]}
    />
  );
}
