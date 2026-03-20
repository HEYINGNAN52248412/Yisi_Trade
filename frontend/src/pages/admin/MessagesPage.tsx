import { useEffect, useState, useCallback } from "react";
import { Card, List, Badge, Input, Button, Select, Space, Typography, Spin, Empty, message } from "antd";
import { SendOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getMessages, sendMessage } from "../../api/messages";
import { getUsers } from "../../api/users";
import type { Conversation, User } from "../../types";

const { Title, Text } = Typography;

export default function AdminMessagesPage() {
  const { t } = useTranslation();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [composeRecipient, setComposeRecipient] = useState<string | undefined>();
  const [composeMsg, setComposeMsg] = useState("");

  const load = useCallback(async () => {
    try { const [c, u] = await Promise.all([getMessages(), getUsers()]); setConversations(c); setUsers(u.filter((x) => x.role !== "ADMIN")); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const selectedConvo = conversations.find((c) => c.partnerId === selectedPartner);

  const handleSend = async () => {
    if (!newMsg.trim() || !selectedPartner) return;
    setSending(true);
    try { await sendMessage({ recipientId: selectedPartner, content: newMsg }); setNewMsg(""); message.success(t("messages.sent")); load(); }
    catch { message.error(t("messages.sendFailed")); } finally { setSending(false); }
  };

  const handleCompose = async () => {
    if (!composeMsg.trim() || !composeRecipient) return;
    setSending(true);
    try { await sendMessage({ recipientId: composeRecipient, content: composeMsg }); setComposeMsg(""); setComposeRecipient(undefined); message.success(t("messages.sent")); load(); }
    catch { message.error(t("messages.sendFailed")); } finally { setSending(false); }
  };

  if (loading) return <div style={{ textAlign: "center", padding: 64 }}><Spin size="large" /></div>;

  return (
    <div>
      <Title level={2}>{t("admin.messagesTitle")}</Title>
      <Card size="small" style={{ marginBottom: 16 }} title={t("admin.newMessage")}>
        <Space.Compact style={{ width: "100%" }}>
          <Select style={{ width: 240 }} placeholder={t("admin.selectRecipient")} value={composeRecipient} onChange={setComposeRecipient} showSearch optionFilterProp="label"
            options={users.map((u) => ({ value: u.id, label: `${u.name} (${u.role})` }))} />
          <Input placeholder={t("admin.typeMessage")} value={composeMsg} onChange={(e) => setComposeMsg(e.target.value)} onPressEnter={handleCompose} />
          <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleCompose} />
        </Space.Compact>
      </Card>
      <div style={{ display: "flex", gap: 16 }}>
        <Card style={{ width: 300, flexShrink: 0 }} styles={{ body: { padding: 0 } }} title={t("admin.conversations")}>
          {conversations.length === 0 ? <Empty description={t("admin.noConversations")} style={{ padding: 24 }} /> : (
            <List dataSource={conversations} renderItem={(c) => (
              <List.Item onClick={() => setSelectedPartner(c.partnerId)} style={{ cursor: "pointer", padding: "12px 16px", background: selectedPartner === c.partnerId ? "#e6f7ff" : "transparent" }}>
                <List.Item.Meta title={<Badge count={c.unreadCount} offset={[12, 0]}><Text strong>{c.partnerName}</Text></Badge>} description={c.partnerEmail} />
              </List.Item>
            )} />
          )}
        </Card>
        <Card style={{ flex: 1 }} title={selectedConvo ? t("admin.chatWith", { name: selectedConvo.partnerName }) : t("admin.selectConversation")}>
          {selectedConvo ? (
            <div>
              <div style={{ maxHeight: 500, overflowY: "auto", marginBottom: 12 }}>
                <List dataSource={selectedConvo.messages} renderItem={(m) => (
                  <List.Item style={{ justifyContent: m.sender.role === "ADMIN" ? "flex-end" : "flex-start" }}>
                    <div style={{ maxWidth: "70%", padding: "8px 12px", borderRadius: 8, background: m.sender.role === "ADMIN" ? "#e6f7ff" : "#f5f5f5" }}>
                      <Text strong style={{ fontSize: 12 }}>{m.sender.name}</Text>
                      <div>{m.content}</div>
                      <Text type="secondary" style={{ fontSize: 11 }}>{new Date(m.createdAt).toLocaleString()}</Text>
                    </div>
                  </List.Item>
                )} />
              </div>
              <Space.Compact style={{ width: "100%" }}>
                <Input placeholder={t("admin.typeMessage")} value={newMsg} onChange={(e) => setNewMsg(e.target.value)} onPressEnter={handleSend} />
                <Button type="primary" icon={<SendOutlined />} loading={sending} onClick={handleSend} />
              </Space.Compact>
            </div>
          ) : <Empty description={t("admin.selectConversation")} />}
        </Card>
      </div>
    </div>
  );
}
