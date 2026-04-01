import { useEffect, useState } from "react";
import { Table, Tag, Drawer, Descriptions, Typography, Button, Popconfirm, Modal, Form, Input, Select, Space, message } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getBuyIntents, deleteBuyIntent, adminCreateBuyIntent } from "../../api/intents";
import { getUsers } from "../../api/users";
import type { BuyIntent, User } from "../../types";

const { Title } = Typography;

export default function AdminBuyIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<BuyIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BuyIntent | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [buyers, setBuyers] = useState<User[]>([]);
  const [form] = Form.useForm();

  const load = () => { setLoading(true); getBuyIntents().then(setIntents).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try { await deleteBuyIntent(id); message.success(t("deleteIntent.deleted")); load(); }
    catch { message.error(t("deleteIntent.failed")); }
  };

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const users = await getUsers("BUYER");
      setBuyers(users.filter((u) => u.status === "ACTIVE"));
    } catch { /* ignore */ }
  };

  const handleCreate = async (values: { buyerId: string; product: string; quantity: string; budgetRange: string; deliveryRequirements?: string; notes?: string }) => {
    setCreating(true);
    try {
      await adminCreateBuyIntent(values);
      message.success(t("admin.intentCreated"));
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch {
      message.error(t("admin.intentCreateFailed"));
    } finally {
      setCreating(false);
    }
  };

  const columns: ColumnsType<BuyIntent> = [
    { title: t("admin.buyer"), key: "buyer", render: (_, r) => r.buyer?.name || "-" },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("buyer.quantity"), dataIndex: "quantity", key: "quantity" },
    { title: t("buyer.budgetRange"), dataIndex: "budgetRange", key: "budgetRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    { title: t("common.actions"), key: "actions", render: (_: unknown, r: BuyIntent) => (
      r.status === "PENDING" ? (
        <Popconfirm title={t("deleteIntent.confirm")} onConfirm={(e) => { e?.stopPropagation(); handleDelete(r.id, e as unknown as React.MouseEvent); }} onCancel={(e) => e?.stopPropagation()} okText={t("common.confirm")} cancelText={t("common.cancel")}>
          <Button danger size="small" onClick={(e) => e.stopPropagation()}>{t("common.delete")}</Button>
        </Popconfirm>
      ) : (
        <Tag color="green">{t("status.MATCHED")}</Tag>
      )
    )},
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16, width: "100%", justifyContent: "space-between" }}>
        <Title level={2} style={{ margin: 0 }}>{t("admin.buyIntentsTitle")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>{t("admin.createBuyIntent")}</Button>
      </Space>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => setSelected(r), style: { cursor: "pointer" } })} />
      <Drawer title={t("admin.buyIntentDetails")} open={!!selected} onClose={() => setSelected(null)} width={480}>
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t("admin.buyer")}>{selected.buyer?.name}</Descriptions.Item>
            <Descriptions.Item label={t("admin.company")}>{selected.buyer?.companyName || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("admin.product")}>{selected.product}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.quantity")}>{selected.quantity}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.budgetRange")}>{selected.budgetRange}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.deliveryRequirements")}>{selected.deliveryRequirements || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.notes")}>{selected.notes || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("common.status")}><Tag color={selected.status === "PENDING" ? "blue" : selected.status === "MATCHED" ? "green" : "red"}>{t(`status.${selected.status}`)}</Tag></Descriptions.Item>
            <Descriptions.Item label={t("common.created")}>{new Date(selected.createdAt).toLocaleString()}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
      <Modal
        title={t("admin.createBuyIntent")}
        open={createOpen}
        onCancel={() => { setCreateOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={creating}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="buyerId" label={t("admin.onBehalfOf")} rules={[{ required: true, message: t("admin.selectBuyer") }]}>
            <Select placeholder={t("admin.selectBuyer")} showSearch optionFilterProp="label">
              {buyers.map((b) => (
                <Select.Option key={b.id} value={b.id} label={`${b.name} ${b.companyName || ""}`}>
                  {b.name}{b.companyName ? ` — ${b.companyName}` : ""}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true, message: t("buyer.productRequired") }]}>
            <Input placeholder={t("buyer.productPlaceholder")} />
          </Form.Item>
          <Form.Item name="quantity" label={t("buyer.quantity")} rules={[{ required: true, message: t("buyer.quantityRequired") }]}>
            <Input placeholder={t("buyer.quantityPlaceholder")} />
          </Form.Item>
          <Form.Item name="budgetRange" label={t("buyer.budgetRange")} rules={[{ required: true, message: t("buyer.budgetRangeRequired") }]}>
            <Input placeholder={t("buyer.budgetRangePlaceholder")} />
          </Form.Item>
          <Form.Item name="deliveryRequirements" label={t("buyer.deliveryRequirements")}>
            <Input.TextArea rows={2} placeholder={t("buyer.deliveryPlaceholder")} />
          </Form.Item>
          <Form.Item name="notes" label={t("buyer.notes")}>
            <Input.TextArea rows={2} placeholder={t("buyer.notesPlaceholder")} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
