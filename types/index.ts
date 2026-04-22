export type UserRole = 'ADMIN' | 'MANAGER' | 'OPERATOR';
export type ProjectType = 'DOOR' | 'GATE' | 'WINDOW_GRILL' | 'ROOF_FRAME' | 'METAL_BOX' | 'CUSTOM';
export type ProjectStatus = 'LEAD' | 'MEASUREMENT_PENDING' | 'QUOTE_DRAFT' | 'QUOTE_SENT' | 'QUOTE_ACCEPTED' | 'IN_PRODUCTION' | 'READY_FOR_DELIVERY' | 'DELIVERED' | 'CLOSED' | 'CANCELLED';
export type QuoteStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY' | 'CHEQUE' | 'OTHER';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  _count?: { projects: number };
}

export interface Project {
  id: string;
  reference: string;
  customerId: string;
  customer?: Customer;
  type: ProjectType;
  title: string;
  description?: string;
  status: ProjectStatus;
  widthM?: string;
  heightM?: string;
  areaM2?: string;
  quantity: number;
  desiredMarginPercent?: string;
  estimatedPrice?: string;
  actualCost?: string;
  expectedDeliveryDate?: string;
  createdAt: string;
  quotes?: Quote[];
  payments?: Payment[];
}

export interface QuoteLine {
  id: string;
  label: string;
  category: string;
  unit?: string;
  quantity: string;
  unitPrice: string;
  totalPrice: string;
  computed: boolean;
}

export interface Quote {
  id: string;
  projectId: string;
  version: number;
  status: QuoteStatus;
  subtotalMaterial: string;
  subtotalLabor: string;
  subtotalOther: string;
  marginPercent: string;
  marginAmount: string;
  totalAmount: string;
  notes?: string;
  lines: QuoteLine[];
  createdAt: string;
  project?: Project;
}

export interface Payment {
  id: string;
  projectId: string;
  amount: string;
  method: PaymentMethod;
  paidAt: string;
  reference?: string;
  note?: string;
}

export interface PricingItem {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  ruleType: string;
  unitPrice: string;
  active: boolean;
}

export interface DashboardSummary {
  projectsInProgress: number;
  totalSigned: number;
  totalCollected: number;
  totalRemaining: number;
}
