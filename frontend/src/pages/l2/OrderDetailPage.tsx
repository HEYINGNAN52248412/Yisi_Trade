import { useEffect, useState, useCallback } from "react";
import { Spin, Card, Typography, Button, Space, Descriptions, Tag } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getL2Order } from "../../api/l2";
import type { L2OrderDetail } from "../../api/l2";
import OrderStatusSteps from "../../components/OrderStatusSteps";
import ChecklistView from "../../components/ChecklistView";

const { Title } = Typography;

export default function L2OrderDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<L2OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setOrder(await getL2Order(id));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 64 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!order) {
    return <div>{t("admin.orderNotFound")}</div>;
  }

  const viewerRole = order.subRole as "BUYER" | "SELLER";

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/l2/orders")}
        >
          {t("common.back")}
        </Button>
        <Title level={3} style={{ margin: 0 }}>
          {t("admin.orderID")} {order.id.slice(0, 8)}
        </Title>
      </Space>

      <OrderStatusSteps status={order.status} />

      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label={t("l2.subAccountInvolved")}>
            {order.subAccount.name}
            {order.subAccount.companyName ? ` (${order.subAccount.companyName})` : ""}
          </Descriptions.Item>
          <Descriptions.Item label={t("l2.roleInOrder")}>
            <Tag color={viewerRole === "BUYER" ? "blue" : "green"}>
              {t(`role.${viewerRole}`)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label={t("admin.product")}>
            {order.buyIntent?.product || order.sellIntent?.product || "-"}
          </Descriptions.Item>
          <Descriptions.Item label={t("common.date")}>
            {new Date(order.createdAt).toLocaleDateString()}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {order.checklist && (
        <Card title={t("admin.checklist")}>
          <ChecklistView checklist={order.checklist} viewerRole={viewerRole} />
        </Card>
      )}
    </div>
  );
}
