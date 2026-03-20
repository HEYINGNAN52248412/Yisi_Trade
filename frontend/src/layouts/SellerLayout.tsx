import { Layout, Menu, Button } from "antd";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import LanguageSwitcher from "../components/LanguageSwitcher";
import EmailVerificationBanner from "../components/EmailVerificationBanner";
import {
  DashboardOutlined,
  FileAddOutlined,
  FileTextOutlined,
  MessageOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const { Sider, Content, Header } = Layout;

export default function SellerLayout() {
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
            { key: "/seller", icon: <DashboardOutlined />, label: t("sidebar.dashboard"), onClick: () => navigate("/seller") },
            { key: "/seller/intents", icon: <FileAddOutlined />, label: t("sidebar.myIntents"), onClick: () => navigate("/seller/intents") },
            { key: "/seller/orders", icon: <FileTextOutlined />, label: t("sidebar.myOrders"), onClick: () => navigate("/seller/orders") },
            { key: "/seller/messages", icon: <MessageOutlined />, label: t("sidebar.messages"), onClick: () => navigate("/seller/messages") },
          ]}
        />
        <div style={{ position: "absolute", bottom: 16, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,0.65)", fontSize: 12, padding: "0 8px", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
          {user?.companyName || user?.name}
        </div>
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
          <EmailVerificationBanner />
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
