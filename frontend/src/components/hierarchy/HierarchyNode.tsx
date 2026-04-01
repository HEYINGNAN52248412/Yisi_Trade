import { memo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { Tag } from "antd";
import { TrophyOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { Role } from "../../types";

export interface HierarchyNodeData {
  name: string;
  companyName: string | null;
  role: Role;
  status: "ACTIVE" | "DISABLED";
  tradeCreditCount: number;
  email: string;
  onClick: () => void;
  editState?: "modified" | "deleted" | null;
  isEditMode?: boolean;
  [key: string]: unknown;
}

type HierarchyNodeType = Node<HierarchyNodeData, "hierarchy">;

const ROLE_COLORS: Record<Role, { bg: string; border: string; tag: string }> = {
  ADMIN: { bg: "#f9f0ff", border: "#d3adf7", tag: "purple" },
  L1_REFERRER: { bg: "#e6f4ff", border: "#91caff", tag: "blue" },
  L2_GROUP: { bg: "#e6fffb", border: "#87e8de", tag: "cyan" },
  BUYER: { bg: "#f6ffed", border: "#b7eb8f", tag: "green" },
  SELLER: { bg: "#fff7e6", border: "#ffd591", tag: "orange" },
};

const handleBaseStyle = {
  width: 10,
  height: 10,
  borderRadius: "50%",
  border: "2px solid #fff",
};

function HierarchyNode({ data }: NodeProps<HierarchyNodeType>) {
  const { t } = useTranslation();
  const colors = ROLE_COLORS[data.role];
  const isDeleted = data.editState === "deleted";
  const isModified = data.editState === "modified";
  const editMode = !!data.isEditMode;

  const borderColor = isDeleted
    ? "#ff4d4f"
    : isModified
      ? "#faad14"
      : data.status === "DISABLED"
        ? "#ff4d4f"
        : colors.border;

  const handleHiddenStyle = {
    ...handleBaseStyle,
    opacity: 0,
    pointerEvents: "none" as const,
  };

  const handleVisibleTarget = {
    ...handleBaseStyle,
    background: "#999",
  };

  const handleVisibleSource = {
    ...handleBaseStyle,
    background: "#1677ff",
  };

  return (
    <div
      onClick={data.onClick}
      style={{
        width: 200,
        padding: "10px 12px",
        borderRadius: 8,
        background: isDeleted ? "#fff1f0" : colors.bg,
        border: `2px solid ${borderColor}`,
        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
        cursor: "pointer",
        opacity: isDeleted ? 0.5 : data.status === "DISABLED" ? 0.7 : 1,
        position: "relative",
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={editMode ? handleVisibleTarget : handleHiddenStyle}
      />

      {/* Edit state indicators */}
      {isModified && (
        <EditOutlined style={{ position: "absolute", top: 4, right: 6, fontSize: 10, color: "#faad14" }} />
      )}
      {isDeleted && (
        <DeleteOutlined style={{ position: "absolute", top: 4, right: 6, fontSize: 10, color: "#ff4d4f" }} />
      )}

      <div
        style={{
          fontWeight: 600,
          fontSize: 13,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          marginBottom: 2,
          textDecoration: isDeleted ? "line-through" : undefined,
        }}
        title={data.name}
      >
        {data.name}
      </div>

      {data.companyName && (
        <div
          style={{
            fontSize: 11,
            color: "#666",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginBottom: 4,
          }}
          title={data.companyName}
        >
          {data.companyName}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Tag color={colors.tag} style={{ margin: 0, fontSize: 11, lineHeight: "18px" }}>
          {t(`role.${data.role}`)}
        </Tag>
        {data.tradeCreditCount > 0 && (
          <span style={{ fontSize: 11, color: "#888", display: "flex", alignItems: "center", gap: 2 }}>
            <TrophyOutlined style={{ fontSize: 10 }} />
            {data.tradeCreditCount}
          </span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={editMode ? handleVisibleSource : handleHiddenStyle}
      />
    </div>
  );
}

export default memo(HierarchyNode);
