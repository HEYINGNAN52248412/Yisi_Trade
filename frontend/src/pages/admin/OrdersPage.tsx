import { useEffect, useState } from "react";
import { Table, Tag, Typography, Button, Popconfirm, Modal, Space, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getOrders, unmatchOrder, deleteOrderApi } from "../../api/orders";
import type { Order } from "../../types";

const { Title } = Typography;

const statusColor: Record<string, string> = { MATCHED: "blue", IN_PROGRESS: "processing", MEETING_SCHEDULED: "purple", COMPLETED: "success", CANCELLED: "error" };

export default function AdminOrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    getOrders().then(setOrders).finally(() => setLoading(false));
  };

  useEffect(() => { loadOrders(); }, []);

  const handleUnmatch = async (id: string) => {
    try {
      await unmatchOrder(id);
      message.success(t("admin.unmatchSuccess"));
      loadOrders();
    } catch {
      message.error(t("admin.unmatchFailed"));
    }
  };

  const handleDelete = async (id: string, force?: boolean) => {
    try {
      await deleteOrderApi(id, { confirm: true, force });
      message.success(t("deleteOrder.deleted"));
      loadOrders();
    } catch {
      message.error(t("deleteOrder.failed"));
    }
  };

  const confirmDeleteInProgress = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    Modal.confirm({
      title: t("deleteOrder.title"),
      content: t("deleteOrder.confirmForce"),
      okText: t("common.confirm"),
      okButtonProps: { danger: true },
      cancelText: t("common.cancel"),
      onOk: () => handleDelete(id, true),
    });
  };

  const columns: ColumnsType<Order> = [
    { title: t("admin.orderID"), dataIndex: "id", key: "id", render: (id: string) => id.slice(0, 8) },
    { title: t("admin.buyer"), key: "buyer", render: (_, r) => r.buyer?.name || "-" },
    { title: t("admin.seller"), key: "seller", render: (_, r) => r.seller?.name || "-" },
    { title: t("admin.product"), key: "product", render: (_, r) => r.buyIntent?.product || "-" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={statusColor[s]}>{t(`status.${s}`)}</Tag> },
    { title: t("common.created"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    { title: t("common.actions"), key: "actions", render: (_, r) => (
      <Space size="small" onClick={(e) => e.stopPropagation()}>
        {r.status !== "COMPLETED" && r.status !== "CANCELLED" && (
          <Popconfirm title={t("admin.unmatchConfirm")} onConfirm={(e) => { e?.stopPropagation(); handleUnmatch(r.id); }} onCancel={(e) => e?.stopPropagation()} okText={t("common.confirm")} cancelText={t("common.cancel")}>
            <Button danger size="small" onClick={(e) => e.stopPropagation()}>{t("admin.unmatch")}</Button>
          </Popconfirm>
        )}
        {(r.status === "MATCHED" || r.status === "COMPLETED" || r.status === "CANCELLED") ? (
          <Popconfirm
            title={r.status === "MATCHED" ? t("deleteOrder.confirmMatched") : t("deleteOrder.confirmHistorical")}
            onConfirm={(e) => { e?.stopPropagation(); handleDelete(r.id); }}
            onCancel={(e) => e?.stopPropagation()}
            okText={t("common.confirm")}
            cancelText={t("common.cancel")}
          >
            <Button danger size="small" onClick={(e) => e.stopPropagation()}>{t("common.delete")}</Button>
          </Popconfirm>
        ) : (
          <Button danger size="small" onClick={(e) => confirmDeleteInProgress(r.id, e)}>{t("common.delete")}</Button>
        )}
      </Space>
    )},
  ];

  return (
    <div>
      <Title level={2}>{t("admin.ordersTitle")}</Title>
      <Table columns={columns} dataSource={orders} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => navigate(`/admin/orders/${r.id}`), style: { cursor: "pointer" } })} />
    </div>
  );
}
