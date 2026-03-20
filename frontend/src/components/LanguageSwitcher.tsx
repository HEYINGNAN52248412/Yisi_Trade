import { Segmented } from "antd";
import { useTranslation } from "react-i18next";
import client from "../api/client";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const handleChange = (value: string | number) => {
    const lang = value as string;
    i18n.changeLanguage(lang);
    localStorage.setItem("lang", lang);
    client.patch("/auth/me", { languagePreference: lang }).catch(() => {});
  };

  return (
    <Segmented
      size="small"
      value={i18n.language}
      options={[
        { label: "EN", value: "en" },
        { label: "中文", value: "zh" },
      ]}
      onChange={handleChange}
    />
  );
}
