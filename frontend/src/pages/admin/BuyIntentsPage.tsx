import { useEffect, useState } from "react";
import { Table, Tag, Drawer, Descriptions, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getBuyIntents } from "../../api/intents";
import type { BuyIntent } from "../../types";

const { Title } = Typography;

export default function AdminBuyIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<BuyIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<BuyIntent | null>(null);

  useEffect(() => { getBuyIntents().then(setIntents).finally(() => setLoading(false)); }, []);

  const columns: ColumnsType<BuyIntent> = [
    { title: t("admin.buyer"), key: "buyer", render: (_, r) => r.buyer?.name || "-" },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("buyer.quantity"), dataIndex: "quantity", key: "quantity" },
    { title: t("buyer.budgetRange"), dataIndex: "budgetRange", key: "budgetRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
  ];

  return (
    <div>
      <Title level={2}>{t("admin.buyIntentsTitle")}</Title>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => setSelected(r), style: { cursor: "pointer" } })} />
      <Drawer title={t("admin.buyIntentDetails")} open={!!selected} onClose={() => setSelected(null)} width={480}>
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t("admin.buyer")}>{selected.buyer?.name}</Descriptions.Item>
            <Descriptions.Item label={t("admin.company")}>{selected.buyer?.companyName || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("admin.product")}>{selected.product}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.quantity")}>{selected.quantity}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.budgetRange")}>{selected.budgetRange}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.deliveryRequirements")}>{selected.deliveryRequirements || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("buyer.notes")}>{selected.notes || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("common.status")}><Tag color={selected.status === "PENDING" ? "blue" : selected.status === "MATCHED" ? "green" : "red"}>{t(`status.${selected.status}`)}</Tag></Descriptions.Item>
            <Descriptions.Item label={t("common.created")}>{new Date(selected.createdAt).toLocaleString()}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
