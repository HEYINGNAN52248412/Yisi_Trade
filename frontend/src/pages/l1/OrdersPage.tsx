import { useEffect, useState } from "react";
import { Typography, Table, Tag, Drawer, Descriptions, Spin, Steps, Tabs } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getL1Orders, getL1OrderDetail } from "../../api/l1";
import type { L1OrderListItem, L1OrderDetail, L1PendingIntent } from "../../api/l1";

const { Title, Text } = Typography;

const STATUS_COLOR: Record<string, string> = {
  MATCHED: "blue",
  IN_PROGRESS: "processing",
  MEETING_SCHEDULED: "purple",
  COMPLETED: "success",
  CANCELLED: "error",
};

const ROLE_COLOR: Record<string, string> = {
  BUYER: "blue",
  SELLER: "orange",
};

const STATUS_STEPS = ["MATCHED", "IN_PROGRESS", "MEETING_SCHEDULED", "COMPLETED"];

export default function L1OrdersPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<L1OrderListItem[]>([]);
  const [pendingIntents, setPendingIntents] = useState<L1PendingIntent[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detail, setDetail] = useState<L1OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    getL1Orders()
      .then((data) => {
        setOrders(data.orders);
        setPendingIntents(data.pendingIntents);
      })
      .finally(() => setLoading(false));
  }, []);

  const openDrawer = async (orderId: string) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const d = await getL1OrderDetail(orderId);
      setDetail(d);
    } finally {
      setDetailLoading(false);
    }
  };

  const orderColumns: ColumnsType<L1OrderListItem> = [
    {
      title: t("admin.orderID"),
      dataIndex: "id",
      key: "id",
      render: (id: string) => id.substring(0, 8),
    },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    {
      title: t("l1.downstreamEntity"),
      key: "downstream",
      render: (_: unknown, record: L1OrderListItem) => record.downstream.name,
    },
    {
      title: t("common.role"),
      key: "downstreamRole",
      render: (_: unknown, record: L1OrderListItem) => (
        <Tag color={ROLE_COLOR[record.downstream.role]}>{t(`role.${record.downstream.role}`)}</Tag>
      ),
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => <Tag color={STATUS_COLOR[status]}>{t(`status.${status}`)}</Tag>,
    },
    {
      title: t("common.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  const intentColumns: ColumnsType<L1PendingIntent> = [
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

  const getStepIndex = (status: string) => {
    if (status === "CANCELLED") return -1;
    return STATUS_STEPS.indexOf(status);
  };

  return (
    <div>
      <Title level={2}>{t("l1.orders")}</Title>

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
                  onClick: () => openDrawer(record.id),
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

      <Drawer
        title={t("l1.orderDetail")}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setDetail(null); }}
        width={480}
      >
        {detailLoading ? (
          <div style={{ textAlign: "center", padding: 48 }}><Spin /></div>
        ) : detail ? (
          <div>
            {detail.status === "CANCELLED" ? (
              <Tag color="error" style={{ marginBottom: 16 }}>{t("status.CANCELLED")}</Tag>
            ) : (
              <Steps
                current={getStepIndex(detail.status)}
                size="small"
                style={{ marginBottom: 24 }}
                items={STATUS_STEPS.map((s) => ({ title: t(`status.${s}`) }))}
              />
            )}

            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label={t("admin.product")}>{detail.product}</Descriptions.Item>
              <Descriptions.Item label={t("l1.downstreamEntity")}>
                {detail.downstream.name}
                {detail.downstream.companyName && ` (${detail.downstream.companyName})`}
              </Descriptions.Item>
              <Descriptions.Item label={t("common.role")}>
                <Tag color={ROLE_COLOR[detail.downstream.role]}>{t(`role.${detail.downstream.role}`)}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label={t("common.date")}>
                {new Date(detail.createdAt).toLocaleDateString()}
              </Descriptions.Item>
            </Descriptions>

            {detail.checklist && (
              <>
                <Title level={5} style={{ marginTop: 24 }}>{t("l1.checklistSummary")}</Title>
                <Descriptions column={1} bordered size="small">
                  <Descriptions.Item label={t("admin.paymentStatus")}>
                    <Tag color={detail.checklist.paymentStatus === "AGREED" ? "success" : detail.checklist.paymentStatus === "DISPUTED" ? "error" : "default"}>
                      {t(`status.${detail.checklist.paymentStatus}`)}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label={t("admin.shippingStatus")}>
                    <Tag color={detail.checklist.shippingStatus === "AGREED" ? "success" : detail.checklist.shippingStatus === "DISPUTED" ? "error" : "default"}>
                      {t(`status.${detail.checklist.shippingStatus}`)}
                    </Tag>
                  </Descriptions.Item>
                </Descriptions>
              </>
            )}

            <Text type="secondary" style={{ display: "block", marginTop: 24 }}>
              {t("l1.contactAdminForDetails")}
            </Text>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
