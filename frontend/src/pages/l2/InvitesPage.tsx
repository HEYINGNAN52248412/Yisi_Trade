import { useEffect, useState, useCallback } from "react";
import {
  Typography,
  Table,
  Tag,
  Button,
  Modal,
  Select,
  DatePicker,
  Space,
  Input,
  message,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getInvites, createInvite } from "../../api/invites";
import type { Invite, Role } from "../../types";
import dayjs from "dayjs";

const { Title } = Typography;

const statusColor: Record<string, string> = {
  PENDING: "default",
  USED: "success",
  EXPIRED: "error",
};

export default function L2InvitesPage() {
  const { t } = useTranslation();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<Role>("BUYER");
  const [inviteExpiry, setInviteExpiry] = useState<dayjs.Dayjs | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      setInvites(await getInvites());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    setCreateLoading(true);
    try {
      const invite = await createInvite({
        role: inviteRole,
        expiresAt: inviteExpiry ? inviteExpiry.toISOString() : undefined,
      });
      setInviteLink(invite.shareableLink || null);
      message.success(t("admin.inviteCreated"));
      load();
    } catch {
      message.error(t("admin.inviteCreateFailed"));
    } finally {
      setCreateLoading(false);
    }
  };

  const handleClose = () => {
    setCreateOpen(false);
    setInviteLink(null);
    setInviteRole("BUYER");
    setInviteExpiry(null);
  };

  const columns = [
    { title: "Code", dataIndex: "code", key: "code" },
    {
      title: t("common.role"),
      dataIndex: "role",
      key: "role",
      render: (role: string) => <Tag>{t(`role.${role}`)}</Tag>,
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={statusColor[status]}>{t(`status.${status}`)}</Tag>
      ),
    },
    {
      title: t("admin.usersTitle"),
      key: "usedBy",
      render: (_: unknown, r: Invite) => r.usedBy?.name || "-",
    },
    {
      title: t("common.created"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
    {
      title: t("l2.inviteLink"),
      key: "link",
      render: (_: unknown, r: Invite) => {
        if (r.status !== "PENDING" || !r.shareableLink) return "-";
        return (
          <Button
            size="small"
            onClick={() => {
              navigator.clipboard.writeText(r.shareableLink!);
              message.success(t("l2.copied"));
            }}
          >
            {t("l2.copyLink")}
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("l2.invites")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          {t("admin.createInvite")}
        </Button>
      </div>

      <Table columns={columns} dataSource={invites} rowKey="id" loading={loading} />

      <Modal
        title={t("admin.createInvite")}
        open={createOpen}
        onCancel={handleClose}
        footer={
          inviteLink
            ? [<Button key="close" onClick={handleClose}>{t("common.close")}</Button>]
            : [
                <Button key="cancel" onClick={handleClose}>{t("common.cancel")}</Button>,
                <Button key="create" type="primary" loading={createLoading} onClick={handleCreate}>
                  {t("admin.generate")}
                </Button>,
              ]
        }
      >
        {inviteLink ? (
          <div>
            <p>{t("admin.inviteLinkCreated")}</p>
            <Input.TextArea value={inviteLink} readOnly rows={2} />
            <Button
              style={{ marginTop: 8 }}
              onClick={() => { navigator.clipboard.writeText(inviteLink); message.success(t("l2.copied")); }}
            >
              {t("l2.copyLink")}
            </Button>
          </div>
        ) : (
          <Space direction="vertical" style={{ width: "100%" }}>
            <div>
              <label>{t("common.role")}</label>
              <Select
                value={inviteRole}
                onChange={setInviteRole}
                style={{ width: "100%", marginTop: 4 }}
                options={[
                  { value: "BUYER", label: t("role.BUYER") },
                  { value: "SELLER", label: t("role.SELLER") },
                ]}
              />
            </div>
            <div>
              <label>{t("admin.expiresAt")}</label>
              <DatePicker
                value={inviteExpiry}
                onChange={setInviteExpiry}
                style={{ width: "100%", marginTop: 4 }}
                showTime
              />
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
}
