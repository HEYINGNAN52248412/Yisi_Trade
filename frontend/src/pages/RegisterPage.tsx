import { Form, Input, Button, Card, Typography, message } from "antd";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../stores/authStore";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { LeftOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const register = useAuthStore((s) => s.register);
  const [form] = Form.useForm();
  const inviteCode = searchParams.get("code") || "";

  const onFinish = async (values: {
    inviteCode: string; email: string; password: string; name: string;
    companyName?: string; operationLocation?: string; businessSector?: string; companyWebsite?: string;
  }) => {
    try {
      await register(values);
      const user = useAuthStore.getState().user;
      if (user) {
        const dashboardMap: Record<string, string> = { ADMIN: "/admin", BUYER: "/buyer", SELLER: "/seller" };
        message.success(t("auth.registerSuccess"));
        navigate(dashboardMap[user.role] || "/login");
      }
    } catch (err: unknown) {
      const errorMsg =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : t("auth.registerFailed");
      message.error(errorMsg || t("auth.registerFailed"));
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
      <Card style={{ width: 480 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <Link to="/" style={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <LeftOutlined style={{ fontSize: 11 }} />{t("sidebar.backToHome")}
          </Link>
          <LanguageSwitcher />
        </div>
        <Title level={3} style={{ textAlign: "center" }}>{t("auth.registerTitle")}</Title>
        <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ inviteCode }}>
          <Form.Item name="inviteCode" label={t("auth.inviteCode")} rules={[{ required: true, message: t("auth.inviteCodeRequired") }]}>
            <Input placeholder="XXXXXXXX" disabled={!!inviteCode} />
          </Form.Item>
          <Form.Item name="email" label={t("common.email")} rules={[{ required: true, message: t("auth.emailRequired") }, { type: "email", message: t("auth.emailInvalid") }]}>
            <Input placeholder={t("auth.emailPlaceholder")} />
          </Form.Item>
          <Form.Item name="password" label={t("common.password")} rules={[{ required: true, message: t("auth.passwordRequired") }, { min: 6, message: t("auth.passwordMin") }]}>
            <Input.Password placeholder={t("auth.passwordPlaceholder")} />
          </Form.Item>
          <Form.Item name="name" label={t("common.name")} rules={[{ required: true, message: t("auth.nameRequired") }]}>
            <Input placeholder={t("auth.namePlaceholder")} />
          </Form.Item>
          <Form.Item name="companyName" label={t("auth.companyName")}>
            <Input placeholder={t("auth.companyNamePlaceholder")} />
          </Form.Item>
          <Form.Item name="operationLocation" label={t("auth.operationLocation")}>
            <Input placeholder={t("auth.operationLocationPlaceholder")} />
          </Form.Item>
          <Form.Item name="businessSector" label={t("auth.businessSector")}>
            <Input placeholder={t("auth.businessSectorPlaceholder")} />
          </Form.Item>
          <Form.Item name="companyWebsite" label={t("auth.companyWebsite")}>
            <Input placeholder={t("auth.companyWebsitePlaceholder")} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>{t("common.register")}</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
