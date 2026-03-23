import { useState } from "react";
import { Form, Input, Button, Card, Typography, message, Result } from "antd";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { forgotPassword } from "../api/auth";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LeftOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string }) => {
    setLoading(true);
    try {
      await forgotPassword(values.email);
      setSubmitted(true);
    } catch {
      message.error(t("forgotPassword.failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
      <Card style={{ width: 400 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Link to="/" style={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <LeftOutlined style={{ fontSize: 11 }} />{t("sidebar.backToHome")}
          </Link>
          <LanguageSwitcher />
        </div>
        <Title level={3} style={{ textAlign: "center" }}>{t("forgotPassword.title")}</Title>

        {submitted ? (
          <Result
            status="success"
            title={t("forgotPassword.sent")}
            subTitle={t("forgotPassword.checkInbox")}
            extra={
              <Link to="/login">
                <Button type="primary">{t("forgotPassword.backToLogin")}</Button>
              </Link>
            }
          />
        ) : (
          <>
            <Form form={form} layout="vertical" onFinish={onFinish}>
              <Form.Item
                name="email"
                label={t("common.email")}
                rules={[
                  { required: true, message: t("auth.emailRequired") },
                  { type: "email", message: t("auth.emailInvalid") },
                ]}
              >
                <Input placeholder={t("auth.emailPlaceholder")} />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" block loading={loading}>
                  {t("forgotPassword.submit")}
                </Button>
              </Form.Item>
            </Form>
            <div style={{ textAlign: "center" }}>
              <Link to="/login">{t("forgotPassword.backToLogin")}</Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
