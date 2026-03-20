import { Steps, Alert } from "antd";
import { useTranslation } from "react-i18next";

const stages = ["MATCHED", "IN_PROGRESS", "MEETING_SCHEDULED", "COMPLETED"];

interface OrderStatusStepsProps {
  status: string;
}

export default function OrderStatusSteps({ status }: OrderStatusStepsProps) {
  const { t } = useTranslation();

  if (status === "CANCELLED") {
    return <Alert message={t("checklist.orderCancelled")} type="error" showIcon style={{ marginBottom: 16 }} />;
  }

  const current = stages.indexOf(status);

  return (
    <Steps
      current={current >= 0 ? current : 0}
      style={{ marginBottom: 24 }}
      items={stages.map((s) => ({ title: t(`status.${s}`) }))}
    />
  );
}
