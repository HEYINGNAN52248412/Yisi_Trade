import { useEffect, useState, useCallback } from "react";
import { Spin, Descriptions, Select, Form, Input, Button, Card, Tabs, List, Typography, message, Space, Tag, Popconfirm, Modal } from "antd";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeftOutlined, SendOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getOrder, updateOrderStatus, updateChecklist, unmatchOrder, deleteOrderApi } from "../../api/orders";
import { sendMessage } from "../../api/messages";
import type { Order, MessageItem } from "../../types";

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function AdminOrderDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [checklistForm] = Form.useForm();
  const [savingChecklist, setSavingChecklist] = useState(false);
  const [buyerMsg, setBuyerMsg] = useState("");
  const [sellerMsg, setSellerMsg] = useState("");
  const [sendingBuyer, setSendingBuyer] = useState(false);
  const [sendingSeller, setSendingSeller] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getOrder(id);
      setOrder(data);
      if (data.checklist) {
        checklistForm.setFieldsValue({
          paymentMethod: data.checklist.paymentMethod || "", paymentStatus: data.checklist.paymentStatus,
          shippingPayment: data.checklist.shippingPayment || "", shippingStatus: data.checklist.shippingStatus,
          companyInfoBuyer: data.checklist.companyInfoBuyer || "", companyInfoSeller: data.checklist.companyInfoSeller || "",
          risksChallenges: data.checklist.risksChallenges || "", adminNotes: data.checklist.adminNotes || "",
        });
      }
    } finally { setLoading(false); }
  }, [id, checklistForm]);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (status: string) => {
    if (!id) return;
    try { const updated = await updateOrderStatus(id, status); setOrder((p) => p ? { ...p, status: updated.status } : p); message.success(t("admin.statusUpdated")); }
    catch { message.error(t("admin.statusUpdateFailed")); }
  };

  const handleChecklistSave = async (values: Record<string, string>) => {
    if (!id) return;
    setSavingChecklist(true);
    try { await updateChecklist(id, values); message.success(t("admin.checklistSaved")); }
    catch { message.error(t("admin.checklistSaveFailed")); }
    finally { setSavingChecklist(false); }
  };

  const handleSendMessage = async (recipientId: string, content: string, setSending: (v: boolean) => void, clearInput: () => void) => {
    if (!content.trim() || !id) return;
    setSending(true);
    try { await sendMessage({ recipientId, content, orderId: id }); clearInput(); message.success(t("admin.messageSent")); load(); }
    catch { message.error(t("admin.messageSendFailed")); }
    finally { setSending(false); }
  };

  const handleUnmatch = async () => {
    if (!id) return;
    try {
      await unmatchOrder(id);
      message.success(t("admin.unmatchSuccess"));
      navigate("/admin/orders");
    } catch {
      message.error(t("admin.unmatchFailed"));
    }
  };

  const handleDeleteOrder = async (force?: boolean) => {
    if (!id) return;
    try {
      await deleteOrderApi(id, { confirm: true, force });
      message.success(t("deleteOrder.deleted"));
      navigate("/admin/orders");
    } catch {
      message.error(t("deleteOrder.failed"));
    }
  };

  const confirmDeleteOrder = () => {
    if (!order) return;
    const isActive = order.status === "IN_PROGRESS" || order.status === "MEETING_SCHEDULED";
    if (isActive) {
      Modal.confirm({
        title: t("deleteOrder.title"),
        content: t("deleteOrder.confirmForce"),
        okText: t("common.confirm"),
        okButtonProps: { danger: true },
        cancelText: t("common.cancel"),
        onOk: () => handleDeleteOrder(true),
      });
    } else {
      // MATCHED/COMPLETED/CANCELLED — handled via Popconfirm in JSX
      handleDeleteOrder();
    }
  };

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;
  if (!order) return <div>{t("admin.orderNotFound")}</div>;

  const buyerMessages = (order.messages || []).filter((m) => m.sender.role === "BUYER" || m.recipient.role === "BUYER");
  const sellerMessages = (order.messages || []).filter((m) => m.sender.role === "SELLER" || m.recipient.role === "SELLER");

  const paymentStatusOptions = [
    { value: "PENDING", label: t("status.PENDING") },
    { value: "AGREED", label: t("status.AGREED") },
    { value: "DISPUTED", label: t("status.DISPUTED") },
  ];

  const renderMessages = (msgs: MessageItem[]) => (
    <List dataSource={msgs} locale={{ emptyText: t("messages.noMessages") }} renderItem={(m) => (
      <List.Item style={{ justifyContent: m.sender.role === "ADMIN" ? "flex-end" : "flex-start" }}>
        <div style={{ maxWidth: "70%", padding: "8px 12px", borderRadius: 8, background: m.sender.role === "ADMIN" ? "#e6f7ff" : "#f5f5f5" }}>
          <Text strong style={{ fontSize: 12 }}>{m.sender.name}</Text>
          <div>{m.content}</div>
          <Text type="secondary" style={{ fontSize: 11 }}>{new Date(m.createdAt).toLocaleString()}</Text>
        </div>
      </List.Item>
    )} />
  );

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/admin/orders")}>{t("common.back")}</Button>
        <Title level={3} style={{ margin: 0 }}>{t("admin.orderID")} {order.id.slice(0, 8)}</Title>
        {order.status !== "COMPLETED" && order.status !== "CANCELLED" && (
          <Popconfirm title={t("admin.unmatchConfirm")} onConfirm={handleUnmatch} okText={t("common.confirm")} cancelText={t("common.cancel")}>
            <Button danger>{t("admin.unmatchOrder")}</Button>
          </Popconfirm>
        )}
        {(order.status === "IN_PROGRESS" || order.status === "MEETING_SCHEDULED") ? (
          <Button danger onClick={confirmDeleteOrder}>{t("deleteOrder.title")}</Button>
        ) : (
          <Popconfirm
            title={order.status === "MATCHED" ? t("deleteOrder.confirmMatched") : t("deleteOrder.confirmHistorical")}
            onConfirm={() => handleDeleteOrder()}
            okText={t("common.confirm")}
            cancelText={t("common.cancel")}
          >
            <Button danger>{t("deleteOrder.title")}</Button>
          </Popconfirm>
        )}
      </Space>

      <Card style={{ marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
          <Descriptions.Item label={t("common.status")}>
            <Select value={order.status} onChange={handleStatusChange} style={{ width: 200 }} options={[
              { value: "MATCHED", label: t("status.MATCHED") }, { value: "IN_PROGRESS", label: t("status.IN_PROGRESS") },
              { value: "MEETING_SCHEDULED", label: t("status.MEETING_SCHEDULED") }, { value: "COMPLETED", label: t("status.COMPLETED") },
              { value: "CANCELLED", label: t("status.CANCELLED") },
            ]} />
          </Descriptions.Item>
          <Descriptions.Item label={t("common.created")}>{new Date(order.createdAt).toLocaleString()}</Descriptions.Item>
          <Descriptions.Item label={t("admin.buyer")}>{order.buyer?.name} ({order.buyer?.companyName || "N/A"})</Descriptions.Item>
          <Descriptions.Item label={t("admin.seller")}>{order.seller?.name} ({order.seller?.companyName || "N/A"})</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={t("admin.checklist")} style={{ marginBottom: 16 }}>
        <Form form={checklistForm} layout="vertical" onFinish={handleChecklistSave}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <Form.Item name="paymentMethod" label={t("admin.paymentMethod")}><Input /></Form.Item>
            <Form.Item name="paymentStatus" label={t("admin.paymentStatus")}><Select options={paymentStatusOptions} /></Form.Item>
            <Form.Item name="shippingPayment" label={t("admin.shippingPayment")}><Input /></Form.Item>
            <Form.Item name="shippingStatus" label={t("admin.shippingStatus")}><Select options={paymentStatusOptions} /></Form.Item>
            <Form.Item name="companyInfoBuyer" label={t("admin.companyInfoBuyer")}><TextArea rows={2} /></Form.Item>
            <Form.Item name="companyInfoSeller" label={t("admin.companyInfoSeller")}><TextArea rows={2} /></Form.Item>
          </div>
          <Form.Item name="risksChallenges" label={t("admin.risksChallenges")}><TextArea rows={2} /></Form.Item>
          <Form.Item name="adminNotes" label={t("admin.adminNotes")}><TextArea rows={2} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={savingChecklist}>{t("common.save")}</Button>
          {order.checklist && (<span style={{ marginLeft: 12 }}>
            {order.checklist.paymentStatus === "DISPUTED" && <Tag color="error">{t("admin.paymentDisputed")}</Tag>}
            {order.checklist.shippingStatus === "DISPUTED" && <Tag color="error">{t("admin.shippingDisputed")}</Tag>}
          </span>)}
        </Form>
      </Card>

      <Card title={t("sidebar.messages")}>
        <Tabs items={[
          { key: "buyer", label: t("admin.messagesWith", { name: order.buyer?.name || t("admin.buyer") }), children: (
            <div>
              <div style={{ maxHeight: 400, overflowY: "auto", marginBottom: 12 }}>{renderMessages(buyerMessages)}</div>
              <Space.Compact style={{ width: "100%" }}>
                <Input placeholder={t("admin.typeMessageBuyer")} value={buyerMsg} onChange={(e) => setBuyerMsg(e.target.value)} onPressEnter={() => handleSendMessage(order.buyerId, buyerMsg, setSendingBuyer, () => setBuyerMsg(""))} />
                <Button type="primary" icon={<SendOutlined />} loading={sendingBuyer} onClick={() => handleSendMessage(order.buyerId, buyerMsg, setSendingBuyer, () => setBuyerMsg(""))} />
              </Space.Compact>
            </div>
          )},
          { key: "seller", label: t("admin.messagesWith", { name: order.seller?.name || t("admin.seller") }), children: (
            <div>
              <div style={{ maxHeight: 400, overflowY: "auto", marginBottom: 12 }}>{renderMessages(sellerMessages)}</div>
              <Space.Compact style={{ width: "100%" }}>
                <Input placeholder={t("admin.typeMessageSeller")} value={sellerMsg} onChange={(e) => setSellerMsg(e.target.value)} onPressEnter={() => handleSendMessage(order.sellerId, sellerMsg, setSendingSeller, () => setSellerMsg(""))} />
                <Button type="primary" icon={<SendOutlined />} loading={sendingSeller} onClick={() => handleSendMessage(order.sellerId, sellerMsg, setSendingSeller, () => setSellerMsg(""))} />
              </Space.Compact>
            </div>
          )},
        ]} />
      </Card>
    </div>
  );
}
