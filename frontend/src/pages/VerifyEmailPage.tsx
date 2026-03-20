import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Card, Typography, Spin, Result, Button } from "antd";
import { useTranslation } from "react-i18next";
import { verifyEmail } from "../api/auth";
import LanguageSwitcher from "../components/LanguageSwitcher";

const { Title } = Typography;

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg(t("verify.invalidToken"));
      return;
    }

    verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        setErrorMsg(
          err?.response?.data?.error || t("verify.invalidToken")
        );
      });
  }, [token, t]);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f0f2f5" }}>
      <Card style={{ width: 480 }}>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <LanguageSwitcher />
        </div>
        <Title level={3} style={{ textAlign: "center" }}>{t("verify.title")}</Title>
        {status === "loading" && (
          <div style={{ textAlign: "center", padding: 32 }}>
            <Spin size="large" />
            <p style={{ marginTop: 16 }}>{t("verify.verifying")}</p>
          </div>
        )}
        {status === "success" && (
          <Result
            status="success"
            title={t("verify.success")}
            extra={
              <Link to="/login">
                <Button type="primary">{t("verify.goToLogin")}</Button>
              </Link>
            }
          />
        )}
        {status === "error" && (
          <Result
            status="error"
            title={t("verify.error")}
            subTitle={errorMsg}
            extra={
              <Link to="/login">
                <Button type="primary">{t("verify.goToLogin")}</Button>
              </Link>
            }
          />
        )}
      </Card>
    </div>
  );
}
