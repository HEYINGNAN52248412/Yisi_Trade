import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Spin, Typography } from "antd";
import { TeamOutlined, ShoppingCartOutlined, ShopOutlined, FileTextOutlined, MessageOutlined, ApartmentOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getUsers } from "../../api/users";
import { getBuyIntents, getSellIntents } from "../../api/intents";
import { getOrders } from "../../api/orders";
import { getUnreadCount } from "../../api/messages";

const { Title } = Typography;

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ buyers: 0, sellers: 0, l1Referrers: 0, l2Groups: 0, pendingBuy: 0, pendingSell: 0, activeOrders: 0, unread: 0 });

  useEffect(() => {
    async function load() {
      try {
        const [users, buyIntents, sellIntents, orders, unread] = await Promise.all([
          getUsers(), getBuyIntents(), getSellIntents(), getOrders(), getUnreadCount(),
        ]);
        setStats({
          buyers: users.filter((u) => u.role === "BUYER").length,
          sellers: users.filter((u) => u.role === "SELLER").length,
          l1Referrers: users.filter((u) => u.role === "L1_REFERRER").length,
          l2Groups: users.filter((u) => u.role === "L2_GROUP").length,
          pendingBuy: buyIntents.filter((i) => i.status === "PENDING").length,
          pendingSell: sellIntents.filter((i) => i.status === "PENDING").length,
          activeOrders: orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED").length,
          unread,
        });
      } finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;

  const cards = [
    { title: t("admin.totalBuyers"), value: stats.buyers, icon: <TeamOutlined />, color: "#1890ff", path: "/admin/users?role=BUYER" },
    { title: t("admin.totalSellers"), value: stats.sellers, icon: <ShopOutlined />, color: "#fa8c16", path: "/admin/users?role=SELLER" },
    { title: t("admin.totalL1Referrers"), value: stats.l1Referrers, icon: <ApartmentOutlined />, color: "#9254de", path: "/admin/users?role=L1_REFERRER" },
    { title: t("admin.totalL2Groups"), value: stats.l2Groups, icon: <TeamOutlined />, color: "#36cfc9", path: "/admin/users?role=L2_GROUP" },
    { title: t("admin.pendingBuyIntents"), value: stats.pendingBuy, icon: <ShoppingCartOutlined />, color: "#52c41a", path: "/admin/intents/buy" },
    { title: t("admin.pendingSellIntents"), value: stats.pendingSell, icon: <ShopOutlined />, color: "#13c2c2", path: "/admin/intents/sell" },
    { title: t("admin.activeOrders"), value: stats.activeOrders, icon: <FileTextOutlined />, color: "#722ed1", path: "/admin/orders" },
    { title: t("admin.unreadMessages"), value: stats.unread, icon: <MessageOutlined />, color: "#eb2f96", path: "/admin/messages" },
  ];

  return (
    <div>
      <Title level={2}>{t("admin.dashboardTitle")}</Title>
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          <Col xs={24} sm={12} lg={8} key={c.title}>
            <Card hoverable onClick={() => navigate(c.path)} style={{ borderTop: `3px solid ${c.color}` }}>
              <Statistic title={c.title} value={c.value} prefix={c.icon} valueStyle={{ color: c.color }} />
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}
