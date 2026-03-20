import { useState } from "react";
import { Alert, Button, message } from "antd";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import { resendVerificationEmail } from "../api/auth";

export default function EmailVerificationBanner() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [sending, setSending] = useState(false);

  if (!user || user.emailVerified) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerificationEmail();
      message.success(t("emailBanner.resendSuccess"));
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : t("emailBanner.resendFailed");
      message.error(msg || t("emailBanner.resendFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Alert
      type="warning"
      showIcon
      style={{ marginBottom: 16 }}
      message={
        <span>
          {t("emailBanner.message")}{" "}
          <Button type="link" size="small" loading={sending} onClick={handleResend} style={{ padding: 0 }}>
            {t("emailBanner.resend")}
          </Button>
        </span>
      }
    />
  );
}
