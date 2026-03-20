import { Descriptions, Tag } from "antd";
import { useTranslation } from "react-i18next";
import type { Checklist } from "../types";

interface ChecklistViewProps {
  checklist: Checklist;
  viewerRole: "ADMIN" | "BUYER" | "SELLER";
}

export default function ChecklistView({ checklist, viewerRole }: ChecklistViewProps) {
  const { t } = useTranslation();

  const statusTag = (status: string) => {
    if (status === "DISPUTED") return <Tag color="error">{t("status.DISPUTED")}</Tag>;
    if (status === "AGREED") return <Tag color="success">{t("status.AGREED")}</Tag>;
    return <Tag>{t("status.PENDING")}</Tag>;
  };

  const buyerInfoDisplay =
    viewerRole === "SELLER"
      ? checklist.companyInfoBuyer
        ? t("checklist.provided")
        : t("checklist.notYetProvided")
      : checklist.companyInfoBuyer || "-";

  const sellerInfoDisplay =
    viewerRole === "BUYER"
      ? checklist.companyInfoSeller
        ? t("checklist.provided")
        : t("checklist.notYetProvided")
      : checklist.companyInfoSeller || "-";

  return (
    <Descriptions column={1} bordered size="small">
      <Descriptions.Item label={t("admin.paymentMethod")}>
        {checklist.paymentMethod || "-"}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.paymentStatus")}>
        {statusTag(checklist.paymentStatus)}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.shippingPayment")}>
        {checklist.shippingPayment || "-"}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.shippingStatus")}>
        {statusTag(checklist.shippingStatus)}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.companyInfoBuyer")}>
        {buyerInfoDisplay}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.companyInfoSeller")}>
        {sellerInfoDisplay}
      </Descriptions.Item>
      <Descriptions.Item label={t("admin.risksChallenges")}>
        {checklist.risksChallenges || "-"}
      </Descriptions.Item>
      {viewerRole === "ADMIN" && (
        <Descriptions.Item label={t("admin.adminNotes")}>
          {checklist.adminNotes || "-"}
        </Descriptions.Item>
      )}
    </Descriptions>
  );
}
