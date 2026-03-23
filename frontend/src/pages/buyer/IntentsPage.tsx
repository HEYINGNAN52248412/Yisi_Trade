import { useEffect, useState } from "react";
import { Table, Button, Tag, Modal, Form, Input, Typography, message, Tooltip, Popconfirm } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getBuyIntents, createBuyIntent, deleteBuyIntent } from "../../api/intents";
import { useAuthStore } from "../../stores/authStore";
import type { BuyIntent } from "../../types";

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function BuyerIntentsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [intents, setIntents] = useState<BuyIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const load = () => { setLoading(true); getBuyIntents().then(setIntents).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const handleCreate = async (values: { product: string; quantity: string; budgetRange: string; deliveryRequirements?: string; notes?: string }) => {
    try { await createBuyIntent(values); message.success(t("buyer.intentSubmitted")); setModalOpen(false); form.resetFields(); load(); }
    catch { message.error(t("buyer.intentSubmitFailed")); }
  };

  const handleDelete = async (id: string) => {
    try { await deleteBuyIntent(id); message.success(t("deleteIntent.deleted")); load(); }
    catch { message.error(t("deleteIntent.failed")); }
  };

  const columns: ColumnsType<BuyIntent> = [
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("buyer.quantity"), dataIndex: "quantity", key: "quantity" },
    { title: t("buyer.budgetRange"), dataIndex: "budgetRange", key: "budgetRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    { title: t("common.actions"), key: "actions", render: (_: unknown, r: BuyIntent) => (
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
        <Title level={2} style={{ margin: 0 }}>{t("buyer.myBuyIntents")}</Title>
        <Tooltip title={!user?.emailVerified ? t("emailBanner.verifyToSubmit") : undefined}>
          <Button type="primary" icon={<PlusOutlined />} disabled={!user?.emailVerified} onClick={() => { setModalOpen(true); form.resetFields(); }}>{t("buyer.newBuyIntent")}</Button>
        </Tooltip>
      </div>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} />
      <Text type="secondary" style={{ display: "block", marginTop: 8 }}>{t("buyer.contactAdmin")}</Text>
      <Modal title={t("buyer.newBuyIntent")} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} okText={t("common.submit")}>
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true, message: t("buyer.productRequired") }]}><Input placeholder={t("buyer.productPlaceholder")} /></Form.Item>
          <Form.Item name="quantity" label={t("buyer.quantity")} rules={[{ required: true, message: t("buyer.quantityRequired") }]}><Input placeholder={t("buyer.quantityPlaceholder")} /></Form.Item>
          <Form.Item name="budgetRange" label={t("buyer.budgetRange")} rules={[{ required: true, message: t("buyer.budgetRangeRequired") }]}><Input placeholder={t("buyer.budgetRangePlaceholder")} /></Form.Item>
          <Form.Item name="deliveryRequirements" label={t("buyer.deliveryRequirements")}><TextArea rows={2} placeholder={t("buyer.deliveryPlaceholder")} /></Form.Item>
          <Form.Item name="notes" label={t("buyer.notes")}><TextArea rows={2} placeholder={t("buyer.notesPlaceholder")} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
