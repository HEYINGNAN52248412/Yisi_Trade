import { useEffect, useState } from "react";
import { Table, Button, Tag, Modal, Form, Input, Typography, message, Tooltip, Popconfirm } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getSellIntents, createSellIntent, deleteSellIntent } from "../../api/intents";
import { useAuthStore } from "../../stores/authStore";
import type { SellIntent } from "../../types";

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function SellerIntentsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [intents, setIntents] = useState<SellIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const load = () => { setLoading(true); getSellIntents().then(setIntents).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const handleCreate = async (values: { product: string; capacity: string; priceRange: string; shippingCapability?: string; notes?: string }) => {
    try { await createSellIntent(values); message.success(t("seller.intentSubmitted")); setModalOpen(false); form.resetFields(); load(); }
    catch { message.error(t("seller.intentSubmitFailed")); }
  };

  const handleDelete = async (id: string) => {
    try { await deleteSellIntent(id); message.success(t("deleteIntent.deleted")); load(); }
    catch { message.error(t("deleteIntent.failed")); }
  };

  const columns: ColumnsType<SellIntent> = [
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("seller.capacity"), dataIndex: "capacity", key: "capacity" },
    { title: t("seller.priceRange"), dataIndex: "priceRange", key: "priceRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    { title: t("common.actions"), key: "actions", render: (_: unknown, r: SellIntent) => (
      r.status === "PENDING" ? (
        <Popconfirm title={t("deleteIntent.confirm")} onConfirm={() => handleDelete(r.id)} okText={t("common.confirm")} cancelText={t("common.cancel")}>
          <Button danger size="small">{t("common.delete")}</Button>
        </Popconfirm>
      ) : (
        <Tooltip title={t("deleteIntent.contactAdminToUnmatch")}><Tag color="green">{t("status.MATCHED")}</Tag></Tooltip>
      )
    )},
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("seller.mySellIntents")}</Title>
        <Tooltip title={!user?.emailVerified ? t("emailBanner.verifyToSubmit") : undefined}>
          <Button type="primary" icon={<PlusOutlined />} disabled={!user?.emailVerified} onClick={() => { setModalOpen(true); form.resetFields(); }}>{t("seller.newSellIntent")}</Button>
        </Tooltip>
      </div>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} />
      <Text type="secondary" style={{ display: "block", marginTop: 8 }}>{t("seller.contactAdmin")}</Text>
      <Modal title={t("seller.newSellIntent")} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} okText={t("common.submit")}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true, message: t("seller.productRequired") }]}><Input placeholder={t("seller.productPlaceholder")} /></Form.Item>
          <Form.Item name="capacity" label={t("seller.capacity")} rules={[{ required: true, message: t("seller.capacityRequired") }]}><Input placeholder={t("seller.capacityPlaceholder")} /></Form.Item>
          <Form.Item name="priceRange" label={t("seller.priceRange")} rules={[{ required: true, message: t("seller.priceRangeRequired") }]}><Input placeholder={t("seller.priceRangePlaceholder")} /></Form.Item>
          <Form.Item name="shippingCapability" label={t("seller.shippingCapability")}><TextArea rows={2} placeholder={t("seller.shippingPlaceholder")} /></Form.Item>
          <Form.Item name="notes" label={t("seller.notes")}><TextArea rows={2} placeholder={t("seller.notesPlaceholder")} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
