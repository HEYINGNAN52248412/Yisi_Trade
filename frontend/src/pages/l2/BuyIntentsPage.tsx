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
  getL2BuyIntents,
  createL2BuyIntent,
  updateL2BuyIntent,
  deleteL2BuyIntent,
  getL2Members,
} from "../../api/l2";
import type { BuyIntent, User } from "../../types";

const { Title } = Typography;

const statusColor: Record<string, string> = {
  PENDING: "default",
  MATCHED: "blue",
  CANCELLED: "error",
};

export default function L2BuyIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<BuyIntent[]>([]);
  const [buyers, setBuyers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [createLoading, setCreateLoading] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [editLoading, setEditLoading] = useState(false);
  const [editingIntent, setEditingIntent] = useState<BuyIntent | null>(null);

  const load = useCallback(async () => {
    try {
      const [i, m] = await Promise.all([getL2BuyIntents(), getL2Members()]);
      setIntents(i);
      setBuyers(m.filter((u) => u.role === "BUYER"));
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
      await createL2BuyIntent(values);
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
      await updateL2BuyIntent(editingIntent.id, values);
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
      await deleteL2BuyIntent(id);
      message.success(t("l2.intentDeleted"));
      load();
    } catch {
      message.error(t("l2.intentDeleteFailed"));
    }
  };

  const openEdit = (intent: BuyIntent) => {
    setEditingIntent(intent);
    editForm.setFieldsValue({
      product: intent.product,
      quantity: intent.quantity,
      budgetRange: intent.budgetRange,
      deliveryRequirements: intent.deliveryRequirements || "",
      notes: intent.notes || "",
    });
    setEditOpen(true);
  };

  const columns = [
    {
      title: t("common.name"),
      key: "member",
      render: (_: unknown, r: BuyIntent) => r.buyer?.name || "-",
    },
    {
      title: t("admin.company"),
      key: "company",
      render: (_: unknown, r: BuyIntent) => r.buyer?.companyName || "-",
    },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("buyer.quantity"), dataIndex: "quantity", key: "quantity" },
    { title: t("buyer.budgetRange"), dataIndex: "budgetRange", key: "budgetRange" },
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
      render: (_: unknown, record: BuyIntent) => {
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
        <Title level={2} style={{ margin: 0 }}>{t("l2.buyIntents")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          {t("l2.createBuyIntent")}
        </Button>
      </div>

      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} />

      {/* Create Modal */}
      <Modal
        title={t("l2.createBuyIntent")}
        open={createOpen}
        onCancel={() => { setCreateOpen(false); createForm.resetFields(); }}
        onOk={handleCreate}
        confirmLoading={createLoading}
      >
        <Form form={createForm} layout="vertical">
          <Form.Item name="buyerId" label={t("l2.onBehalfOf")} rules={[{ required: true }]}>
            <Select placeholder={t("l2.selectBuyer")}>
              {buyers.map((b) => (
                <Select.Option key={b.id} value={b.id}>
                  {b.name} {b.companyName ? `(${b.companyName})` : ""}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="product" label={t("admin.product")} rules={[{ required: true }]}>
            <Input placeholder={t("buyer.productPlaceholder")} />
          </Form.Item>
          <Form.Item name="quantity" label={t("buyer.quantity")} rules={[{ required: true }]}>
            <Input placeholder={t("buyer.quantityPlaceholder")} />
          </Form.Item>
          <Form.Item name="budgetRange" label={t("buyer.budgetRange")} rules={[{ required: true }]}>
            <Input placeholder={t("buyer.budgetRangePlaceholder")} />
          </Form.Item>
          <Form.Item name="deliveryRequirements" label={t("buyer.deliveryRequirements")}>
            <Input placeholder={t("buyer.deliveryPlaceholder")} />
          </Form.Item>
          <Form.Item name="notes" label={t("buyer.notes")}>
            <Input.TextArea placeholder={t("buyer.notesPlaceholder")} />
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
          <Form.Item name="quantity" label={t("buyer.quantity")} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="budgetRange" label={t("buyer.budgetRange")} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="deliveryRequirements" label={t("buyer.deliveryRequirements")}>
            <Input />
          </Form.Item>
          <Form.Item name="notes" label={t("buyer.notes")}>
            <Input.TextArea />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
