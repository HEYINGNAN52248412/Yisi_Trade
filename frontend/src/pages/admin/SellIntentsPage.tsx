import { useEffect, useState } from "react";
import { Table, Tag, Drawer, Descriptions, Typography, Button, Popconfirm, Modal, Form, Input, Select, Space, message } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getSellIntents, deleteSellIntent, adminCreateSellIntent } from "../../api/intents";
import { getUsers } from "../../api/users";
import type { SellIntent, User } from "../../types";

const { Title } = Typography;

export default function AdminSellIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<SellIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SellIntent | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sellers, setSellers] = useState<User[]>([]);
  const [form] = Form.useForm();

  const load = () => { setLoading(true); getSellIntents().then(setIntents).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try { await deleteSellIntent(id); message.success(t("deleteIntent.deleted")); load(); }
    catch { message.error(t("deleteIntent.failed")); }
  };

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const users = await getUsers("SELLER");
      setSellers(users.filter((u) => u.status === "ACTIVE"));
    } catch { /* ignore */ }
  };

  const handleCreate = async (values: { sellerId: string; product: string; capacity: string; priceRange: string; shippingCapability?: string; notes?: string }) => {
    setCreating(true);
    try {
      await adminCreateSellIntent(values);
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

  const columns: ColumnsType<SellIntent> = [
    { title: t("admin.seller"), key: "seller", render: (_, r) => r.seller?.name || "-" },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("seller.capacity"), dataIndex: "capacity", key: "capacity" },
    { title: t("seller.priceRange"), dataIndex: "priceRange", key: "priceRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    { title: t("common.actions"), key: "actions", render: (_: unknown, r: SellIntent) => (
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
        <Title level={2} style={{ margin: 0 }}>{t("admin.sellIntentsTitle")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>{t("admin.createSellIntent")}</Button>
      </Space>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => setSelected(r), style: { cursor: "pointer" } })} />
      <Drawer title={t("admin.sellIntentDetails")} open={!!selected} onClose={() => setSelected(null)} width={480}>
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t("admin.seller")}>{selected.seller?.name}</Descriptions.Item>
            <Descriptions.Item label={t("admin.company")}>{selected.seller?.companyName || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("admin.product")}>{selected.product}</Descriptions.Item>
            <Descriptions.Item label={t("seller.capacity")}>{selected.capacity}</Descriptions.Item>
            <Descriptions.Item label={t("seller.priceRange")}>{selected.priceRange}</Descriptions.Item>
            <Descriptions.Item label={t("seller.shippingCapability")}>{selected.shippingCapability || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("seller.notes")}>{selected.notes || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("common.status")}><Tag color={selected.status === "PENDING" ? "blue" : selected.status === "MATCHED" ? "green" : "red"}>{t(`status.${selected.status}`)}</Tag></Descriptions.Item>
            <Descriptions.Item label={t("common.created")}>{new Date(selected.createdAt).toLocaleString()}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
      <Modal
        title={t("admin.createSellIntent")}
        open={createOpen}
        onCancel={() => { setCreateOpen(false); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={creating}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="sellerId" label={t("admin.onBehalfOf")} rules={[{ required: true, message: t("admin.selectSeller") }]}>
            <Select placeholder={t("admin.selectSeller")} showSearch optionFilterProp="label">
              {sellers.map((s) => (
                <Select.Option key={s.id} value={s.id} label={`${s.name} ${s.companyName || ""}`}>
                  {s.name}{s.companyName ? ` — ${s.companyName}` : ""}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true, message: t("seller.productRequired") }]}>
            <Input placeholder={t("seller.productPlaceholder")} />
          </Form.Item>
          <Form.Item name="capacity" label={t("seller.capacity")} rules={[{ required: true, message: t("seller.capacityRequired") }]}>
            <Input placeholder={t("seller.capacityPlaceholder")} />
          </Form.Item>
          <Form.Item name="priceRange" label={t("seller.priceRange")} rules={[{ required: true, message: t("seller.priceRangeRequired") }]}>
            <Input placeholder={t("seller.priceRangePlaceholder")} />
          </Form.Item>
          <Form.Item name="shippingCapability" label={t("seller.shippingCapability")}>
            <Input.TextArea rows={2} placeholder={t("seller.shippingPlaceholder")} />
          </Form.Item>
          <Form.Item name="notes" label={t("seller.notes")}>
            <Input.TextArea rows={2} placeholder={t("seller.notesPlaceholder")} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
