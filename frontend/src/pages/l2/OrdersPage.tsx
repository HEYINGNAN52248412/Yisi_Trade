import { useEffect, useState, useCallback } from "react";
import { Typography, Table, Tag, Tabs } from "antd";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getL2Orders } from "../../api/l2";
import type { L2OrderListItem, L2PendingIntent } from "../../api/l2";

const { Title } = Typography;

const statusColor: Record<string, string> = {
  MATCHED: "blue",
  IN_PROGRESS: "processing",
  MEETING_SCHEDULED: "purple",
  COMPLETED: "success",
  CANCELLED: "error",
};

export default function L2OrdersPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<L2OrderListItem[]>([]);
  const [pendingIntents, setPendingIntents] = useState<L2PendingIntent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await getL2Orders();
      setOrders(data.orders);
      setPendingIntents(data.pendingIntents);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const orderColumns = [
    {
      title: t("admin.orderID"),
      key: "id",
      render: (_: unknown, r: L2OrderListItem) => r.id.slice(0, 8),
    },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    {
      title: t("l2.subAccountInvolved"),
      key: "sub",
      render: (_: unknown, r: L2OrderListItem) => r.subAccount.name,
    },
    {
      title: t("l2.roleInOrder"),
      key: "subRole",
      render: (_: unknown, r: L2OrderListItem) => (
        <Tag color={r.subRole === "BUYER" ? "blue" : "green"}>
          {t(`role.${r.subRole}`)}
        </Tag>
      ),
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={statusColor[status]}>{t(`status.${status}`)}</Tag>
      ),
    },
    {
      title: t("common.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  const intentColumns = [
    {
      title: t("common.name"),
      dataIndex: "memberName",
      key: "memberName",
    },
    {
      title: t("common.role"),
      dataIndex: "type",
      key: "type",
      render: (type: "buy" | "sell") => (
        <Tag color={type === "buy" ? "blue" : "orange"}>
          {t(`intentType.${type}`)}
        </Tag>
      ),
    },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => <Tag color="default">{t(`status.${status}`)}</Tag>,
    },
    {
      title: t("common.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <Title level={2}>{t("l2.orders")}</Title>
      <Tabs
        defaultActiveKey="orders"
        items={[
          {
            key: "orders",
            label: t("allOrders"),
            children: (
              <Table
                columns={orderColumns}
                dataSource={orders}
                rowKey="id"
                loading={loading}
                onRow={(record) => ({
                  onClick: () => navigate(`/l2/orders/${record.id}`),
                  style: { cursor: "pointer" },
                })}
              />
            ),
          },
          {
            key: "intents",
            label: t("pendingIntents"),
            children: (
              <Table
                columns={intentColumns}
                dataSource={pendingIntents}
                rowKey="id"
                loading={loading}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
