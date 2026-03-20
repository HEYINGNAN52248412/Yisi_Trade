import { Layout, Menu, Button } from "antd";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import LanguageSwitcher from "../components/LanguageSwitcher";
import {
  DashboardOutlined,
  TeamOutlined,
  ShoppingCartOutlined,
  ShopOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  MessageOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const { Sider, Content, Header } = Layout;

export default function AdminLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const selectedKey = "/" + location.pathname.split("/").slice(1, 3).join("/");

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider breakpoint="lg" collapsedWidth={0}>
        <div style={{ padding: "16px", color: "#fff", fontWeight: "bold", fontSize: 16, textAlign: "center" }}>
          {t("appName")}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={[
            { key: "/admin", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/admin") },
            { key: "/admin/users", icon: <TeamOutlined />, label: t("sidebar.users"), onClick: () => navigate("/admin/users") },
            { key: "/admin/intents/buy", icon: <ShoppingCartOutlined />, label: t("sidebar.buyIntents"), onClick: () => navigate("/admin/intents/buy") },
            { key: "/admin/intents/sell", icon: <ShopOutlined />, label: t("sidebar.sellIntents"), onClick: () => navigate("/admin/intents/sell") },
            { key: "/admin/pairing-board", icon: <AppstoreOutlined />, label: t("sidebar.pairingBoard"), onClick: () => navigate("/admin/pairing-board") },
            { key: "/admin/orders", icon: <FileTextOutlined />, label: t("sidebar.orders"), onClick: () => navigate("/admin/orders") },
            { key: "/admin/messages", icon: <MessageOutlined />, label: t("sidebar.messages"), onClick: () => navigate("/admin/messages") },
          ]}
        />
      </Sider>
      <Layout>
        <Header style={{ background: "#fff", padding: "0 24px", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 16 }}>
          <LanguageSwitcher />
          <span>{user?.name}</span>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            {t("common.logout")}
          </Button>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: "#fff", borderRadius: 8 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
