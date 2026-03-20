import { useEffect, useState, useCallback } from "react";
import { Spin, Card, Typography, Button, Space, message } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getOrder } from "../../api/orders";
import { sendMessage } from "../../api/messages";
import { useAuthStore } from "../../stores/authStore";
import OrderStatusSteps from "../../components/OrderStatusSteps";
import ChecklistView from "../../components/ChecklistView";
import MessageThread from "../../components/MessageThread";
import type { Order } from "../../types";

const { Title } = Typography;

export default function SellerOrderDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => { if (!id) return; try { setOrder(await getOrder(id)); } finally { setLoading(false); } }, [id]);
  useEffect(() => { load(); }, [load]);

  const handleSend = async (content: string) => {
    if (!id) return;
    await sendMessage({ content, orderId: id });
    message.success(t("messages.sent"));
    load();
  };

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;
  if (!order) return <div>{t("admin.orderNotFound")}</div>;

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/seller/orders")}>{t("common.back")}</Button>
        <Title level={3} style={{ margin: 0 }}>{t("admin.orderID")} {order.id.slice(0, 8)}</Title>
      </Space>
      <OrderStatusSteps status={order.status} />
      {order.checklist && (<Card title={t("admin.checklist")} style={{ marginBottom: 16 }}><ChecklistView checklist={order.checklist} viewerRole="SELLER" /></Card>)}
      <Card title={t("seller.messagesWithAdmin")}>
        <MessageThread messages={order.messages || []} currentUserId={user?.id || ""} onSend={handleSend} placeholder={t("seller.typeMessageAdmin")} />
      </Card>
    </div>
  );
}
