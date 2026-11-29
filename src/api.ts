/// <reference types="vite/client" />
import type { PartnerOrder } from './partnerData';
import type { PartnerRole } from './partnerData';
import type { MartProduct, MartStore } from './martData';

const fallbackBase = 'http://127.0.0.1:5100/api/v1';

export const API_BASE = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? fallbackBase
).replace(/\/$/, '');

const TOKEN_KEY = 'orderMachi.partnerToken';

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token: string | null): void => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  token?: string | null;
};

type ApiEnvelope<T> = { success: boolean; message?: string; data: T };

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = options.token !== undefined ? options.token : getToken();
  if (options.auth && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('Cannot reach the Order Machi API. Is the server running on port 5100?', 0);
  }

  let payload: ApiEnvelope<T> & { message?: string } | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T> & { message?: string };
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    throw new ApiError(payload?.message ?? `Request failed (${response.status})`, response.status);
  }

  return payload.data;
};

export type ApiPartner = {
  id: string;
  role: PartnerRole;
  name: string;
  businessName: string;
  phone: string;
  city: string;
  isOnline: boolean;
  rating: number;
  catalogue: Record<string, boolean>;
  menu: ApiRestaurantMenuItem[];
};

export type ApiOrder = {
  id: string;
  kind: 'food' | 'mart';
  vendor: string;
  customer: string;
  address: string;
  city: string;
  items: number;
  amount: number;
  payout: number;
  status: PartnerOrder['status'];
  placedAt: string;
};

export type CreateOrderInput = {
  kind: 'food' | 'mart';
  vendor: string;
  customerName: string;
  customerPhone?: string;
  address: string;
  city: string;
  /* `id` is the menu item id; it lets the API match partner dishes that share a name. */
  items: { id?: string; name: string; qty: number; price: number }[];
};

const CUSTOMER_TOKEN_KEY = 'orderMachi.customerToken';

