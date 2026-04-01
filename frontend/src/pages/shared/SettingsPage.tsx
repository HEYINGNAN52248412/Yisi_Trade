import { useEffect, useState } from "react";
import { Typography, Form, Input, Button, Card, Tag, Space, Divider, List, Statistic, message } from "antd";
import {
  EditOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LockOutlined,
  DeleteOutlined,
  TrophyOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../stores/authStore";
import { getProfile, updateProfile, forgotPassword } from "../../api/auth";
import { getMyCredits } from "../../api/credits";
import type { CreditsResponse } from "../../api/credits";
import DeleteAccountModal from "../../components/DeleteAccountModal";

const { Title, Text } = Typography;

const roleColor: Record<string, string> = {
  ADMIN: "purple",
  BUYER: "blue",
  SELLER: "orange",
};

interface ProfileValues {
  name: string;
  companyName: string;
  operationLocation: string;
  businessSector: string;
  companyWebsite: string;
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [form] = Form.useForm<ProfileValues>();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [creditsData, setCreditsData] = useState<CreditsResponse | null>(null);
  const [profile, setProfile] = useState<{
    email: string;
    name: string;
    role: string;
    companyName?: string | null;
    operationLocation?: string | null;
    businessSector?: string | null;
    companyWebsite?: string | null;
    emailVerified: boolean;
    createdAt: string;
  } | null>(null);

  useEffect(() => {
    getProfile().then((data) => {
      setProfile(data);
      form.setFieldsValue({
        name: data.name || "",
        companyName: data.companyName || "",
        operationLocation: data.operationLocation || "",
        businessSector: data.businessSector || "",
        companyWebsite: data.companyWebsite || "",
      });
    });
    getMyCredits().then(setCreditsData).catch(() => {});
  }, [form]);

  const handleSave = async (values: ProfileValues) => {
    setSaving(true);
    try {
      const updated = await updateProfile(values);
      setProfile(updated);
      // Update auth store user with new profile data
      const storeUser = useAuthStore.getState().user;
      if (storeUser) {
        useAuthStore.setState({
          user: { ...storeUser, name: updated.name, companyName: updated.companyName ?? undefined, operationLocation: updated.operationLocation ?? undefined, businessSector: updated.businessSector ?? undefined, companyWebsite: updated.companyWebsite ?? undefined },
        });
      }
      message.success(t("settings.profileUpdated"));
      setEditing(false);
    } catch {
      message.error(t("settings.profileUpdateFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      form.setFieldsValue({
        name: profile.name || "",
        companyName: profile.companyName || "",
        operationLocation: profile.operationLocation || "",
        businessSector: profile.businessSector || "",
        companyWebsite: profile.companyWebsite || "",
      });
    }
    setEditing(false);
  };

  const handleResetPassword = async () => {
    if (!profile) return;
    setResettingPassword(true);
    try {
      await forgotPassword(profile.email);
      message.success(t("settings.resetPasswordSent"));
    } catch {
      message.error(t("settings.resetPasswordFailed"));
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div style={{ maxWidth: 600, margin: "0 auto" }}>
      <Title level={2}>{t("settings.title")}</Title>

      {/* Profile Section */}
      <Card
        title={t("settings.profile")}
        extra={
          !editing ? (
            <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
              {t("settings.editProfile")}
            </Button>
          ) : (
            <Button onClick={handleCancel}>{t("settings.cancelEdit")}</Button>
          )
        }
        style={{ marginBottom: 24 }}
      >
        {/* Email (always read-only) */}
        <div style={{ marginBottom: 16 }}>
          <Text type="secondary" style={{ display: "block", marginBottom: 4 }}>
            {t("common.email")}
          </Text>
          <Text strong>{profile?.email || user?.email}</Text>
        </div>

        {/* Reset password link */}
        <div style={{ marginBottom: 24 }}>
          <Button
            type="link"
            icon={<LockOutlined />}
            loading={resettingPassword}
            onClick={handleResetPassword}
            style={{ padding: 0 }}
          >
            {t("resetPassword.title")}
          </Button>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>
            {t("settings.resetPasswordFromSettings")}
          </Text>
        </div>

        <Divider style={{ margin: "16px 0" }} />

        {/* Editable fields */}
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item
            name="name"
            label={t("common.name")}
            rules={[{ required: true, message: t("auth.nameRequired") }]}
          >
            <Input disabled={!editing} placeholder={t("auth.namePlaceholder")} />
          </Form.Item>
          <Form.Item name="companyName" label={t("auth.companyName")}>
            <Input disabled={!editing} placeholder={t("auth.companyNamePlaceholder")} />
          </Form.Item>
          <Form.Item name="businessSector" label={t("auth.businessSector")}>
            <Input disabled={!editing} placeholder={t("auth.businessSectorPlaceholder")} />
          </Form.Item>
          <Form.Item name="operationLocation" label={t("auth.operationLocation")}>
            <Input disabled={!editing} placeholder={t("auth.operationLocationPlaceholder")} />
          </Form.Item>
          <Form.Item name="companyWebsite" label={t("auth.companyWebsite")}>
            <Input disabled={!editing} placeholder={t("auth.companyWebsitePlaceholder")} />
          </Form.Item>

          {editing && (
            <Form.Item>
              <Button type="primary" htmlType="submit" loading={saving}>
                {t("settings.saveChanges")}
              </Button>
            </Form.Item>
          )}
        </Form>
      </Card>

      {/* Account Info Section */}
      <Card title={t("settings.accountInfo")} style={{ marginBottom: 24 }}>
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <div>
            <Text type="secondary" style={{ marginRight: 8 }}>
              {t("common.role")}:
            </Text>
            <Tag color={roleColor[profile?.role || user?.role || ""]}>
              {profile?.role || user?.role}
            </Tag>
          </div>
          <div>
            <Text type="secondary" style={{ marginRight: 8 }}>
              {t("common.email")}:
            </Text>
            {(profile?.emailVerified ?? user?.emailVerified) ? (
              <Tag icon={<CheckCircleOutlined />} color="success">
                {t("settings.emailVerified")}
              </Tag>
            ) : (
              <Tag icon={<ExclamationCircleOutlined />} color="warning">
                {t("settings.emailNotVerified")}
              </Tag>
            )}
          </div>
          <div>
            <Text type="secondary" style={{ marginRight: 8 }}>
              {t("settings.memberSince")}:
            </Text>
            <Text>
              {profile?.createdAt
                ? new Date(profile.createdAt).toLocaleDateString()
                : ""}
            </Text>
          </div>
        </Space>
      </Card>

      {/* Trade Record Section */}
      <Card title={t("tradeCredits.title")} style={{ marginBottom: 24 }}>
        <Statistic
          title={t("tradeCredits.totalCredits")}
          value={creditsData?.totalCredits ?? 0}
          prefix={<TrophyOutlined />}
          valueStyle={{ color: "#faad14", fontSize: 36 }}
          style={{ marginBottom: 16 }}
        />
        <Space size="large" wrap>
          {(creditsData?.directCredits ?? 0) > 0 && (
            <Text>{t("tradeCredits.directCredits")}: {creditsData!.directCredits}</Text>
          )}
          {(creditsData?.l2Credits ?? 0) > 0 && (
            <Text>{t("tradeCredits.groupCredits")}: {creditsData!.l2Credits}</Text>
          )}
          {(creditsData?.l1Credits ?? 0) > 0 && (
            <Text>{t("tradeCredits.referrerCredits")}: {creditsData!.l1Credits}</Text>
          )}
        </Space>
        {creditsData && creditsData.credits.length > 0 ? (
          <List
            style={{ marginTop: 16 }}
            size="small"
            dataSource={creditsData.credits.slice(0, 10)}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={item.order.product}
                  description={new Date(item.createdAt).toLocaleDateString()}
                />
                <Tag color={item.creditType === "DIRECT" ? "blue" : item.creditType === "L2_GROUP" ? "cyan" : "purple"}>
                  {t(`tradeCredits.creditType.${item.creditType}`)}
                </Tag>
              </List.Item>
            )}
          />
        ) : (
          <div style={{ color: "#8c8c8c", marginTop: 16 }}>{t("tradeCredits.noCreditsYet")}</div>
        )}
      </Card>

      {/* Danger Zone */}
      <Card
        title={
          <Text type="danger" strong>
            {t("settings.dangerZone")}
          </Text>
        }
        style={{ borderColor: "#ff4d4f" }}
      >
        <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
          {t("settings.dangerZoneDescription")}
        </Text>
        <Button
          danger
          icon={<DeleteOutlined />}
          onClick={() => setDeleteModalOpen(true)}
        >
          {t("deleteAccount.title")}
        </Button>
      </Card>

      <DeleteAccountModal
        open={deleteModalOpen}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );
}
