import { useState } from "react";
import { Layout, Menu, Button, Avatar } from "antd";
import type { ItemType } from "antd/es/menu/interface";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import LanguageSwitcher from "../components/LanguageSwitcher";
import EmailVerificationBanner from "../components/EmailVerificationBanner";
import {
  LeftOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
} from "@ant-design/icons";

const { Sider, Content, Header } = Layout;

interface BaseLayoutProps {
  rolePrefix: string;
  menuItems: ItemType[];
  showEmailBanner?: boolean;
}

export default function BaseLayout({ rolePrefix, menuItems, showEmailBanner }: BaseLayoutProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const selectedKey = "/" + location.pathname.split("/").slice(1, 3).join("/");

  const allMenuItems: ItemType[] = [
    ...menuItems,
    { key: `/${rolePrefix}/settings`, icon: <SettingOutlined />, label: t("sidebar.settings"), onClick: () => navigate(`/${rolePrefix}/settings`) },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        breakpoint="lg"
        collapsedWidth={80}
        collapsed={collapsed}
        onCollapse={setCollapsed}
      >
        <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          {/* Logo */}
          <div style={{ padding: "16px", color: "#fff", fontWeight: "bold", fontSize: 16, textAlign: "center" }}>
            {collapsed ? "YT" : t("appName")}
          </div>

          {/* Back to Home */}
          <div style={{ padding: "0 16px 8px", textAlign: collapsed ? "center" : "left" }}>
            <a
              onClick={() => navigate("/")}
              style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <LeftOutlined style={{ fontSize: 11 }} />
              {!collapsed && t("sidebar.backToHome")}
            </a>
          </div>

          {/* Menu - fills remaining space */}
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selectedKey]}
            items={allMenuItems}
            style={{ flex: 1, borderRight: 0 }}
          />

          {/* Bottom: avatar + logout */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.15)", padding: collapsed ? "12px 0" : "12px 16px" }}>
            <div
              onClick={() => navigate(`/${rolePrefix}/settings`)}
              style={{
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: collapsed ? "center" : "flex-start",
                gap: 8,
                padding: collapsed ? "4px 0" : "4px 0",
              }}
            >
              <Avatar size="small" icon={<UserOutlined />} />
              {!collapsed && (
                <span style={{ color: "#fff", fontSize: 13, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", flex: 1 }}>
                  {user?.name}
                </span>
              )}
            </div>
            <Button
              type="text"
              size="small"
              icon={<LogoutOutlined />}
              onClick={handleLogout}
              style={{
                color: "rgba(255,255,255,0.65)",
                width: "100%",
                marginTop: 8,
                justifyContent: collapsed ? "center" : "flex-start",
              }}
            >
              {!collapsed && t("common.logout")}
            </Button>
          </div>
        </div>
      </Sider>
      <Layout>
        <Header style={{ background: "#fff", padding: "0 24px", display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
          <LanguageSwitcher />
        </Header>
        <Content style={{ margin: 24, padding: 24, background: "#fff", borderRadius: 8 }}>
          {showEmailBanner && <EmailVerificationBanner />}
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