export const getCustomerToken = (): string | null => {
  try {
    return localStorage.getItem(CUSTOMER_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setCustomerToken = (token: string | null): void => {
  try {
    if (token) localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    else localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
};

const ADMIN_TOKEN_KEY = 'orderMachi.adminToken';

export const getAdminToken = (): string | null => {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAdminToken = (token: string | null): void => {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
};

export type AdminProfile = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'super_admin';
};

export type AdminOrder = {
  id: string;
  kind: 'food' | 'mart';
  vendor: string;
  customer: string;
  address?: string;
  city: string;
  items?: number;
  amount: number;
  payout?: number;
  status: PartnerOrder['status'];
  placedAt: string;
};

export type AdminPartner = {
  id: string;
  role: PartnerRole;
  name: string;
  businessName: string;
  phone: string;
  city: string;
  isActive: boolean;
  isOnline: boolean;
  rating: number;
  createdAt: string;
  orders: number;
  revenue: number;
};

export type AdminOverview = {
  customers: number;
  partners: { restaurant: number; store: number; rider: number; total: number; active: number };
  orders: { total: number; today: number; active: number; completed: number; cancelled: number };
  revenue: { total: number; today: number; commission: number; payouts: number };
  recentOrders: AdminOrder[];
};

export type ApiCustomer = {
  id: string;
  name: string;
  phone: string;
  addresses: { id: string; label: string; line: string; area: string; city: string }[];
  walletBalance: number;
};

export type CustomerStats = { total: number; active: number; delivered: number };

export type CustomerOrder = {
  id: string;
  kind: 'food' | 'mart';
  vendor: string;
  status: PartnerOrder['status'];
  amount: number;
  address: string;
  city: string;
  items: { name: string; qty: number; price: number }[];
  placedAt: string;
  deliveredAt: string | null;
};

export type ApiTrack = {
  id: string;
  kind: 'food' | 'mart';
  vendor: string;
  status: PartnerOrder['status'];
  city: string;
  address: string;
  placedAt: string;
  destination: { lat: number; lng: number };
  store: { lat: number; lng: number };
  rider: { name: string; city: string; rating: number } | null;
  riderLocation: { lat: number; lng: number; at: string } | null;
  statusHistory: { status: PartnerOrder['status']; at: string }[];
};

export type ApiMartStore = {
  id: string;
  name: string;
  city: string;
  rating: number;
};

export type ApiMartCatalogue = {
  stores: MartStore[];
  products: MartProduct[];
};

export type ApiRestaurantMenuItem = {
  id: string;
  name: string;
  price: number;
  description: string;
  veg: boolean;
  category: string;
};

export type ApiRestaurant = {
  id: string;
  name: string;
  city: string;
  rating: number;
  menu: ApiRestaurantMenuItem[];
};

export type SignupInput = {
  role: PartnerRole;
  name: string;
  businessName: string;
  phone: string;
  city: string;
  password: string;
};

const relativeTime = (iso: string): string => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

export const toPartnerOrder = (order: ApiOrder): PartnerOrder => ({
  id: order.id,
  kind: order.kind,
  vendor: order.vendor,
  customer: order.customer,
  address: order.address,
  city: order.city,
  items: order.items,
  amount: order.amount,
  payout: order.payout,
  status: order.status,
  placedAt: relativeTime(order.placedAt),
});

export const foodApi = {
  signup: (input: SignupInput) =>
    request<{ partner: ApiPartner; token: string }>('/food/partners/signup', {
      method: 'POST',
      body: input,
    }),
  login: (phone: string, password: string) =>
    request<{ partner: ApiPartner; token: string }>('/food/partners/login', {
      method: 'POST',
      body: { phone, password },
    }),
  me: () => request<{ partner: ApiPartner }>('/food/partners/me', { auth: true }),
  partnerCatalogue: () =>
    request<{ products: MartProduct[] }>('/food/partners/me/catalogue', { auth: true }),
  stores: () => request<{ stores: ApiMartStore[] }>('/food/stores'),
  restaurants: () => request<{ restaurants: ApiRestaurant[] }>('/food/restaurants'),
  instamartCatalogue: () => request<ApiMartCatalogue>('/food/instamart'),
  orders: () => request<{ orders: ApiOrder[] }>('/food/orders', { auth: true }),
  updateOrderStatus: (orderNo: string, status: string) =>
    request<{ order: ApiOrder }>(`/food/orders/${orderNo}/status`, {
      method: 'PATCH',
      auth: true,
      body: { status },
    }),
  createOrder: (input: CreateOrderInput, customerToken?: string | null) =>
    request<{ order: ApiOrder }>('/food/orders', {
      method: 'POST',
      body: input,
      auth: Boolean(customerToken),
      token: customerToken ?? null,
    }),
  updateCatalogue: (itemId: string, available: boolean) =>
    request<{ catalogue: Record<string, boolean> }>('/food/partners/me/catalogue', {
      method: 'PATCH',
      auth: true,
      body: { itemId, available },
    }),
  updateCataloguePrice: (sku: string, input: { price: number; mrp: number }) =>
    request<{ product: MartProduct }>(`/food/partners/me/catalogue/${encodeURIComponent(sku)}`, {
      method: 'PATCH',
      auth: true,
      body: input,
    }),
  setAvailability: (isOnline: boolean) =>
    request<{ isOnline: boolean }>('/food/partners/me/availability', {
      method: 'PATCH',
      auth: true,
      body: { isOnline },
    }),
  trackOrder: (orderNo: string) =>
    request<{ order: ApiTrack }>(`/food/orders/${orderNo}/track`),
  sendLocation: (orderNo: string, lat: number, lng: number) =>
    request<{ lat: number; lng: number; at: string }>(`/food/orders/${orderNo}/location`, {
      method: 'PATCH',
      auth: true,
      body: { lat, lng },
    }),
};

const customerCall = <T>(path: string, options: Omit<RequestOptions, 'token'> = {}) =>
  request<T>(path, { ...options, auth: true, token: getCustomerToken() });

export const customerApi = {
  signup: (input: { name: string; phone: string; password: string }) =>
    request<{ customer: ApiCustomer; token: string }>('/food/customers/signup', {
      method: 'POST',
      body: input,
    }),
  login: (phone: string, password: string) =>
    request<{ customer: ApiCustomer; token: string }>('/food/customers/login', {
      method: 'POST',
      body: { phone, password },
    }),
  me: () => customerCall<{ customer: ApiCustomer; stats: CustomerStats }>('/food/customers/me'),
  orders: () => customerCall<{ orders: CustomerOrder[] }>('/food/customers/me/orders'),
  addAddress: (input: { label: string; line: string; area: string; city: string }) =>
    customerCall<{ customer: ApiCustomer }>('/food/customers/me/addresses', {
      method: 'POST',
      body: input,
    }),
  updateAddress: (id: string, input: { label: string; line: string; area: string; city: string }) =>
    customerCall<{ customer: ApiCustomer }>(`/food/customers/me/addresses/${id}`, {
      method: 'PATCH',
      body: input,
    }),
  removeAddress: (id: string) =>
    customerCall<{ customer: ApiCustomer }>(`/food/customers/me/addresses/${id}`, {
      method: 'DELETE',
    }),
};

const adminCall = <T>(path: string, options: Omit<RequestOptions, 'token'> = {}) =>
  request<T>(path, { ...options, auth: true, token: getAdminToken() });

export const adminApi = {
  login: (email: string, password: string) =>
    request<{ admin: AdminProfile; token: string }>('/food/admin/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: () => adminCall<{ admin: AdminProfile }>('/food/admin/me'),
  overview: () => adminCall<AdminOverview>('/food/admin/overview'),
  partners: (role?: PartnerRole) =>
    adminCall<{ partners: AdminPartner[] }>(
      role ? `/food/admin/partners?role=${role}` : '/food/admin/partners',
    ),
  setPartnerStatus: (id: string, isActive: boolean) =>
    adminCall<{ partner: AdminPartner }>(`/food/admin/partners/${id}/status`, {
      method: 'PATCH',
      body: { isActive },
    }),
  orders: (filter: { kind?: 'food' | 'mart'; status?: string } = {}) => {
    const params = new URLSearchParams();
    if (filter.kind) params.set('kind', filter.kind);
    if (filter.status) params.set('status', filter.status);
    const query = params.toString();
    return adminCall<{ orders: AdminOrder[] }>(`/food/admin/orders${query ? `?${query}` : ''}`);
  },
};
