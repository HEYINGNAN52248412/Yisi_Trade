import { useEffect, useState, useCallback } from "react";
import {
  Typography,
  Table,
  Tag,
  Button,
  Space,
  Popconfirm,
  Modal,
  Select,
  DatePicker,
  Drawer,
  Form,
  Input,
  Descriptions,
  Spin,
  message,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getL2Members, getL2Member, updateL2Member, deleteL2Member, getL2MemberCredits } from "../../api/l2";
import { createInvite } from "../../api/invites";
import TradeCreditBadge from "../../components/TradeCreditBadge";
import type { User, Role } from "../../types";
import dayjs from "dayjs";

const { Title } = Typography;

export default function L2MembersPage() {
  const { t } = useTranslation();
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Invite modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<Role>("BUYER");
  const [inviteExpiry, setInviteExpiry] = useState<dayjs.Dayjs | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);

  // Credits
  const [memberCredits, setMemberCredits] = useState<Record<string, number>>({});
  const [drawerCreditCount, setDrawerCreditCount] = useState(0);

  // Member detail drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<User | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm] = Form.useForm();

  const load = useCallback(async () => {
    try {
      const m = await getL2Members();
      setMembers(m);
      const creditsMap: Record<string, number> = {};
      const results = await Promise.all(
        m.map((member) => getL2MemberCredits(member.id).catch(() => ({ totalCredits: 0 })))
      );
      m.forEach((member, i) => { creditsMap[member.id] = results[i].totalCredits; });
      setMemberCredits(creditsMap);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleInvite = async () => {
    setInviteLoading(true);
    try {
      const invite = await createInvite({
        role: inviteRole,
        expiresAt: inviteExpiry ? inviteExpiry.toISOString() : undefined,
      });
      setInviteLink(invite.shareableLink || null);
      message.success(t("admin.inviteCreated"));
    } catch {
      message.error(t("admin.inviteCreateFailed"));
    } finally {
      setInviteLoading(false);
    }
  };

  const handleCloseInvite = () => {
    setInviteOpen(false);
    setInviteLink(null);
    setInviteRole("BUYER");
    setInviteExpiry(null);
  };

  const openDrawer = async (memberId: string) => {
    setDrawerOpen(true);
    setDrawerLoading(true);
    setEditing(false);
    setDrawerCreditCount(0);
    try {
      const [m, cs] = await Promise.all([
        getL2Member(memberId),
        getL2MemberCredits(memberId).catch(() => ({ totalCredits: 0 })),
      ]);
      setSelectedMember(m);
      setDrawerCreditCount(cs.totalCredits);
      editForm.setFieldsValue({
        name: m.name,
        companyName: m.companyName || "",
        operationLocation: m.operationLocation || "",
        businessSector: m.businessSector || "",
        companyWebsite: m.companyWebsite || "",
      });
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleSaveMember = async () => {
    if (!selectedMember) return;
    try {
      const values = await editForm.validateFields();
      const updated = await updateL2Member(selectedMember.id, values);
      setSelectedMember(updated);
      setEditing(false);
      message.success(t("l2.memberUpdated"));
      load();
    } catch {
      message.error(t("l2.memberUpdateFailed"));
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedMember) return;
    const newStatus = selectedMember.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    try {
      const updated = await updateL2Member(selectedMember.id, { status: newStatus });
      setSelectedMember(updated);
      message.success(t("l2.memberUpdated"));
      load();
    } catch {
      message.error(t("l2.memberUpdateFailed"));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteL2Member(id);
      message.success(t("l2.memberDeleted"));
      load();
    } catch {
      message.error(t("l2.memberDeleteFailed"));
    }
  };

  const columns = [
    { title: t("common.name"), dataIndex: "name", key: "name" },
    { title: t("common.email"), dataIndex: "email", key: "email" },
    {
      title: t("common.role"),
      dataIndex: "role",
      key: "role",
      render: (role: string) => (
        <Tag color={role === "BUYER" ? "blue" : "green"}>{t(`role.${role}`)}</Tag>
      ),
    },
    {
      title: t("admin.company"),
      dataIndex: "companyName",
      key: "companyName",
      render: (v: string | null) => v || "-",
    },
    {
      title: t("common.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "ACTIVE" ? "success" : "default"}>
          {t(`status.${status}`)}
        </Tag>
      ),
    },
    {
      title: t("l2.tradeCredits"),
      key: "tradeCredits",
      render: (_: unknown, record: User) => (
        <TradeCreditBadge count={memberCredits[record.id] ?? 0} />
      ),
    },
    {
      title: t("common.created"),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (d: string) => new Date(d).toLocaleDateString(),
    },
    {
      title: t("common.actions"),
      key: "actions",
      render: (_: unknown, record: User) => (
        <Space>
          <Button size="small" onClick={(e) => { e.stopPropagation(); openDrawer(record.id); }}>
            {t("common.edit")}
          </Button>
          <Popconfirm
            title={t("l2.deleteMemberConfirm")}
            onConfirm={(e) => { e?.stopPropagation(); handleDelete(record.id); }}
            onCancel={(e) => e?.stopPropagation()}
          >
            <Button size="small" danger onClick={(e) => e.stopPropagation()}>
              {t("common.delete")}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("l2.members")}</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setInviteOpen(true)}>
          {t("l2.inviteMember")}
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={members}
        rowKey="id"
        loading={loading}
        onRow={(record) => ({ onClick: () => openDrawer(record.id), style: { cursor: "pointer" } })}
      />

      {/* Invite Modal */}
      <Modal
        title={t("l2.inviteMember")}
        open={inviteOpen}
        onCancel={handleCloseInvite}
        footer={
          inviteLink
            ? [<Button key="close" onClick={handleCloseInvite}>{t("common.close")}</Button>]
            : [
                <Button key="cancel" onClick={handleCloseInvite}>{t("common.cancel")}</Button>,
                <Button key="create" type="primary" loading={inviteLoading} onClick={handleInvite}>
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

      {/* Member Detail Drawer */}
      <Drawer
        title={t("l2.memberDetails")}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedMember(null); setEditing(false); }}
        width={480}
      >
        {drawerLoading ? (
          <div style={{ textAlign: "center", padding: 48 }}><Spin /></div>
        ) : selectedMember ? (
          <div>
            {!editing ? (
              <>
                <Descriptions column={1} bordered size="small">
                  <Descriptions.Item label={t("common.name")}>{selectedMember.name}</Descriptions.Item>
                  <Descriptions.Item label={t("common.email")}>{selectedMember.email}</Descriptions.Item>
                  <Descriptions.Item label={t("common.role")}>
                    <Tag color={selectedMember.role === "BUYER" ? "blue" : "green"}>
                      {t(`role.${selectedMember.role}`)}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label={t("admin.company")}>{selectedMember.companyName || "-"}</Descriptions.Item>
                  <Descriptions.Item label={t("auth.businessSector")}>{selectedMember.businessSector || "-"}</Descriptions.Item>
                  <Descriptions.Item label={t("auth.operationLocation")}>{selectedMember.operationLocation || "-"}</Descriptions.Item>
                  <Descriptions.Item label={t("auth.companyWebsite")}>{selectedMember.companyWebsite || "-"}</Descriptions.Item>
                  <Descriptions.Item label={t("common.status")}>
                    <Tag color={selectedMember.status === "ACTIVE" ? "success" : "default"}>
                      {t(`status.${selectedMember.status}`)}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label={t("l2.tradeCredits")}>{drawerCreditCount}</Descriptions.Item>
                </Descriptions>
                <Space style={{ marginTop: 16 }}>
                  <Button type="primary" onClick={() => setEditing(true)}>{t("common.edit")}</Button>
                  <Button onClick={handleToggleStatus}>
                    {selectedMember.status === "ACTIVE" ? t("status.DISABLED") : t("status.ACTIVE")}
                  </Button>
                </Space>
              </>
            ) : (
              <Form form={editForm} layout="vertical">
                <Form.Item name="name" label={t("common.name")} rules={[{ required: true }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="companyName" label={t("admin.company")}>
                  <Input />
                </Form.Item>
                <Form.Item name="operationLocation" label={t("auth.operationLocation")}>
                  <Input />
                </Form.Item>
                <Form.Item name="businessSector" label={t("auth.businessSector")}>
                  <Input />
                </Form.Item>
                <Form.Item name="companyWebsite" label={t("auth.companyWebsite")}>
                  <Input />
                </Form.Item>
                <Space>
                  <Button type="primary" onClick={handleSaveMember}>{t("common.save")}</Button>
                  <Button onClick={() => setEditing(false)}>{t("common.cancel")}</Button>
                </Space>
              </Form>
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
