import { useEffect, useState } from "react";
import { Typography, Table, Tag, Button, Modal, Select, DatePicker, Space, Input, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getInvites, createInvite } from "../../api/invites";
import type { Invite, Role } from "../../types";
import dayjs from "dayjs";

const { Title } = Typography;

const STATUS_COLOR: Record<string, string> = {
  PENDING: "processing",
  USED: "success",
  EXPIRED: "default",
};

export default function L1InvitesPage() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [invites, setInvites] = useState<Invite[]>([]);

  // Create invite modal
  const [modalOpen, setModalOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<Role>("L2_GROUP");
  const [inviteExpiry, setInviteExpiry] = useState<dayjs.Dayjs | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  const load = () => {
    setLoading(true);
    getInvites()
      .then(setInvites)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    setCreateLoading(true);
    try {
      const invite = await createInvite({
        role: inviteRole,
        expiresAt: inviteExpiry ? inviteExpiry.toISOString() : undefined,
      });
      setInviteLink(invite.shareableLink || invite.code);
      message.success(t("l1.inviteCreated"));
      load();
    } catch {
      message.error(t("l1.inviteCreateFailed"));
    } finally {
      setCreateLoading(false);
    }
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setInviteLink(null);
    setInviteRole("L2_GROUP");
    setInviteExpiry(null);
  };

  const columns: ColumnsType<Invite> = [
    { title: t("auth.inviteCode"), dataIndex: "code", key: "code", render: (code: string) => code.substring(0, 8) + "..." },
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
      render: (status: string) => <Tag color={STATUS_COLOR[status]}>{t(`status.${status}`)}</Tag>,
    },
    {
      title: t("admin.invitedBy"),
      key: "usedBy",
      render: (_: unknown, record: Invite) => record.usedBy?.name || "-",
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("l1.invites")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          {t("l1.createInvite")}
        </Button>
      </div>

      <Table columns={columns} dataSource={invites} rowKey="id" loading={loading} />

      <Modal
        title={t("l1.createInvite")}
        open={modalOpen}
        onCancel={handleCloseModal}
        footer={
          inviteLink
            ? [<Button key="close" onClick={handleCloseModal}>{t("common.close")}</Button>]
            : [
                <Button key="cancel" onClick={handleCloseModal}>{t("common.cancel")}</Button>,
                <Button key="create" type="primary" loading={createLoading} onClick={handleCreate}>
                  {t("admin.generate")}
                </Button>,
              ]
        }
      >
        {inviteLink ? (
          <div>
            <p>{t("l1.inviteLink")}</p>
            <Input.TextArea value={inviteLink} readOnly rows={2} />
            <Button
              style={{ marginTop: 8 }}
              onClick={() => { navigator.clipboard.writeText(inviteLink); message.success(t("l1.copied")); }}
            >
              {t("l1.copyLink")}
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
                  { value: "L2_GROUP", label: t("role.L2_GROUP") },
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
