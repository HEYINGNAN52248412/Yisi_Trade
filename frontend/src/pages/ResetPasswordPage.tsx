import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Form, Input, Button, Card, Typography, Result } from "antd";
import { useTranslation } from "react-i18next";
import { resetPasswordApi } from "../api/auth";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LeftOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [form] = Form.useForm();
  const [status, setStatus] = useState<"form" | "success" | "error">("form");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const onFinish = async (values: { newPassword: string }) => {
    if (!token) {
      setStatus("error");
      setErrorMsg(t("resetPassword.invalidToken"));
      return;
    }

    setLoading(true);
    try {
      await resetPasswordApi(token, values.newPassword);
      setStatus("success");
    } catch (err: unknown) {
      setStatus("error");
      const msg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : t("resetPassword.failed");
      setErrorMsg(msg || t("resetPassword.failed"));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
        <Card style={{ width: 400 }}>
          <div style={{ marginBottom: 8 }}>
            <Link to="/" style={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}>
              <LeftOutlined style={{ fontSize: 11 }} />{t("sidebar.backToHome")}
            </Link>
          </div>
          <Result
            status="error"
            title={t("resetPassword.invalidToken")}
            extra={
              <Link to="/forgot-password">
                <Button type="primary">{t("resetPassword.requestNew")}</Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
      <Card style={{ width: 400 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Link to="/" style={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <LeftOutlined style={{ fontSize: 11 }} />{t("sidebar.backToHome")}
          </Link>
          <LanguageSwitcher />
        </div>
        <Title level={3} style={{ textAlign: "center" }}>{t("resetPassword.title")}</Title>

        {status === "form" && (
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item
              name="newPassword"
              label={t("resetPassword.newPassword")}
              rules={[
                { required: true, message: t("auth.passwordRequired") },
                { min: 6, message: t("auth.passwordMin") },
              ]}
            >
              <Input.Password placeholder={t("resetPassword.newPasswordPlaceholder")} />
            </Form.Item>
            <Form.Item
              name="confirmPassword"
              label={t("resetPassword.confirmPassword")}
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: t("resetPassword.confirmPasswordRequired") },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error(t("resetPassword.passwordMismatch")));
                  },
                }),
              ]}
            >
              <Input.Password placeholder={t("resetPassword.confirmPasswordPlaceholder")} />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading}>
                {t("resetPassword.submit")}
              </Button>
            </Form.Item>
          </Form>
        )}

        {status === "success" && (
          <Result
            status="success"
            title={t("resetPassword.success")}
            extra={
              <Link to="/login">
                <Button type="primary">{t("resetPassword.goToLogin")}</Button>
              </Link>
            }
          />
        )}

        {status === "error" && (
          <Result
            status="error"
            title={t("resetPassword.error")}
            subTitle={errorMsg}
            extra={
              <Link to="/forgot-password">
                <Button type="primary">{t("resetPassword.requestNew")}</Button>
              </Link>
            }
          />
        )}
      </Card>
    </div>
  );
}
