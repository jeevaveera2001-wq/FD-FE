export type PartnerRole = 'restaurant' | 'store' | 'rider';

export type PartnerMenuItem = {
  id: string;
  name: string;
  price: number;
  description: string;
  veg: boolean;
  category: string;
};

export type Partner = {
  id: string;
  role: PartnerRole;
  name: string;
  businessName: string;
  phone: string;
  city: string;
  isOnline: boolean;
  rating: number;
  catalogue: Record<string, boolean>;
  menu: PartnerMenuItem[];
};

export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'picked'
  | 'delivered'
  | 'cancelled';

export type PartnerOrder = {
  id: string;
  kind: 'food' | 'mart';
  vendor: string;
  customer: string;
  address: string;
  city: string;
  items: number;
  amount: number;
  status: OrderStatus;
  placedAt: string;
  payout: number;
};

export const partnerRoles: {
  id: PartnerRole;
  title: string;
  tagline: string;
  emoji: string;
  perks: string[];
}[] = [
  {
    id: 'restaurant',
    title: 'Restaurant partner',
    tagline: 'List your restaurant and take online orders.',
    emoji: '🍽️',
    perks: ['Live order dashboard', 'Menu & availability control', 'Weekly payouts'],
  },
  {
    id: 'store',
    title: 'Store partner',
    tagline: 'Sell groceries, vegetables or medicines on Instamart.',
    emoji: '🛒',
    perks: ['Instant delivery orders', 'Catalogue & stock control', 'Settlement reports'],
  },
  {
    id: 'rider',
    title: 'Rider partner',
    tagline: 'Deliver food and Instamart orders in your city.',
    emoji: '🛵',
    perks: ['Flexible timings', 'Daily earnings', 'Delivery incentives'],
  },
];

export const seedOrders: PartnerOrder[] = [
  {
    id: 'FD2041',
    kind: 'food',
    vendor: 'Meghana Foods',
    customer: 'Arun Kumar',
    address: '12, Bharathi Street, Fairlands',
    city: 'Salem',
    items: 2,
    amount: 648,
    status: 'new',
    placedAt: '2 mins ago',
    payout: 34,
  },
  {
    id: 'FD2042',
    kind: 'food',
    vendor: 'Truffles',
    customer: 'Divya S',
    address: '45, Anna Nagar Main Road',
    city: 'Salem',
    items: 3,
    amount: 875,
    status: 'accepted',
    placedAt: '6 mins ago',
    payout: 38,
  },
  {
    id: 'FD2043',
    kind: 'food',
    vendor: 'MTR 1924',
    customer: 'Karthik R',
    address: '7, Four Roads, Near Bus Stand',
    city: 'Dharmapuri',
    items: 1,
    amount: 349,
    status: 'preparing',
    placedAt: '11 mins ago',
    payout: 30,
  },
  {
    id: 'FD2044',
    kind: 'food',
    vendor: 'Punjabi Rasoi',
    customer: 'Nithya M',
    address: '23, Bargur Road',
    city: 'Krishnagiri',
    items: 4,
    amount: 1240,
    status: 'ready',
    placedAt: '16 mins ago',
    payout: 45,
  },
  {
    id: 'FD2045',
    kind: 'food',
    vendor: "Domino's Pizza",
    customer: 'Vignesh P',
    address: '18, Five Roads, Salem',
    city: 'Salem',
    items: 2,
    amount: 798,
    status: 'picked',
    placedAt: '21 mins ago',
    payout: 32,
  },
  {
    id: 'FD2046',
    kind: 'food',
    vendor: 'Beijing Bites',
    customer: 'Sandhya K',
    address: '5, Pennagaram Road',
    city: 'Dharmapuri',
    items: 2,
    amount: 468,
    status: 'delivered',
    placedAt: '38 mins ago',
    payout: 30,
  },
  {
    id: 'FD2047',
    kind: 'food',
    vendor: 'Sweet Truth',
    customer: 'Hari Prasad',
    address: '31, Hosur Road',
    city: 'Krishnagiri',
    items: 3,
    amount: 397,
    status: 'delivered',
    placedAt: '52 mins ago',
    payout: 28,
  },
  {
    id: 'IM3041',
    kind: 'mart',
    vendor: 'Sri Balaji Supermarket',
    customer: 'Priya R',
    address: '9, Hasthampatti Main Road',
    city: 'Salem',
    items: 6,
    amount: 742,
    status: 'new',
    placedAt: '3 mins ago',
    payout: 36,
  },
  {
    id: 'IM3042',
    kind: 'mart',
    vendor: 'MedPlus Pharmacy',
    customer: 'Suresh B',
    address: '14, Kaveripattinam Road',
    city: 'Krishnagiri',
    items: 2,
    amount: 168,
    status: 'preparing',
    placedAt: '9 mins ago',
    payout: 30,
  },
  {
    id: 'IM3043',
    kind: 'mart',
    vendor: 'Dharmapuri Fresh Farm',
    customer: 'Lakshmi V',
    address: '22, Krishnagiri Road',
    city: 'Dharmapuri',
    items: 5,
    amount: 386,
    status: 'ready',
    placedAt: '14 mins ago',
    payout: 29,
  },
  {
    id: 'IM3044',
    kind: 'mart',
    vendor: 'Amma Daily Needs',
    customer: 'Mohan D',
    address: '3, Suramangalam',
    city: 'Salem',
    items: 3,
    amount: 512,
    status: 'delivered',
    placedAt: '44 mins ago',
    payout: 31,
  },
];

export const statusLabel: Record<OrderStatus, string> = {
  new: 'New order',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  picked: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
