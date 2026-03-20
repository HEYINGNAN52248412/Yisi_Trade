import { useEffect, useState } from "react";
import { Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getOrders } from "../../api/orders";
import type { Order } from "../../types";

const { Title } = Typography;
const statusColor: Record<string, string> = { MATCHED: "blue", IN_PROGRESS: "processing", MEETING_SCHEDULED: "purple", COMPLETED: "success", CANCELLED: "error" };

export default function SellerOrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { getOrders().then(setOrders).finally(() => setLoading(false)); }, []);

  const columns: ColumnsType<Order> = [
    { title: t("admin.orderID"), dataIndex: "id", key: "id", render: (id: string) => id.slice(0, 8) },
    { title: t("admin.product"), key: "product", render: (_, r) => r.sellIntent?.product || "-" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={statusColor[s]}>{t(`status.${s}`)}</Tag> },
    { title: t("common.created"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
  ];

  return (
    <div>
      <Title level={2}>{t("seller.myOrders")}</Title>
      <Table columns={columns} dataSource={orders} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => navigate(`/seller/orders/${r.id}`), style: { cursor: "pointer" } })} />
    </div>
  );
}
