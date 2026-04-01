import { useEffect, useState } from "react";
import { Typography, Table, Tag, Statistic, Space, Spin, Card } from "antd";
import type { ColumnsType } from "antd/es/table";
import { TrophyOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getMyCredits } from "../../api/credits";
import type { CreditsResponse, CreditItem } from "../../api/credits";

const { Title, Text } = Typography;

const CREDIT_COLOR: Record<string, string> = {
  DIRECT: "blue",
  L2_GROUP: "cyan",
  L1_REFERRER: "purple",
};

export default function L1TradeCreditsPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CreditsResponse | null>(null);

  useEffect(() => {
    getMyCredits()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 64 }}>
        <Spin size="large" />
      </div>
    );
  }

  const columns: ColumnsType<CreditItem> = [
    { title: t("admin.product"), dataIndex: ["order", "product"], key: "product" },
    {
      title: t("tradeCredits.creditType.DIRECT"),
      dataIndex: "creditType",
      key: "creditType",
      render: (type: string) => (
        <Tag color={CREDIT_COLOR[type]}>{t(`tradeCredits.creditType.${type}`)}</Tag>
      ),
    },
    {
      title: t("common.date"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <Title level={2}>{t("l1.tradeCredits")}</Title>

      <Card style={{ marginBottom: 24 }}>
        <Statistic
          title={t("tradeCredits.totalCredits")}
          value={data?.totalCredits ?? 0}
          prefix={<TrophyOutlined />}
          valueStyle={{ color: "#faad14", fontSize: 36 }}
          style={{ marginBottom: 16 }}
        />
        <Space size="large" wrap>
          {(data?.directCredits ?? 0) > 0 && (
            <Text>{t("tradeCredits.directCredits")}: {data!.directCredits}</Text>
          )}
          {(data?.l2Credits ?? 0) > 0 && (
            <Text>{t("tradeCredits.groupCredits")}: {data!.l2Credits}</Text>
          )}
          {(data?.l1Credits ?? 0) > 0 && (
            <Text>{t("tradeCredits.referrerCredits")}: {data!.l1Credits}</Text>
          )}
        </Space>
      </Card>

      {data && data.credits.length > 0 ? (
        <Table columns={columns} dataSource={data.credits} rowKey="id" pagination={{ pageSize: 20 }} />
      ) : (
        <div style={{ color: "#8c8c8c", textAlign: "center", padding: 48 }}>
          {t("tradeCredits.noCreditsYet")}
        </div>
      )}
    </div>
  );
}
