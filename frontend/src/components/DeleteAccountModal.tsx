import { useState } from "react";
import { Modal, Input, Typography, message } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { deleteAccount } from "../api/auth";

const { Text } = Typography;

interface Props {
  open: boolean;
  onCancel: () => void;
}

export default function DeleteAccountModal({ open, onCancel }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!password) return;
    setLoading(true);
    try {
      await deleteAccount(password);
      message.success(t("deleteAccount.accountDeleted"));
      logout();
      navigate("/login");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { response?: { data?: { error?: string } } })?.response?.data
              ?.error || t("deleteAccount.failed");
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setPassword("");
    onCancel();
  };

  return (
    <Modal
      title={t("deleteAccount.title")}
      open={open}
      onCancel={handleCancel}
      onOk={handleDelete}
      okText={t("deleteAccount.confirmButton")}
      okButtonProps={{ danger: true, loading, disabled: !password }}
      cancelText={t("common.cancel")}
    >
      <Text type="danger" style={{ display: "block", marginBottom: 16 }}>
        {t("deleteAccount.warning")}
      </Text>
      <Input.Password
        placeholder={t("deleteAccount.enterPassword")}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onPressEnter={handleDelete}
      />
    </Modal>
  );
}
