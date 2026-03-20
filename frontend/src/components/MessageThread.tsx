import { List, Input, Button, Space, Typography, Empty } from "antd";
import { SendOutlined } from "@ant-design/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MessageItem } from "../types";

const { Text } = Typography;
const { TextArea } = Input;

interface MessageThreadProps {
  messages: MessageItem[];
  currentUserId: string;
  onSend: (content: string) => Promise<void>;
  placeholder?: string;
}

export default function MessageThread({
  messages,
  currentUserId,
  onSend,
  placeholder,
}: MessageThreadProps) {
  const { t } = useTranslation();
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!content.trim()) return;
    setSending(true);
    try {
      await onSend(content);
      setContent("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div style={{ maxHeight: 400, overflowY: "auto", marginBottom: 12 }}>
        {messages.length === 0 ? (
          <Empty description={t("messages.noMessages")} />
        ) : (
          <List
            dataSource={messages}
            renderItem={(m) => {
              const isOwn = m.senderId === currentUserId;
              return (
                <List.Item style={{ justifyContent: isOwn ? "flex-end" : "flex-start" }}>
                  <div
                    style={{
                      maxWidth: "70%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      background: isOwn ? "#e6f7ff" : "#f5f5f5",
                    }}
                  >
                    <Text strong style={{ fontSize: 12 }}>{m.sender.name}</Text>
                    <div>{m.content}</div>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {new Date(m.createdAt).toLocaleString()}
                    </Text>
                  </div>
                </List.Item>
              );
            }}
          />
        )}
      </div>
      <Space.Compact style={{ width: "100%", display: "flex" }}>
        <TextArea
          rows={1}
          autoSize={{ minRows: 1, maxRows: 3 }}
          placeholder={placeholder || t("admin.typeMessage")}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          style={{ flex: 1 }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          loading={sending}
          onClick={handleSend}
          style={{ height: "auto" }}
        />
      </Space.Compact>
    </div>
  );
}
