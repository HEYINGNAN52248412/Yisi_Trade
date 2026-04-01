import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, List, Tag, Spin, Typography } from "antd";
import { FileAddOutlined, FileTextOutlined, MessageOutlined, TrophyOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../stores/authStore";
import { getSellIntents } from "../../api/intents";
import { getOrders } from "../../api/orders";
import { getUnreadCount } from "../../api/messages";
import { getMyCreditsSummary } from "../../api/credits";
import type { Order } from "../../types";

const { Title } = Typography;
const statusColor: Record<string, string> = { MATCHED: "blue", IN_PROGRESS: "processing", MEETING_SCHEDULED: "purple", COMPLETED: "success", CANCELLED: "error" };

export default function SellerDashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pendingIntents: 0, activeOrders: 0, unread: 0, completedTrades: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const [intents, orders, unread, creditSummary] = await Promise.all([getSellIntents(), getOrders(), getUnreadCount(), getMyCreditsSummary()]);
        setStats({ pendingIntents: intents.filter((i) => i.status === "PENDING").length, activeOrders: orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED").length, unread, completedTrades: creditSummary.directCredits });
        setRecentOrders(orders.slice(0, 5));
      } finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;

  return (
    <div>
      <Title level={2}>{t("seller.welcome", { company: user?.companyName || user?.name })}</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}><Card hoverable onClick={() => navigate("/seller/intents")} style={{ borderTop: "3px solid #fa8c16" }}><Statistic title={t("seller.pendingIntents")} value={stats.pendingIntents} prefix={<FileAddOutlined />} valueStyle={{ color: "#fa8c16" }} /></Card></Col>
        <Col xs={24} sm={12} md={6}><Card hoverable onClick={() => navigate("/seller/orders")} style={{ borderTop: "3px solid #722ed1" }}><Statistic title={t("seller.activeOrders")} value={stats.activeOrders} prefix={<FileTextOutlined />} valueStyle={{ color: "#722ed1" }} /></Card></Col>
        <Col xs={24} sm={12} md={6}><Card hoverable onClick={() => navigate("/seller/messages")} style={{ borderTop: "3px solid #eb2f96" }}><Statistic title={t("seller.unreadMessages")} value={stats.unread} prefix={<MessageOutlined />} valueStyle={{ color: "#eb2f96" }} /></Card></Col>
        <Col xs={24} sm={12} md={6}><Card style={{ borderTop: "3px solid #faad14" }}><Statistic title={t("tradeCredits.completedTrades")} value={stats.completedTrades} prefix={<TrophyOutlined />} valueStyle={{ color: "#faad14" }} /></Card></Col>
      </Row>
      <Card title={t("seller.recentOrders")}>
        {recentOrders.length === 0 ? <div style={{ color: "#8c8c8c" }}>{t("seller.noOrders")}</div> : (
          <List dataSource={recentOrders} renderItem={(order) => (
            <List.Item style={{ cursor: "pointer" }} onClick={() => navigate(`/seller/orders/${order.id}`)}>
              <List.Item.Meta title={order.sellIntent?.product || t("sidebar.orders")} description={new Date(order.createdAt).toLocaleDateString()} />
              <Tag color={statusColor[order.status]}>{t(`status.${order.status}`)}</Tag>
            </List.Item>
          )} />
        )}
      </Card>
    </div>
  );
}
