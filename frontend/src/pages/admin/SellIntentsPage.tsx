import { useEffect, useState } from "react";
import { Table, Tag, Drawer, Descriptions, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getSellIntents } from "../../api/intents";
import type { SellIntent } from "../../types";

const { Title } = Typography;

export default function AdminSellIntentsPage() {
  const { t } = useTranslation();
  const [intents, setIntents] = useState<SellIntent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SellIntent | null>(null);

  useEffect(() => { getSellIntents().then(setIntents).finally(() => setLoading(false)); }, []);

  const columns: ColumnsType<SellIntent> = [
    { title: t("admin.seller"), key: "seller", render: (_, r) => r.seller?.name || "-" },
    { title: t("admin.product"), dataIndex: "product", key: "product" },
    { title: t("seller.capacity"), dataIndex: "capacity", key: "capacity" },
    { title: t("seller.priceRange"), dataIndex: "priceRange", key: "priceRange" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "PENDING" ? "blue" : s === "MATCHED" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("common.date"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
  ];

  return (
    <div>
      <Title level={2}>{t("admin.sellIntentsTitle")}</Title>
      <Table columns={columns} dataSource={intents} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => setSelected(r), style: { cursor: "pointer" } })} />
      <Drawer title={t("admin.sellIntentDetails")} open={!!selected} onClose={() => setSelected(null)} width={480}>
        {selected && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={t("admin.seller")}>{selected.seller?.name}</Descriptions.Item>
            <Descriptions.Item label={t("admin.company")}>{selected.seller?.companyName || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("admin.product")}>{selected.product}</Descriptions.Item>
            <Descriptions.Item label={t("seller.capacity")}>{selected.capacity}</Descriptions.Item>
            <Descriptions.Item label={t("seller.priceRange")}>{selected.priceRange}</Descriptions.Item>
            <Descriptions.Item label={t("seller.shippingCapability")}>{selected.shippingCapability || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("seller.notes")}>{selected.notes || "-"}</Descriptions.Item>
            <Descriptions.Item label={t("common.status")}><Tag color={selected.status === "PENDING" ? "blue" : selected.status === "MATCHED" ? "green" : "red"}>{t(`status.${selected.status}`)}</Tag></Descriptions.Item>
            <Descriptions.Item label={t("common.created")}>{new Date(selected.createdAt).toLocaleString()}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
