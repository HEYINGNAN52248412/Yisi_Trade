import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, List, Tag, Spin, Typography } from "antd";
import {
  TeamOutlined,
  ShoppingCartOutlined,
  ShopOutlined,
  FileTextOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../stores/authStore";
import { getL2Stats, getL2RecentActivity } from "../../api/l2";
import { getMyCreditsSummary } from "../../api/credits";
import type { L2Stats, L2RecentActivity } from "../../api/l2";

const { Title } = Typography;

export default function L2DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<L2Stats>({
    totalMembers: 0,
    pendingBuyIntents: 0,
    pendingSellIntents: 0,
    activeOrders: 0,
  });
  const [activity, setActivity] = useState<L2RecentActivity[]>([]);
  const [groupCredits, setGroupCredits] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const [s, a, cs] = await Promise.all([getL2Stats(), getL2RecentActivity(), getMyCreditsSummary()]);
        setStats(s);
        setActivity(a);
        setGroupCredits(cs.l2Credits);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 64 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>
        {t("l2.welcomeMessage", { company: user?.companyName || user?.name })}
      </Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => navigate("/l2/members")}
            style={{ borderTop: "3px solid #1890ff" }}
          >
            <Statistic
              title={t("l2.totalMembers")}
              value={stats.totalMembers}
              prefix={<TeamOutlined />}
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => navigate("/l2/intents/buy")}
            style={{ borderTop: "3px solid #faad14" }}
          >
            <Statistic
              title={t("l2.pendingBuyIntents")}
              value={stats.pendingBuyIntents}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: "#faad14" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => navigate("/l2/intents/sell")}
            style={{ borderTop: "3px solid #52c41a" }}
          >
            <Statistic
              title={t("l2.pendingSellIntents")}
              value={stats.pendingSellIntents}
              prefix={<ShopOutlined />}
              valueStyle={{ color: "#52c41a" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card
            hoverable
            onClick={() => navigate("/l2/orders")}
            style={{ borderTop: "3px solid #722ed1" }}
          >
            <Statistic
              title={t("l2.activeOrders")}
              value={stats.activeOrders}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: "#722ed1" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card style={{ borderTop: "3px solid #faad14" }}>
            <Statistic
              title={t("tradeCredits.groupCredits")}
              value={groupCredits}
              prefix={<TrophyOutlined />}
              valueStyle={{ color: "#faad14" }}
            />
          </Card>
        </Col>
      </Row>

      <Card title={t("l2.recentActivity")}>
        {activity.length === 0 ? (
          <div style={{ color: "#8c8c8c" }}>{t("l2.noRecentActivity")}</div>
        ) : (
          <List
            dataSource={activity}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={`${item.memberName} — ${item.product}`}
                  description={new Date(item.createdAt).toLocaleDateString()}
                />
                <Tag color={item.type === "buy" ? "blue" : "green"}>
                  {item.type === "buy"
                    ? t("role.BUYER")
                    : t("role.SELLER")}
                </Tag>
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
