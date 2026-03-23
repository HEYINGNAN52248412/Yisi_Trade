import { useEffect, useState } from "react";
import { Table, Button, Tag, Space, Modal, Drawer, Form, Input, Select, DatePicker, Typography, Checkbox, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, LinkOutlined, DeleteOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { getUsers, createUser, updateUser, adminDeleteUser } from "../../api/users";
import { createInvite } from "../../api/invites";
import type { User } from "../../types";

const { Title } = Typography;

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [forceDelete, setForceDelete] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [createForm] = Form.useForm();
  const [inviteForm] = Form.useForm();
  const [editForm] = Form.useForm();

  const loadUsers = async () => { setLoading(true); try { setUsers(await getUsers()); } finally { setLoading(false); } };
  useEffect(() => { loadUsers(); }, []);

  const handleCreateUser = async (values: { email: string; password: string; name: string; role: "BUYER" | "SELLER"; companyName?: string; operationLocation?: string; businessSector?: string; companyWebsite?: string; }) => {
    try { await createUser(values); message.success(t("admin.userCreated")); setCreateModalOpen(false); createForm.resetFields(); loadUsers(); }
    catch { message.error(t("admin.userCreateFailed")); }
  };

  const handleCreateInvite = async (values: { role: "BUYER" | "SELLER"; expiresAt?: { toISOString: () => string }; }) => {
    try { const invite = await createInvite({ role: values.role, expiresAt: values.expiresAt?.toISOString() }); setInviteLink(invite.shareableLink || invite.code); message.success(t("admin.inviteCreated")); }
    catch { message.error(t("admin.inviteCreateFailed")); }
  };

  const handleEditUser = async (values: { name?: string; companyName?: string; operationLocation?: string; businessSector?: string; companyWebsite?: string; status?: "ACTIVE" | "DISABLED"; }) => {
    if (!selectedUser) return;
    try { await updateUser(selectedUser.id, values); message.success(t("admin.userUpdated")); setDrawerOpen(false); loadUsers(); }
    catch { message.error(t("admin.userUpdateFailed")); }
  };

  const openDeleteModal = (user: User, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget(user);
    setForceDelete(false);
    setDeleteModalOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await adminDeleteUser(deleteTarget.id, { confirm: true, force: forceDelete });
      message.success(t("adminDeleteUser.userDeleted"));
      setDeleteModalOpen(false);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        t("adminDeleteUser.failed");
      message.error(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  const openDrawer = (user: User) => {
    setSelectedUser(user);
    editForm.setFieldsValue({ name: user.name, companyName: user.companyName || "", operationLocation: user.operationLocation || "", businessSector: user.businessSector || "", companyWebsite: user.companyWebsite || "", status: user.status });
    setDrawerOpen(true);
  };

  const columns: ColumnsType<User> = [
    { title: t("common.name"), dataIndex: "name", key: "name" },
    { title: t("common.email"), dataIndex: "email", key: "email" },
    { title: t("common.role"), dataIndex: "role", key: "role", render: (role: string) => <Tag color={role === "BUYER" ? "blue" : role === "SELLER" ? "orange" : "default"}>{role}</Tag> },
    { title: t("admin.company"), dataIndex: "companyName", key: "companyName" },
    { title: t("common.status"), dataIndex: "status", key: "status", render: (s: string) => <Tag color={s === "ACTIVE" ? "green" : "red"}>{t(`status.${s}`)}</Tag> },
    { title: t("admin.invitedBy"), dataIndex: "invitedBy", key: "invitedBy", render: (v: User["invitedBy"]) => v?.name || "-" },
    { title: t("common.created"), dataIndex: "createdAt", key: "createdAt", render: (d: string) => new Date(d).toLocaleDateString() },
    {
      title: t("common.actions"), key: "actions", render: (_: unknown, record: User) => (
        <Button danger size="small" icon={<DeleteOutlined />} onClick={(e) => openDeleteModal(record, e)}>
          {t("common.delete")}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>{t("admin.usersTitle")}</Title>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setCreateModalOpen(true); createForm.resetFields(); }}>{t("admin.createUser")}</Button>
          <Button icon={<LinkOutlined />} onClick={() => { setInviteModalOpen(true); inviteForm.resetFields(); setInviteLink(null); }}>{t("admin.createInvite")}</Button>
        </Space>
      </div>
      <Table columns={columns} dataSource={users} rowKey="id" loading={loading} onRow={(r) => ({ onClick: () => openDrawer(r), style: { cursor: "pointer" } })} />

      <Modal title={t("admin.createUser")} open={createModalOpen} onCancel={() => setCreateModalOpen(false)} onOk={() => createForm.submit()} okText={t("common.create")}>
        <Form form={createForm} layout="vertical" onFinish={handleCreateUser}>
          <Form.Item name="email" label={t("common.email")} rules={[{ required: true, type: "email" }]}><Input /></Form.Item>
          <Form.Item name="password" label={t("common.password")} rules={[{ required: true, min: 6 }]}><Input.Password /></Form.Item>
          <Form.Item name="name" label={t("common.name")} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="role" label={t("common.role")} rules={[{ required: true }]}><Select options={[{ value: "BUYER", label: "Buyer" }, { value: "SELLER", label: "Seller" }]} /></Form.Item>
          <Form.Item name="companyName" label={t("auth.companyName")}><Input /></Form.Item>
          <Form.Item name="operationLocation" label={t("auth.operationLocation")}><Input /></Form.Item>
          <Form.Item name="businessSector" label={t("auth.businessSector")}><Input /></Form.Item>
          <Form.Item name="companyWebsite" label={t("auth.companyWebsite")}><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={t("admin.createInvite")} open={inviteModalOpen} onCancel={() => setInviteModalOpen(false)}
        footer={inviteLink ? [<Button key="close" onClick={() => setInviteModalOpen(false)}>{t("common.close")}</Button>] : undefined}
        onOk={inviteLink ? undefined : () => inviteForm.submit()} okText={t("admin.generate")}>
        {inviteLink ? (<div><p>{t("admin.inviteLinkCreated")}</p><Input.TextArea value={inviteLink} readOnly rows={2} /></div>) : (
          <Form form={inviteForm} layout="vertical" onFinish={handleCreateInvite}>
            <Form.Item name="role" label={t("common.role")} rules={[{ required: true }]}><Select options={[{ value: "BUYER", label: "Buyer" }, { value: "SELLER", label: "Seller" }]} /></Form.Item>
            <Form.Item name="expiresAt" label={t("admin.expiresAt")}><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
          </Form>
        )}
      </Modal>

      <Drawer title={t("admin.editUser", { name: selectedUser?.name || "" })} open={drawerOpen} onClose={() => setDrawerOpen(false)} width={400}
        extra={<Button type="primary" onClick={() => editForm.submit()}>{t("common.save")}</Button>}>
        <Form form={editForm} layout="vertical" onFinish={handleEditUser}>
          <Form.Item name="name" label={t("common.name")} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="companyName" label={t("auth.companyName")}><Input /></Form.Item>
          <Form.Item name="operationLocation" label={t("auth.operationLocation")}><Input /></Form.Item>
          <Form.Item name="businessSector" label={t("auth.businessSector")}><Input /></Form.Item>
          <Form.Item name="companyWebsite" label={t("auth.companyWebsite")}><Input /></Form.Item>
          <Form.Item name="status" label={t("common.status")}><Select options={[{ value: "ACTIVE", label: t("status.ACTIVE") }, { value: "DISABLED", label: t("status.DISABLED") }]} /></Form.Item>
        </Form>
      </Drawer>

      <Modal
        title={t("adminDeleteUser.title")}
        open={deleteModalOpen}
        onCancel={() => { setDeleteModalOpen(false); setDeleteTarget(null); }}
        onOk={handleDeleteUser}
        okText={t("common.delete")}
        okButtonProps={{ danger: true, loading: deleteLoading }}
        cancelText={t("common.cancel")}
      >
        <p>{t("adminDeleteUser.confirm", { name: deleteTarget?.name || "", email: deleteTarget?.email || "" })}</p>
        <Checkbox checked={forceDelete} onChange={(e) => setForceDelete(e.target.checked)}>
          {t("adminDeleteUser.forceDelete")}
        </Checkbox>
        {forceDelete && (
          <p style={{ color: "#ff4d4f", marginTop: 8 }}>{t("adminDeleteUser.forceDeleteWarning")}</p>
        )}
      </Modal>
    </div>
  );
}
