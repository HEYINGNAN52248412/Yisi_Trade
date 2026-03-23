import { Button } from "antd";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";
import {
  SafetyOutlined,
  GlobalOutlined,
  LockOutlined,
} from "@ant-design/icons";

const BRAND_COLOR = "#1a3a5c";

export default function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const features = [
    { icon: <SafetyOutlined style={{ fontSize: 32, color: BRAND_COLOR }} />, title: t("landing.secureTrading"), desc: t("landing.secureTradingDesc") },
    { icon: <GlobalOutlined style={{ fontSize: 32, color: BRAND_COLOR }} />, title: t("landing.globalNetwork"), desc: t("landing.globalNetworkDesc") },
    { icon: <LockOutlined style={{ fontSize: 32, color: BRAND_COLOR }} />, title: t("landing.infoProtection"), desc: t("landing.infoProtectionDesc") },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: "#fff",
          borderBottom: "1px solid #e8e8e8",
          padding: "0 32px",
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontSize: 20, fontWeight: 700, color: BRAND_COLOR, letterSpacing: 0.5 }}>
          {t("appName")}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <LanguageSwitcher />
          <Button type="primary" onClick={() => navigate("/login")}>
            {t("landing.login")}
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px 24px 40px",
          textAlign: "center",
          background: "#fafafa",
        }}
      >
        <h1 style={{ fontSize: 36, fontWeight: 700, color: BRAND_COLOR, margin: 0, maxWidth: 600 }}>
          {t("landing.title")}
        </h1>
        <p style={{ fontSize: 17, color: "#555", marginTop: 16, maxWidth: 560, lineHeight: 1.6 }}>
          {t("landing.subtitle")}
        </p>
        <Button
          type="primary"
          size="large"
          onClick={() => navigate("/login")}
          style={{ marginTop: 32 }}
        >
          {t("landing.login")}
        </Button>
      </section>

      {/* Feature cards */}
      <section style={{ padding: "48px 24px 64px", background: "#fff" }}>
        <div
          style={{
            maxWidth: 1000,
            margin: "0 auto",
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            justifyContent: "center",
          }}
        >
          {features.map((f) => (
            <div
              key={f.title}
              style={{
                flex: "1 1 280px",
                maxWidth: 320,
                border: "1px solid #e8e8e8",
                borderRadius: 8,
                padding: "32px 24px",
                textAlign: "center",
              }}
            >
              <div style={{ marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: "#222", margin: "0 0 8px" }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: "#666", margin: 0, lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          background: "#f5f5f5",
          padding: "20px 24px",
          textAlign: "center",
          fontSize: 13,
          color: "#999",
        }}
      >
        {t("landing.copyright")}
      </footer>
    </div>
  );
}
