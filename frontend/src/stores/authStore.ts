import { create } from "zustand";
import client from "../api/client";

interface User {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "L1_REFERRER" | "L2_GROUP" | "BUYER" | "SELLER";
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
  emailVerified: boolean;
  status: string;
  languagePreference: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

interface RegisterData {
  inviteCode: string;
  email: string;
  password: string;
  name: string;
  companyName?: string;
  operationLocation?: string;
  businessSector?: string;
  companyWebsite?: string;
}

type RoleKey = "admin" | "l1_referrer" | "l2_group" | "buyer" | "seller";
const ROLE_KEYS: RoleKey[] = ["admin", "l1_referrer", "l2_group", "buyer", "seller"];

function getTokenKey(role: RoleKey): string {
  return `yisi_token_${role}`;
}

const PATH_TO_ROLE: Record<string, RoleKey> = {
  "/admin": "admin",
  "/l1": "l1_referrer",
  "/l2": "l2_group",
  "/buyer": "buyer",
  "/seller": "seller",
};

function getRoleFromPath(path: string): RoleKey | null {
  for (const [prefix, role] of Object.entries(PATH_TO_ROLE)) {
    if (path.startsWith(prefix)) return role;
  }
  return null;
}

function resolveToken(path: string): { token: string; role: RoleKey } | null {
  const role = getRoleFromPath(path);
  if (role) {
    const token = localStorage.getItem(getTokenKey(role));
    if (token) return { token, role };
    return null;
  }
  // For /login, /register, / — try all keys in priority order
  for (const r of ROLE_KEYS) {
    const token = localStorage.getItem(getTokenKey(r));
    if (token) return { token, role: r };
  }
  return null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  loading: true,

  login: async (email: string, password: string) => {
    const res = await client.post("/auth/login", { email, password });
    const { token, user } = res.data.data;
    localStorage.setItem(getTokenKey(user.role.toLowerCase() as RoleKey), token);
    set({ token, user, loading: false });
  },

  register: async (data: RegisterData) => {
    const res = await client.post("/auth/register", data);
    const { token, user } = res.data.data;
    localStorage.setItem(getTokenKey(user.role.toLowerCase() as RoleKey), token);
    set({ token, user, loading: false });
  },

  logout: () => {
    const { user } = get();
    if (user) {
      localStorage.removeItem(getTokenKey(user.role.toLowerCase() as RoleKey));
    } else {
      const role = getRoleFromPath(window.location.pathname);
      if (role) localStorage.removeItem(getTokenKey(role));
    }
    set({ user: null, token: null, loading: false });
  },

  checkAuth: async () => {
    const resolved = resolveToken(window.location.pathname);
    if (!resolved) {
      set({ loading: false });
      return;
    }
    const { token, role } = resolved;
    // Set token in store before API call so the axios interceptor can use it
    set({ token });
    try {
      const res = await client.get("/auth/me");
      set({ user: res.data.data, token, loading: false });
    } catch {
      localStorage.removeItem(getTokenKey(role));
      set({ user: null, token: null, loading: false });
    }
  },
}));
