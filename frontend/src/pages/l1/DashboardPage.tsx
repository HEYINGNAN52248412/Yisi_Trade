import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Spin, Typography } from "antd";
import {
  TeamOutlined,
  UserOutlined,
  UsergroupAddOutlined,
  FileTextOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../stores/authStore";
import { getL1Stats } from "../../api/l1";
import type { L1Stats } from "../../api/l1";

const { Title } = Typography;

export default function L1DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<L1Stats>({
    totalL2Groups: 0,
    totalDirectMembers: 0,
    totalIndirectMembers: 0,
    totalTradeCredits: 0,
    activeOrders: 0,
  });

  useEffect(() => {
    getL1Stats()
      .then(setStats)
      .finally(() => setLoading(false));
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
        {t("l1.welcome", { name: user?.companyName || user?.name })}
      </Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={8} lg={5}>
          <Card
            hoverable
            onClick={() => navigate("/l1/downstream")}
            style={{ borderTop: "3px solid #722ed1" }}
          >
            <Statistic
              title={t("l1.l2Groups")}
              value={stats.totalL2Groups}
              prefix={<TeamOutlined />}
              valueStyle={{ color: "#722ed1" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={5}>
          <Card
            hoverable
            onClick={() => navigate("/l1/downstream")}
            style={{ borderTop: "3px solid #1890ff" }}
          >
            <Statistic
              title={t("l1.directMembers")}
              value={stats.totalDirectMembers}
              prefix={<UserOutlined />}
              valueStyle={{ color: "#1890ff" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={5}>
          <Card
            hoverable
            onClick={() => navigate("/l1/downstream")}
            style={{ borderTop: "3px solid #13c2c2" }}
          >
            <Statistic
              title={t("l1.indirectMembers")}
              value={stats.totalIndirectMembers}
              prefix={<UsergroupAddOutlined />}
              valueStyle={{ color: "#13c2c2" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={5}>
          <Card
            hoverable
            onClick={() => navigate("/l1/orders")}
            style={{ borderTop: "3px solid #52c41a" }}
          >
            <Statistic
              title={t("l1.activeOrders")}
              value={stats.activeOrders}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: "#52c41a" }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8} lg={4}>
          <Card
            hoverable
            onClick={() => navigate("/l1/trade-credits")}
            style={{ borderTop: "3px solid #faad14" }}
          >
            <Statistic
              title={t("l1.tradeCredits")}
              value={stats.totalTradeCredits}
              prefix={<TrophyOutlined />}
              valueStyle={{ color: "#faad14" }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
