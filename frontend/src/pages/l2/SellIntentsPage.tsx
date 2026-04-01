import { useEffect, useState, useCallback } from "react";
import {
  Typography,
  Table,
  Tag,
  Button,
  Space,
  Popconfirm,
  Modal,
  Form,
  Input,
  Select,
  Tooltip,
  message,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import {
  getL2SellIntents,
  createL2SellIntent,
  updateL2SellIntent,
  deleteL2SellIntent,
  getL2Members,
} from "../../api/l2";
import type { SellIntent, User } from "../../types";

const { Title } = Typography;

const statusColor: Record<string, string> = {
  PENDING: "default",
  MATCHED: "blue",
  CANCELLED: "error",
};

export default function L2SellIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<SellIntent[]>([]);
  const [sellers, setSellers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [createLoading, setCreateLoading] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editLoading, setEditLoading] = useState(false);
  const [editingIntent, setEditingIntent] = useState<SellIntent | null>(null);

  const load = useCallback(async () => {
    try {
      const [i, m] = await Promise.all([getL2SellIntents(), getL2Members()]);
      setIntents(i);
      setSellers(m.filter((u) => u.role === "SELLER"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields();
      setCreateLoading(true);
      await createL2SellIntent(values);
      message.success(t("l2.intentCreated"));
      setCreateOpen(false);
      createForm.resetFields();
      load();
    } catch {
      message.error(t("l2.intentCreateFailed"));
    } finally {
      setCreateLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!editingIntent) return;
    try {
      const values = await editForm.validateFields();
      setEditLoading(true);
      await updateL2SellIntent(editingIntent.id, values);
      message.success(t("l2.intentUpdated"));
      setEditOpen(false);
      setEditingIntent(null);
      load();
    } catch {
      message.error(t("l2.intentUpdateFailed"));
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteL2SellIntent(id);
      message.success(t("l2.intentDeleted"));
      load();
    } catch {
      message.error(t("l2.intentDeleteFailed"));
    }
  };

  const openEdit = (intent: SellIntent) => {
    setEditingIntent(intent);
    editForm.setFieldsValue({
      product: intent.product,
      capacity: intent.capacity,
      priceRange: intent.priceRange,
      shippingCapability: intent.shippingCapability || "",
      notes: intent.notes || "",
    });
    setEditOpen(true);
  };

  const columns = [
    {
      title: t("common.name"),
      key: "member",
      render: (_: unknown, r: SellIntent) => r.seller?.name || "-",
    },
    {
      title: t("admin.company"),
      key: "company",
      render: (_: unknown, r: SellIntent) => r.seller?.companyName || "-",
    },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("seller.capacity"), dataIndex: "capacity", key: "capacity" },
    { title: t("seller.priceRange"), dataIndex: "priceRange", key: "priceRange" },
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
    {
      title: t("common.actions"),
      key: "actions",
      render: (_: unknown, record: SellIntent) => {
        if (record.status !== "PENDING") {
          return (
            <Tooltip title={t("l2.cannotModifyMatched")}>
              <Tag color="blue">{t(`status.${record.status}`)}</Tag>
            </Tooltip>
          );
        }
        return (
          <Space>
            <Button size="small" onClick={() => openEdit(record)}>
              {t("common.edit")}
            </Button>
            <Popconfirm title={t("deleteIntent.confirm")} onConfirm={() => handleDelete(record.id)}>
              <Button size="small" danger>{t("common.delete")}</Button>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("l2.sellIntents")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          {t("l2.createSellIntent")}
        </Button>
      </div>

      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} />

      {/* Create Modal */}
      <Modal
        title={t("l2.createSellIntent")}
        open={createOpen}
        onCancel={() => { setCreateOpen(false); createForm.resetFields(); }}
        onOk={handleCreate}
        confirmLoading={createLoading}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item name="sellerId" label={t("l2.onBehalfOf")} rules={[{ required: true }]}>
            <Select placeholder={t("l2.selectSeller")}>
              {sellers.map((s) => (
                <Select.Option key={s.id} value={s.id}>
                  {s.name} {s.companyName ? `(${s.companyName})` : ""}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true }]}>
            <Input placeholder={t("seller.productPlaceholder")} />
          </Form.Item>
          <Form.Item name="capacity" label={t("seller.capacity")} rules={[{ required: true }]}>
            <Input placeholder={t("seller.capacityPlaceholder")} />
          </Form.Item>
          <Form.Item name="priceRange" label={t("seller.priceRange")} rules={[{ required: true }]}>
            <Input placeholder={t("seller.priceRangePlaceholder")} />
          </Form.Item>
          <Form.Item name="shippingCapability" label={t("seller.shippingCapability")}>
            <Input placeholder={t("seller.shippingPlaceholder")} />
          </Form.Item>
          <Form.Item name="notes" label={t("seller.notes")}>
            <Input.TextArea placeholder={t("seller.notesPlaceholder")} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        title={t("l2.editIntent")}
        open={editOpen}
        onCancel={() => { setEditOpen(false); setEditingIntent(null); }}
        onOk={handleEdit}
        confirmLoading={editLoading}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="capacity" label={t("seller.capacity")} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="priceRange" label={t("seller.priceRange")} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="shippingCapability" label={t("seller.shippingCapability")}>
            <Input />
          </Form.Item>
          <Form.Item name="notes" label={t("seller.notes")}>
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
