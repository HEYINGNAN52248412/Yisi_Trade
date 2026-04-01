import { useEffect, useState } from "react";
import { Typography, Table, Tag, Spin, Tabs } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { getL1Downstream } from "../../api/l1";
import TradeCreditBadge from "../../components/TradeCreditBadge";
import type { L1Downstream, L1DownstreamL2Group, L1DownstreamMember } from "../../api/l1";

const { Title } = Typography;

const ROLE_COLOR: Record<string, string> = {
  BUYER: "blue",
  SELLER: "orange",
};

export default function L1DownstreamPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<L1Downstream>({ l2Groups: [], directMembers: [] });

  useEffect(() => {
    getL1Downstream()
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

  const memberColumns: ColumnsType<L1DownstreamMember> = [
    { title: t("common.name"), dataIndex: "name", key: "name" },
    { title: t("admin.company"), dataIndex: "companyName", key: "companyName", render: (v: string | null) => v || "-" },
    {
      title: t("common.role"),
      dataIndex: "role",
      key: "role",
      render: (role: string) => <Tag color={ROLE_COLOR[role] || "default"}>{t(`role.${role}`)}</Tag>,
    },
    {
      title: t("l1.tradeCredits"),
      dataIndex: "tradeCredits",
      key: "tradeCredits",
      render: (count: number) => <TradeCreditBadge count={count} />,
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "ACTIVE" ? "success" : "default"}>{t(`status.${status}`)}</Tag>
      ),
    },
  ];

  const l2Columns: ColumnsType<L1DownstreamL2Group> = [
    { title: t("common.name"), dataIndex: "name", key: "name" },
    { title: t("admin.company"), dataIndex: "companyName", key: "companyName", render: (v: string | null) => v || "-" },
    {
      title: t("l1.memberCount"),
      key: "memberCount",
      render: (_: unknown, record: L1DownstreamL2Group) => record.members.length,
    },
    {
      title: t("l1.tradeCredits"),
      dataIndex: "tradeCredits",
      key: "tradeCredits",
      render: (count: number) => <TradeCreditBadge count={count} />,
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "ACTIVE" ? "success" : "default"}>{t(`status.${status}`)}</Tag>
      ),
    },
    {
      title: t("common.created"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  const directMemberColumns: ColumnsType<L1DownstreamMember & { createdAt: string }> = [
    { title: t("common.name"), dataIndex: "name", key: "name" },
    { title: t("admin.company"), dataIndex: "companyName", key: "companyName", render: (v: string | null) => v || "-" },
    {
      title: t("common.role"),
      dataIndex: "role",
      key: "role",
      render: (role: string) => <Tag color={ROLE_COLOR[role] || "default"}>{t(`role.${role}`)}</Tag>,
    },
    {
      title: t("l1.tradeCredits"),
      dataIndex: "tradeCredits",
      key: "tradeCredits",
      render: (count: number) => <TradeCreditBadge count={count} />,
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "ACTIVE" ? "success" : "default"}>{t(`status.${status}`)}</Tag>
      ),
    },
    {
      title: t("common.created"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <Title level={2}>{t("l1.downstream")}</Title>

      <Tabs
        items={[
          {
            key: "l2",
            label: `${t("l1.l2Groups")} (${data.l2Groups.length})`,
            children: (
              <Table
                columns={l2Columns}
                dataSource={data.l2Groups}
                rowKey="id"
                expandable={{
                  expandedRowRender: (record) => (
                    <Table
                      columns={memberColumns}
                      dataSource={record.members}
                      rowKey="id"
                      pagination={false}
                      size="small"
                    />
                  ),
                  rowExpandable: (record) => record.members.length > 0,
                }}
                pagination={false}
              />
            ),
          },
          {
            key: "direct",
            label: `${t("l1.directMembers")} (${data.directMembers.length})`,
            children: data.directMembers.length === 0 ? (
              <div style={{ color: "#8c8c8c", padding: 24 }}>{t("l1.noDirectMembers")}</div>
            ) : (
              <Table
                columns={directMemberColumns}
                dataSource={data.directMembers}
                rowKey="id"
                pagination={false}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
