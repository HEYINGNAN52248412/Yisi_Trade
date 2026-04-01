import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  ConnectionMode,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Button,
  Drawer,
  Descriptions,
  Tag,
  Space,
  Spin,
  Typography,
  Form,
  Input,
  Select,
  Popconfirm,
  Modal,
  Badge,
  message,
} from "antd";
import {
  AimOutlined,
  UndoOutlined,
  EditOutlined,
  SaveOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { getHierarchy, batchUpdateHierarchy } from "../../api/users";
import type { HierarchyUser, HierarchyChange } from "../../api/users";
import type { Role } from "../../types";
import HierarchyNode from "../../components/hierarchy/HierarchyNode";
import type { HierarchyNodeData } from "../../components/hierarchy/HierarchyNode";

const { Title, Text } = Typography;

// ─── Layout constants ──────────────────────────────────────────────────────────

const TIER_Y: Record<string, number> = {
  ADMIN: 50,
  L1_REFERRER: 250,
  L2_GROUP: 450,
  BUYER: 650,
  SELLER: 650,
};

const TIER_LABELS = [
  { key: "admin", y: 50, labelKey: "hierarchy.tierAdmin" },
  { key: "l1", y: 250, labelKey: "hierarchy.tierL1" },
  { key: "l2", y: 450, labelKey: "hierarchy.tierL2" },
  { key: "bs", y: 650, labelKey: "hierarchy.tierBuyerSeller" },
];

const NODE_W = 220;
const NODE_GAP = 30;
const SUBTREE_UNIT = NODE_W + NODE_GAP; // 250px per leaf
const ORPHAN_GAP = 60; // extra gap before orphan section

const ROLE_MINIMAP_COLORS: Record<Role, string> = {
  ADMIN: "#d3adf7",
  L1_REFERRER: "#91caff",
  L2_GROUP: "#87e8de",
  BUYER: "#b7eb8f",
  SELLER: "#ffd591",
};

const nodeTypes = { hierarchy: HierarchyNode };

// ─── Tree-based layout ─────────────────────────────────────────────────────────

interface TreeNode {
  user: HierarchyUser & { l1ReferrerId: string | null; l2GroupId: string | null; name: string; companyName: string | null; status: "ACTIVE" | "DISABLED" };
  children: TreeNode[];
  subtreeWidth: number; // calculated bottom-up
}

function buildTreeLayout(
  displayUsers: (HierarchyUser & { l1ReferrerId: string | null; l2GroupId: string | null; name: string; companyName: string | null; status: "ACTIVE" | "DISABLED" })[],
) {
  const byId = new Map(displayUsers.map((u) => [u.id, u]));

  // Build parent→children mapping based on org edges
  const childrenMap = new Map<string, string[]>();
  const hasParent = new Set<string>();

  for (const u of displayUsers) {
    if (u.role === "ADMIN") continue;

    // L2→Buyer/Seller
    if (u.l2GroupId && (u.role === "BUYER" || u.role === "SELLER") && byId.has(u.l2GroupId)) {
      const arr = childrenMap.get(u.l2GroupId) ?? [];
      arr.push(u.id);
      childrenMap.set(u.l2GroupId, arr);
      hasParent.add(u.id);
      continue;
    }

    // L1→direct Buyer/Seller (no L2)
    if (u.l1ReferrerId && !u.l2GroupId && (u.role === "BUYER" || u.role === "SELLER") && byId.has(u.l1ReferrerId)) {
      const arr = childrenMap.get(u.l1ReferrerId) ?? [];
      arr.push(u.id);
      childrenMap.set(u.l1ReferrerId, arr);
      hasParent.add(u.id);
      continue;
    }

    // L1→L2
    if (u.l1ReferrerId && u.role === "L2_GROUP" && byId.has(u.l1ReferrerId)) {
      const arr = childrenMap.get(u.l1ReferrerId) ?? [];
      arr.push(u.id);
      childrenMap.set(u.l1ReferrerId, arr);
      hasParent.add(u.id);
      continue;
    }

    // Admin→L1 (invited by)
    if (u.invitedById && u.role === "L1_REFERRER") {
      const inviter = byId.get(u.invitedById);
      if (inviter?.role === "ADMIN") {
        const arr = childrenMap.get(u.invitedById) ?? [];
        arr.push(u.id);
        childrenMap.set(u.invitedById, arr);
        hasParent.add(u.id);
        continue;
      }
    }
  }

  // Build tree recursively
  function buildNode(userId: string): TreeNode {
    const user = byId.get(userId)!;
    const childIds = childrenMap.get(userId) ?? [];
    const children = childIds.map(buildNode);
    // Leaf width = 1 unit. Parent width = sum of children widths, min 1.
    const subtreeWidth = children.length > 0
      ? children.reduce((sum, c) => sum + c.subtreeWidth, 0)
      : 1;
    return { user, children, subtreeWidth };
  }

  // Root nodes = ADMINs (they're top-level)
  const admins = displayUsers.filter((u) => u.role === "ADMIN");
  const roots = admins.map((a) => buildNode(a.id));

  // Orphan nodes = nodes without a parent in the tree
  const orphans = displayUsers.filter((u) => u.role !== "ADMIN" && !hasParent.has(u.id));

  return { roots, orphans };
}

function assignPositions(
  roots: TreeNode[],
  orphans: (HierarchyUser & { l1ReferrerId: string | null; l2GroupId: string | null; name: string; companyName: string | null; status: "ACTIVE" | "DISABLED" })[],
) {
  const positions: Record<string, { x: number; y: number }> = {};

  // Total width of all root trees
  const totalTreeWidth = roots.reduce((sum, r) => sum + r.subtreeWidth, 0);
  const totalTreePx = totalTreeWidth * SUBTREE_UNIT;

  // Position each root tree
  let treeX = -totalTreePx / 2;

  function positionSubtree(node: TreeNode, xStart: number, xWidth: number) {
    const y = TIER_Y[node.user.role] ?? 650;
    const xCenter = xStart + xWidth / 2 - NODE_W / 2;
    positions[node.user.id] = { x: xCenter, y };

    if (node.children.length === 0) return;

    let childX = xStart;
    for (const child of node.children) {
      const childWidth = child.subtreeWidth * SUBTREE_UNIT;
      positionSubtree(child, childX, childWidth);
      childX += childWidth;
    }
  }

  for (const root of roots) {
    const rootWidth = root.subtreeWidth * SUBTREE_UNIT;
    positionSubtree(root, treeX, rootWidth);
    treeX += rootWidth;
  }

  // Place orphans to the right of the main tree
  if (orphans.length > 0) {
    // Group orphans by tier for neat placement
    const orphansByTier: Record<number, typeof orphans> = {};
    for (const o of orphans) {
      const y = TIER_Y[o.role] ?? 650;
      (orphansByTier[y] ??= []).push(o);
    }

    const orphanStartX = totalTreePx > 0 ? treeX + ORPHAN_GAP : 0;

    // Find max orphans in any tier to determine width
    let maxOrphansInTier = 0;
    for (const arr of Object.values(orphansByTier)) {
      maxOrphansInTier = Math.max(maxOrphansInTier, arr.length);
    }

    // Center orphan section
    const orphanTotalWidth = maxOrphansInTier * SUBTREE_UNIT;
    const orphanBaseX = totalTreePx > 0 ? orphanStartX : -orphanTotalWidth / 2;

    for (const [yStr, tierOrphans] of Object.entries(orphansByTier)) {
      const y = Number(yStr);
      const tierWidth = tierOrphans.length * SUBTREE_UNIT;
      const startX = orphanBaseX + (orphanTotalWidth - tierWidth) / 2;
      tierOrphans.forEach((o, i) => {
        positions[o.id] = { x: startX + i * SUBTREE_UNIT, y };
      });
    }
  }

  return positions;
}

// ─── Build graph (nodes + edges) ───────────────────────────────────────────────

function buildGraph(
  users: HierarchyUser[],
  onNodeClick: (user: HierarchyUser) => void,
  t: (key: string) => string,
  pendingChanges: HierarchyChange[],
  isEditMode: boolean,
) {
  // Apply pending changes to user data for display
  const deletedIds = new Set(
    pendingChanges.filter((c) => c.type === "DELETE_USER").map((c) => c.userId),
  );
  const updateMap = new Map<string, Record<string, unknown>>();
  const l1Map = new Map<string, string | null>();
  const l2Map = new Map<string, string | null>();

  for (const c of pendingChanges) {
    if (c.type === "UPDATE_USER") updateMap.set(c.userId, c.fields);
    if (c.type === "REASSIGN_L1") l1Map.set(c.userId, c.newL1Id);
    if (c.type === "REASSIGN_L2") l2Map.set(c.userId, c.newL2Id);
  }

  const displayUsers = users.map((u) => {
    const update = updateMap.get(u.id);
    return {
      ...u,
      name: (update?.name as string) ?? u.name,
      companyName: (update?.companyName as string) ?? u.companyName,
      status: ((update?.status as string) ?? u.status) as "ACTIVE" | "DISABLED",
      l1ReferrerId: l1Map.has(u.id) ? l1Map.get(u.id)! : u.l1ReferrerId,
      l2GroupId: l2Map.has(u.id) ? l2Map.get(u.id)! : u.l2GroupId,
    };
  });

  // Tree-based layout
  const { roots, orphans } = buildTreeLayout(displayUsers);
  const positions = assignPositions(roots, orphans);

  // Build nodes
  const nodes: Node[] = [];
  const initialPositions: Record<string, { x: number; y: number }> = {};

  for (const u of displayUsers) {
    const pos = positions[u.id] ?? { x: 0, y: TIER_Y[u.role] ?? 650 };
    initialPositions[u.id] = pos;

    let editState: "modified" | "deleted" | null = null;
    if (deletedIds.has(u.id)) editState = "deleted";
    else if (updateMap.has(u.id) || l1Map.has(u.id) || l2Map.has(u.id)) editState = "modified";

    const originalUser = users.find((orig) => orig.id === u.id)!;

    nodes.push({
      id: u.id,
      type: "hierarchy",
      position: pos,
      data: {
        name: u.name,
        companyName: u.companyName,
        role: u.role,
        status: u.status,
        tradeCreditCount: u.tradeCreditCount,
        email: u.email,
        onClick: () => onNodeClick(originalUser),
        editState,
        isEditMode,
      } satisfies HierarchyNodeData,
    });
  }

  // Tier label nodes — position to the left of the leftmost node
  let minX = Infinity;
  for (const pos of Object.values(positions)) {
    if (pos.x < minX) minX = pos.x;
  }
  const labelX = (Number.isFinite(minX) ? minX : 0) - 160;

  for (const tier of TIER_LABELS) {
    nodes.push({
      id: `label-${tier.key}`,
      type: "default",
      position: { x: labelX, y: tier.y + 20 },
      data: { label: t(tier.labelKey) },
      selectable: false,
      draggable: false,
      style: {
        background: "transparent",
        border: "none",
        boxShadow: "none",
        fontSize: 13,
        fontWeight: 600,
        color: "#999",
        width: 120,
        textAlign: "right" as const,
        pointerEvents: "none" as const,
      },
    });
  }

  // Build edges
  const userMap = new Map(displayUsers.map((u) => [u.id, u]));
  const edges: Edge[] = [];
  const edgeSet = new Set<string>();

  const changedEdgeTargets = new Set<string>();
  for (const c of pendingChanges) {
    if (c.type === "REASSIGN_L1" || c.type === "REASSIGN_L2") changedEdgeTargets.add(c.userId);
  }

  const addEdge = (source: string, target: string, dashed = false) => {
    const key = `${source}->${target}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);

    const isTargetDeleted = deletedIds.has(target) || deletedIds.has(source);
    const isReassigned = changedEdgeTargets.has(target);

    edges.push({
      id: key,
      source,
      target,
      type: "smoothstep",
      style: {
        stroke: isTargetDeleted ? "#ff4d4f" : isReassigned ? "#52c41a" : dashed ? "#d9d9d9" : "#bbb",
        strokeDasharray: isTargetDeleted || isReassigned || dashed ? "6 3" : undefined,
      },
    });
  };

  for (const u of displayUsers) {
    if (u.role === "ADMIN") continue;

    if (u.l2GroupId && (u.role === "BUYER" || u.role === "SELLER")) {
      addEdge(u.l2GroupId, u.id);
      continue;
    }

    if (u.l1ReferrerId && !u.l2GroupId && (u.role === "BUYER" || u.role === "SELLER")) {
      addEdge(u.l1ReferrerId, u.id);
      continue;
    }

    if (u.l1ReferrerId && u.role === "L2_GROUP") {
      addEdge(u.l1ReferrerId, u.id);
      continue;
    }

    if (u.invitedById && u.role === "L1_REFERRER") {
      const inviter = userMap.get(u.invitedById);
      if (inviter?.role === "ADMIN") {
        addEdge(u.invitedById, u.id, true);
      }
    }
  }

  return { nodes, edges, initialPositions };
}

// ─── Main component ────────────────────────────────────────────────────────────

function HierarchyFlow() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reactFlowInstance = useReactFlow();
  const [messageApi, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<HierarchyUser[]>([]);
  const [nodes, setNodes, onNodesChange] = useNodesState([] as Node[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([] as Edge[]);
  const [selectedUser, setSelectedUser] = useState<HierarchyUser | null>(null);
  const initialPositionsRef = useRef<Record<string, { x: number; y: number }>>({});

  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<HierarchyChange[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm] = Form.useForm();

  const onNodeClick = useCallback((user: HierarchyUser) => {
    setSelectedUser(user);
  }, []);

  const rebuildGraph = useCallback(
    (userData: HierarchyUser[], changes: HierarchyChange[], editMode: boolean) => {
      const { nodes: n, edges: e, initialPositions } = buildGraph(userData, onNodeClick, t, changes, editMode);
      setNodes((currentNodes) => {
        const posMap = new Map(currentNodes.map((nd) => [nd.id, nd.position]));
        return n.map((nd) => {
          const existing = posMap.get(nd.id);
          return existing ? { ...nd, position: existing } : nd;
        });
      });
      setEdges(e);
      if (Object.keys(initialPositionsRef.current).length === 0) {
        initialPositionsRef.current = initialPositions;
      }
    },
    [onNodeClick, t, setNodes, setEdges],
  );

  useEffect(() => {
    getHierarchy()
      .then((data) => {
        setUsers(data.users);
        const { nodes: n, edges: e, initialPositions } = buildGraph(data.users, onNodeClick, t, [], false);
        setNodes(n);
        setEdges(e);
        initialPositionsRef.current = initialPositions;
      })
      .finally(() => setLoading(false));
  }, [onNodeClick, setNodes, setEdges, t]);

  // Rebuild graph whenever pending changes update (in edit mode)
  useEffect(() => {
    if (users.length > 0 && isEditMode) {
      rebuildGraph(users, pendingChanges, true);
    }
  }, [pendingChanges, isEditMode, users, rebuildGraph]);

  const handleResetView = useCallback(() => {
    reactFlowInstance.fitView({ duration: 300 });
  }, [reactFlowInstance]);

  const handleResetPositions = useCallback(() => {
    setNodes((nds) =>
      nds.map((n) => {
        const pos = initialPositionsRef.current[n.id];
        return pos ? { ...n, position: pos } : n;
      }),
    );
    setTimeout(() => reactFlowInstance.fitView({ duration: 300 }), 50);
  }, [setNodes, reactFlowInstance]);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const getRelatedName = useCallback(
    (id: string | null) => {
      if (!id) return null;
      return userMap.get(id)?.name ?? null;
    },
    [userMap],
  );

  const l1Users = useMemo(() => users.filter((u) => u.role === "L1_REFERRER"), [users]);
  const l2Users = useMemo(() => users.filter((u) => u.role === "L2_GROUP"), [users]);

  const minimapNodeColor = useCallback((node: Node) => {
    const data = node.data as HierarchyNodeData | undefined;
    if (!data?.role) return "#ddd";
    return ROLE_MINIMAP_COLORS[data.role] ?? "#ddd";
  }, []);

  // ─── Edit Mode Helpers ───────────────────────────────────────────────────────

  const enterEditMode = () => {
    setIsEditMode(true);
    setPendingChanges([]);
    setSelectedUser(null);
    // Rebuild with isEditMode=true to show handles
    const { nodes: n, edges: e } = buildGraph(users, onNodeClick, t, [], true);
    setNodes((currentNodes) => {
      const posMap = new Map(currentNodes.map((nd) => [nd.id, nd.position]));
      return n.map((nd) => {
        const existing = posMap.get(nd.id);
        return existing ? { ...nd, position: existing } : nd;
      });
    });
    setEdges(e);
  };

  const exitEditMode = () => {
    setIsEditMode(false);
    setPendingChanges([]);
    setSelectedUser(null);
    rebuildGraph(users, [], false);
  };

  const addOrMergeChange = useCallback((change: HierarchyChange) => {
    setPendingChanges((prev) => {
      const idx = prev.findIndex((c) => c.type === change.type && c.userId === change.userId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = change;
        return updated;
      }
      return [...prev, change];
    });
  }, []);

  const isUserDeleted = (userId: string) =>
    pendingChanges.some((c) => c.type === "DELETE_USER" && c.userId === userId);

  const getEffectiveL1 = (user: HierarchyUser) => {
    const change = pendingChanges.find((c) => c.type === "REASSIGN_L1" && c.userId === user.id) as
      | Extract<HierarchyChange, { type: "REASSIGN_L1" }>
      | undefined;
    return change ? change.newL1Id : user.l1ReferrerId;
  };

  const getEffectiveL2 = (user: HierarchyUser) => {
    const change = pendingChanges.find((c) => c.type === "REASSIGN_L2" && c.userId === user.id) as
      | Extract<HierarchyChange, { type: "REASSIGN_L2" }>
      | undefined;
    return change ? change.newL2Id : user.l2GroupId;
  };

  // ─── Drag-to-connect ─────────────────────────────────────────────────────────

  const onConnect = useCallback(
    (params: Connection) => {
      if (!isEditMode || !params.source || !params.target) return;

      // Look up roles
      let sourceRole = userMap.get(params.source)?.role;
      let targetRole = userMap.get(params.target)?.role;
      let parentId = params.source;
      let childId = params.target;

      if (!sourceRole || !targetRole) return;

      // Auto-swap if user dragged child→parent (wrong direction)
      const tierOrder: Record<string, number> = { ADMIN: 0, L1_REFERRER: 1, L2_GROUP: 2, BUYER: 3, SELLER: 3 };
      if ((tierOrder[sourceRole] ?? 9) > (tierOrder[targetRole] ?? 9)) {
        [parentId, childId] = [childId, parentId];
        [sourceRole, targetRole] = [targetRole, sourceRole];
      }

      const parentUser = userMap.get(parentId);
      const childUser = userMap.get(childId);
      if (!parentUser || !childUser) return;

      if (sourceRole === "L1_REFERRER" && targetRole === "L2_GROUP") {
        addOrMergeChange({
          type: "REASSIGN_L1",
          userId: childId,
          userName: childUser.name,
          newL1Id: parentId,
          newL1Name: parentUser.name,
        });
      } else if (sourceRole === "L1_REFERRER" && (targetRole === "BUYER" || targetRole === "SELLER")) {
        addOrMergeChange({
          type: "REASSIGN_L1",
          userId: childId,
          userName: childUser.name,
          newL1Id: parentId,
          newL1Name: parentUser.name,
        });
      } else if (sourceRole === "L2_GROUP" && (targetRole === "BUYER" || targetRole === "SELLER")) {
        addOrMergeChange({
          type: "REASSIGN_L2",
          userId: childId,
          userName: childUser.name,
          newL2Id: parentId,
          newL2Name: parentUser.name,
        });
      } else {
        messageApi.error(t("hierarchy.invalidConnection"));
        return;
      }

      messageApi.success(t("hierarchy.connectionAdded"));
    },
    [isEditMode, userMap, addOrMergeChange, messageApi, t],
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      if (!isEditMode || !connection.source || !connection.target) return false;

      const sRole = userMap.get(connection.source)?.role;
      const tRole = userMap.get(connection.target)?.role;
      if (!sRole || !tRole) return false;

      // Allow either direction — we auto-swap in onConnect
      const tierOrder: Record<string, number> = { ADMIN: 0, L1_REFERRER: 1, L2_GROUP: 2, BUYER: 3, SELLER: 3 };
      const [parentRole, childRole] =
        (tierOrder[sRole] ?? 9) <= (tierOrder[tRole] ?? 9) ? [sRole, tRole] : [tRole, sRole];

      if (parentRole === "L1_REFERRER" && (childRole === "L2_GROUP" || childRole === "BUYER" || childRole === "SELLER")) return true;
      if (parentRole === "L2_GROUP" && (childRole === "BUYER" || childRole === "SELLER")) return true;
      return false;
    },
    [isEditMode, userMap],
  );

  // ─── Edit Drawer Handler ─────────────────────────────────────────────────────

  const handleOpenEditDrawer = (user: HierarchyUser) => {
    const pendingUpdate = pendingChanges.find(
      (c) => c.type === "UPDATE_USER" && c.userId === user.id,
    ) as Extract<HierarchyChange, { type: "UPDATE_USER" }> | undefined;

    editForm.setFieldsValue({
      name: pendingUpdate?.fields.name ?? user.name,
      companyName: pendingUpdate?.fields.companyName ?? user.companyName ?? "",
      operationLocation: pendingUpdate?.fields.operationLocation ?? "",
      businessSector: pendingUpdate?.fields.businessSector ?? "",
      companyWebsite: pendingUpdate?.fields.companyWebsite ?? "",
      status: pendingUpdate?.fields.status ?? user.status,
      l1ReferrerId: getEffectiveL1(user) ?? null,
      l2GroupId: getEffectiveL2(user) ?? null,
    });
  };

  useEffect(() => {
    if (selectedUser && isEditMode) {
      handleOpenEditDrawer(selectedUser);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUser, isEditMode]);

  const handleApplyNodeChanges = () => {
    if (!selectedUser) return;
    const values = editForm.getFieldsValue();

    const fields: Record<string, string | undefined> = {};
    if (values.name && values.name !== selectedUser.name) fields.name = values.name;
    if ((values.companyName || "") !== (selectedUser.companyName || "")) fields.companyName = values.companyName || "";
    if (values.operationLocation) fields.operationLocation = values.operationLocation;
    if (values.businessSector) fields.businessSector = values.businessSector;
    if (values.companyWebsite) fields.companyWebsite = values.companyWebsite;
    if (values.status !== selectedUser.status) fields.status = values.status;

    if (Object.keys(fields).length > 0) {
      addOrMergeChange({
        type: "UPDATE_USER",
        userId: selectedUser.id,
        userName: values.name || selectedUser.name,
        userEmail: selectedUser.email,
        fields,
      });
    }

    const effectiveL1 = getEffectiveL1(selectedUser);
    const newL1 = values.l1ReferrerId || null;
    if (newL1 !== effectiveL1) {
      addOrMergeChange({
        type: "REASSIGN_L1",
        userId: selectedUser.id,
        userName: selectedUser.name,
        newL1Id: newL1,
        newL1Name: newL1 ? (userMap.get(newL1)?.name ?? null) : null,
      });
    }

    const effectiveL2 = getEffectiveL2(selectedUser);
    const newL2 = values.l2GroupId || null;
    if (newL2 !== effectiveL2) {
      addOrMergeChange({
        type: "REASSIGN_L2",
        userId: selectedUser.id,
        userName: selectedUser.name,
        newL2Id: newL2,
        newL2Name: newL2 ? (userMap.get(newL2)?.name ?? null) : null,
      });
    }

    setSelectedUser(null);
  };

  const handleMarkForDeletion = () => {
    if (!selectedUser) return;
    addOrMergeChange({
      type: "DELETE_USER",
      userId: selectedUser.id,
      userName: selectedUser.name,
      userEmail: selectedUser.email,
    });
    setSelectedUser(null);
  };

  // ─── Save ────────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await batchUpdateHierarchy(pendingChanges);
      if (result.errors.length > 0) {
        messageApi.warning(`${t("hierarchy.saved")} (${result.errors.length} errors)`);
      } else {
        messageApi.success(t("hierarchy.saved"));
      }
      setSaveModalOpen(false);
      setIsEditMode(false);
      setPendingChanges([]);
      const data = await getHierarchy();
      setUsers(data.users);
      const { nodes: n, edges: e, initialPositions } = buildGraph(data.users, onNodeClick, t, [], false);
      setNodes(n);
      setEdges(e);
      initialPositionsRef.current = initialPositions;
    } catch {
      messageApi.error(t("hierarchy.saveError"));
    } finally {
      setSaving(false);
    }
  };

  // ─── Change summary ──────────────────────────────────────────────────────────

  const updateChanges = pendingChanges.filter((c) => c.type === "UPDATE_USER") as Extract<HierarchyChange, { type: "UPDATE_USER" }>[];
  const deleteChanges = pendingChanges.filter((c) => c.type === "DELETE_USER") as Extract<HierarchyChange, { type: "DELETE_USER" }>[];
  const reassignChanges = pendingChanges.filter((c) => c.type === "REASSIGN_L1" || c.type === "REASSIGN_L2") as (Extract<HierarchyChange, { type: "REASSIGN_L1" }> | Extract<HierarchyChange, { type: "REASSIGN_L2" }>)[];

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "calc(100vh - 112px)" }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 112px)" }}>
      {contextHolder}

      {/* Toolbar */}
      <div
        style={{
          padding: "8px 0 12px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: isEditMode ? "#fffbe6" : undefined,
          borderRadius: isEditMode ? 6 : undefined,
          paddingLeft: isEditMode ? 12 : undefined,
          paddingRight: isEditMode ? 12 : undefined,
          marginBottom: isEditMode ? 4 : undefined,
        }}
      >
        <Title level={4} style={{ margin: 0, flex: 1 }}>{t("hierarchy.title")}</Title>

        {!isEditMode ? (
          <Space>
            <Button icon={<EditOutlined />} onClick={enterEditMode} size="small">
              {t("hierarchy.editMode")}
            </Button>
            <Button icon={<AimOutlined />} onClick={handleResetView} size="small">
              {t("hierarchy.resetView")}
            </Button>
            <Button icon={<UndoOutlined />} onClick={handleResetPositions} size="small">
              {t("hierarchy.resetPositions")}
            </Button>
          </Space>
        ) : (
          <Space>
            {pendingChanges.length > 0 && (
              <Badge count={pendingChanges.length} style={{ backgroundColor: "#faad14" }}>
                <Text type="warning" style={{ marginRight: 4 }}>{t("hierarchy.pendingChanges")}</Text>
              </Badge>
            )}
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={() => setSaveModalOpen(true)}
              disabled={pendingChanges.length === 0}
              size="small"
            >
              {t("hierarchy.saveChanges")}
            </Button>
            <Button
              icon={<UndoOutlined />}
              onClick={() => {
                setPendingChanges([]);
                rebuildGraph(users, [], true);
              }}
              disabled={pendingChanges.length === 0}
              size="small"
            >
              {t("hierarchy.resetChanges")}
            </Button>
            <Popconfirm
              title={t("hierarchy.discardChanges")}
              onConfirm={exitEditMode}
              disabled={pendingChanges.length === 0}
            >
              <Button
                icon={<CloseCircleOutlined />}
                size="small"
                danger
                onClick={pendingChanges.length === 0 ? exitEditMode : undefined}
              >
                {t("hierarchy.exitEditMode")}
              </Button>
            </Popconfirm>
            <Button icon={<AimOutlined />} onClick={handleResetView} size="small">
              {t("hierarchy.resetView")}
            </Button>
          </Space>
        )}
      </div>

      {/* React Flow Canvas */}
      <div style={{ flex: 1, borderRadius: 8, overflow: "hidden", border: `1px solid ${isEditMode ? "#faad14" : "#f0f0f0"}` }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          isValidConnection={isValidConnection}
          connectionMode={ConnectionMode.Loose}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.1}
          maxZoom={2}
          defaultEdgeOptions={{
            type: "smoothstep",
            animated: false,
          }}
          proOptions={{ hideAttribution: true }}
        >
          <Background />
          <Controls />
          <MiniMap
            nodeColor={minimapNodeColor}
            maskColor="rgba(0,0,0,0.08)"
            style={{ borderRadius: 8 }}
          />
        </ReactFlow>
      </div>

      {/* View Drawer (non-edit mode) */}
      <Drawer
        title={t("hierarchy.nodeDetails")}
        open={!!selectedUser && !isEditMode}
        onClose={() => setSelectedUser(null)}
        width={400}
      >
        {selectedUser && !isEditMode && (
          <div>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label={t("common.name")}>{selectedUser.name}</Descriptions.Item>
              <Descriptions.Item label={t("common.email")}>{selectedUser.email}</Descriptions.Item>
              <Descriptions.Item label={t("common.role")}>
                <Tag
                  color={
                    selectedUser.role === "ADMIN"
                      ? "purple"
                      : selectedUser.role === "L1_REFERRER"
                        ? "blue"
                        : selectedUser.role === "L2_GROUP"
                          ? "cyan"
                          : selectedUser.role === "BUYER"
                            ? "green"
                            : "orange"
                  }
                >
                  {t(`role.${selectedUser.role}`)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label={t("common.status")}>
                <Tag color={selectedUser.status === "ACTIVE" ? "success" : "error"}>
                  {t(`status.${selectedUser.status}`)}
                </Tag>
              </Descriptions.Item>
              {selectedUser.companyName && (
                <Descriptions.Item label={t("admin.company")}>{selectedUser.companyName}</Descriptions.Item>
              )}
              <Descriptions.Item label={t("tradeCredits.totalCredits")}>
                {selectedUser.tradeCreditCount}
              </Descriptions.Item>
              <Descriptions.Item label={t("common.created")}>
                {new Date(selectedUser.createdAt).toLocaleDateString()}
              </Descriptions.Item>
            </Descriptions>

            <Title level={5} style={{ marginTop: 16, marginBottom: 8 }}>
              {t("sidebar.downstream")}
            </Title>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label={t("admin.l1Referrer")}>
                {getRelatedName(selectedUser.l1ReferrerId) ?? "—"}
              </Descriptions.Item>
              <Descriptions.Item label={t("admin.l2Group")}>
                {getRelatedName(selectedUser.l2GroupId) ?? "—"}
              </Descriptions.Item>
              <Descriptions.Item label={t("admin.invitedBy")}>
                {getRelatedName(selectedUser.invitedById) ?? "—"}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 16 }}>
              <Button
                type="link"
                style={{ padding: 0 }}
                onClick={() => {
                  setSelectedUser(null);
                  navigate("/admin/users");
                }}
              >
                {t("hierarchy.viewInUsers")}
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Edit Drawer (edit mode) */}
      <Drawer
        title={
          <Space>
            <EditOutlined />
            {selectedUser?.name ?? ""}
          </Space>
        }
        open={!!selectedUser && isEditMode}
        onClose={() => setSelectedUser(null)}
        width={400}
      >
        {selectedUser && isEditMode && (
          <div>
            {isUserDeleted(selectedUser.id) && (
              <Tag color="error" style={{ marginBottom: 12 }}>{t("hierarchy.pendingDeletion")}</Tag>
            )}

            <Descriptions column={1} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label={t("common.email")}>{selectedUser.email}</Descriptions.Item>
              <Descriptions.Item label={t("common.role")}>
                <Tag
                  color={
                    selectedUser.role === "ADMIN"
                      ? "purple"
                      : selectedUser.role === "L1_REFERRER"
                        ? "blue"
                        : selectedUser.role === "L2_GROUP"
                          ? "cyan"
                          : selectedUser.role === "BUYER"
                            ? "green"
                            : "orange"
                  }
                >
                  {t(`role.${selectedUser.role}`)}
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <Form form={editForm} layout="vertical" disabled={isUserDeleted(selectedUser.id)}>
              <Form.Item label={t("common.name")} name="name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item label={t("admin.company")} name="companyName">
                <Input />
              </Form.Item>
              <Form.Item label={t("auth.operationLocation")} name="operationLocation">
                <Input />
              </Form.Item>
              <Form.Item label={t("auth.businessSector")} name="businessSector">
                <Input />
              </Form.Item>
              <Form.Item label={t("auth.companyWebsite")} name="companyWebsite">
                <Input />
              </Form.Item>
              <Form.Item label={t("common.status")} name="status">
                <Select
                  options={[
                    { label: t("status.ACTIVE"), value: "ACTIVE" },
                    { label: t("status.DISABLED"), value: "DISABLED" },
                  ]}
                />
              </Form.Item>

              {(selectedUser.role === "L2_GROUP" ||
                selectedUser.role === "BUYER" ||
                selectedUser.role === "SELLER") && (
                <Form.Item label={t("hierarchy.reassignL1")} name="l1ReferrerId">
                  <Select
                    allowClear
                    placeholder={t("hierarchy.noParent")}
                    options={l1Users.map((u) => ({
                      label: `${u.name}${u.companyName ? ` (${u.companyName})` : ""}`,
                      value: u.id,
                    }))}
                  />
                </Form.Item>
              )}

              {(selectedUser.role === "BUYER" || selectedUser.role === "SELLER") && (
                <Form.Item label={t("hierarchy.reassignL2")} name="l2GroupId">
                  <Select
                    allowClear
                    placeholder={t("hierarchy.noParent")}
                    options={l2Users.map((u) => ({
                      label: `${u.name}${u.companyName ? ` (${u.companyName})` : ""}`,
                      value: u.id,
                    }))}
                  />
                </Form.Item>
              )}
            </Form>

            <Space direction="vertical" style={{ width: "100%", marginTop: 8 }}>
              <Button
                type="primary"
                block
                onClick={handleApplyNodeChanges}
                disabled={isUserDeleted(selectedUser.id)}
              >
                {t("hierarchy.applyChanges")}
              </Button>

              <Popconfirm
                title={t("hierarchy.markForDeletion")}
                onConfirm={handleMarkForDeletion}
                disabled={isUserDeleted(selectedUser.id)}
              >
                <Button
                  danger
                  block
                  icon={<DeleteOutlined />}
                  disabled={isUserDeleted(selectedUser.id)}
                >
                  {t("hierarchy.deleteUserFromTree")}
                </Button>
              </Popconfirm>
            </Space>
          </div>
        )}
      </Drawer>

      {/* Save Confirmation Modal */}
      <Modal
        title={t("hierarchy.changeSummary")}
        open={saveModalOpen}
        onCancel={() => setSaveModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setSaveModalOpen(false)}>
            {t("hierarchy.continueEditing")}
          </Button>,
          <Button key="save" type="primary" loading={saving} onClick={handleSave}>
            {t("hierarchy.confirmSave")}
          </Button>,
        ]}
        width={520}
      >
        {updateChanges.length > 0 && (
          <>
            <Title level={5}>{t("hierarchy.userUpdates")}</Title>
            {updateChanges.map((c) => (
              <div key={c.userId} style={{ marginBottom: 4 }}>
                <Text strong>{c.userName}</Text> ({c.userEmail})
                <Text type="secondary"> — {Object.keys(c.fields).join(", ")}</Text>
              </div>
            ))}
          </>
        )}

        {deleteChanges.length > 0 && (
          <>
            <Title level={5} style={{ marginTop: 12 }}>
              <Text type="danger">{t("hierarchy.deletions")}</Text>
            </Title>
            {deleteChanges.map((c) => (
              <div key={c.userId} style={{ marginBottom: 4 }}>
                <Text delete type="danger">
                  {c.userName}
                </Text>{" "}
                ({c.userEmail})
              </div>
            ))}
          </>
        )}

        {reassignChanges.length > 0 && (
          <>
            <Title level={5} style={{ marginTop: 12 }}>{t("hierarchy.relationshipChanges")}</Title>
            {reassignChanges.map((c) => (
              <div key={`${c.type}-${c.userId}`} style={{ marginBottom: 4 }}>
                <Text strong>{c.userName}</Text>
                {" → "}
                {c.type === "REASSIGN_L1"
                  ? `L1: ${c.newL1Name ?? t("hierarchy.noParent")}`
                  : `L2: ${c.newL2Name ?? t("hierarchy.noParent")}`}
              </div>
            ))}
          </>
        )}

        <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid #f0f0f0" }}>
          <Text>
            {t("hierarchy.totalChanges", { count: pendingChanges.length })}
          </Text>
        </div>
      </Modal>
    </div>
  );
}

export default function HierarchyPage() {
  return (
    <ReactFlowProvider>
      <HierarchyFlow />
    </ReactFlowProvider>
  );
}
