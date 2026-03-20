import { useEffect, useState, useCallback } from "react";
import { Card, Select, Spin, Typography, message } from "antd";
import { useTranslation } from "react-i18next";
import { getMessages, sendMessage } from "../../api/messages";
import { getOrders } from "../../api/orders";
import { useAuthStore } from "../../stores/authStore";
import MessageThread from "../../components/MessageThread";
import type { MessageItem, Order } from "../../types";

const { Title } = Typography;

export default function SellerMessagesPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState<string | undefined>();

  const load = useCallback(async () => {
    try {
      const [convos, ords] = await Promise.all([getMessages(orderFilter), orders.length ? Promise.resolve(orders) : getOrders()]);
      const allMsgs = convos.flatMap((c) => c.messages);
      allMsgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      setMessages(allMsgs);
      if (!orders.length) setOrders(ords);
    } finally { setLoading(false); }
  }, [orderFilter, orders]);

  useEffect(() => { load(); }, [load]);

  const handleSend = async (content: string) => {
    await sendMessage({ content, orderId: orderFilter });
    message.success(t("messages.sent"));
    load();
  };

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;

  return (
    <div>
      <Title level={2}>{t("seller.messagesTitle")}</Title>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Select style={{ width: 300 }} placeholder={t("seller.filterByOrder")} allowClear value={orderFilter}
            onChange={(val) => { setOrderFilter(val); setLoading(true); }}
            options={orders.map((o) => ({ value: o.id, label: `${o.sellIntent?.product || t("sidebar.orders")} (${o.id.slice(0, 8)})` }))} />
        </div>
        <MessageThread messages={messages} currentUserId={user?.id || ""} onSend={handleSend} placeholder={t("seller.typeMessageAdmin")} />
      </Card>
    </div>
  );
}
