import { Form, Input, Button, Card, Typography, message } from "antd";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LeftOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [form] = Form.useForm();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      await login(values.email, values.password);
      const user = useAuthStore.getState().user;
      if (user) {
        const dashboardMap: Record<string, string> = { ADMIN: "/admin", L1_REFERRER: "/l1", L2_GROUP: "/l2", BUYER: "/buyer", SELLER: "/seller" };
        navigate(dashboardMap[user.role] || "/login");
      }
    } catch (err: unknown) {
      const errorMsg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : t("auth.loginFailed");
      message.error(errorMsg || t("auth.loginFailed"));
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
        <Title level={3} style={{ textAlign: "center" }}>{t("auth.loginTitle")}</Title>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="email" label={t("common.email")} rules={[{ required: true, message: t("auth.emailRequired") }, { type: "email", message: t("auth.emailInvalid") }]}>
            <Input placeholder={t("auth.emailPlaceholder")} />
          </Form.Item>
          <Form.Item name="password" label={t("common.password")} rules={[{ required: true, message: t("auth.passwordRequired") }]}>
            <Input.Password placeholder={t("auth.passwordPlaceholder")} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>{t("common.login")}</Button>
          </Form.Item>
        </Form>
        <div style={{ textAlign: "center" }}>
          <Link to="/forgot-password">{t("auth.forgotPassword")}</Link>
        </div>
      </Card>
    </div>
  );
}
