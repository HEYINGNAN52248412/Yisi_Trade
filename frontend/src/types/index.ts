export type Role = "ADMIN" | "L1_REFERRER" | "L2_GROUP" | "BUYER" | "SELLER";

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  companyName?: string | null;
  operationLocation?: string | null;
  businessSector?: string | null;
  companyWebsite?: string | null;
  emailVerified: boolean;
  status: "ACTIVE" | "DISABLED";
  languagePreference: string;
  createdAt: string;
  updatedAt: string;
  invitedBy?: { id: string; name: string; email: string } | null;
  l1Referrer?: { id: string; name: string; email: string } | null;
  l2Group?: { id: string; name: string; email: string } | null;
}

export interface Invite {
  id: string;
  code: string;
  role: Role;
  createdById: string;
  createdBy?: { id: string; name: string; email: string };
  expiresAt: string;
  usedById?: string | null;
  usedBy?: { id: string; name: string; email: string } | null;
  l1ReferrerId?: string | null;
  l2GroupId?: string | null;
  status: "PENDING" | "USED" | "EXPIRED";
  createdAt: string;
  shareableLink?: string;
}

export interface BuyIntent {
  id: string;
  buyerId: string;
  buyer?: { id: string; name: string; companyName?: string | null; email?: string };
  product: string;
  quantity: string;
  budgetRange: string;
  deliveryRequirements?: string | null;
  notes?: string | null;
  status: "PENDING" | "MATCHED" | "CANCELLED";
  createdAt: string;
}

export interface SellIntent {
  id: string;
  sellerId: string;
  seller?: { id: string; name: string; companyName?: string | null; email?: string };
  product: string;
  capacity: string;
  priceRange: string;
  shippingCapability?: string | null;
  notes?: string | null;
  status: "PENDING" | "MATCHED" | "CANCELLED";
  createdAt: string;
}

export interface Checklist {
  id: string;
  orderId: string;
  paymentMethod?: string | null;
  paymentStatus: "PENDING" | "AGREED" | "DISPUTED";
  shippingPayment?: string | null;
  shippingStatus: "PENDING" | "AGREED" | "DISPUTED";
  companyInfoBuyer?: string | null;
  companyInfoSeller?: string | null;
  risksChallenges?: string | null;
  adminNotes?: string | null;
  updatedAt: string;
  updatedById?: string | null;
  updatedBy?: { id: string; name: string } | null;
}

export interface Order {
  id: string;
  buyIntentId: string;
  sellIntentId: string;
  buyerId: string;
  sellerId: string;
  buyIntent?: BuyIntent;
  sellIntent?: SellIntent;
  buyer?: { id: string; name: string; email?: string; companyName?: string | null };
  seller?: { id: string; name: string; email?: string; companyName?: string | null };
  status: "MATCHED" | "IN_PROGRESS" | "MEETING_SCHEDULED" | "COMPLETED" | "CANCELLED";
  checklist?: Checklist | null;
  messages?: MessageItem[];
  createdAt: string;
  updatedAt: string;
}

export interface MessageItem {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  read: boolean;
  orderId?: string | null;
  createdAt: string;
  sender: { id: string; name: string; role: string };
  recipient: { id: string; name: string; role: string };
}

export interface Conversation {
  partnerId: string;
  partnerName: string;
  partnerEmail: string;
  unreadCount: number;
  messages: MessageItem[];
}

export interface PairingBoardData {
  buyIntents: BuyIntent[];
  sellIntents: SellIntent[];
  existingMatches: {
    id: string;
    buyIntentId: string;
    sellIntentId: string;
    status: string;
  }[];
}

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };
