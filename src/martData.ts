export type MartCategory =
  | 'Vegetables & Fruits'
  | 'Groceries'
  | 'Dairy & Bakery'
  | 'Medicines'
  | 'Beverages'
  | 'Snacks'
  | 'Personal Care'
  | 'Household';

export type MartProduct = {
  id: string;
  name: string;
  unit: string;
  price: number;
  mrp: number;
  category: MartCategory;
  emoji: string;
  image?: string;
  storeId: string;
  tint: string;
};

export type MartStore = {
  id: string;
  name: string;
  type: string;
  city: string;
  rating: number;
  minutes: number;
};

export const martCategories: { id: MartCategory | 'All'; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Vegetables & Fruits', label: 'Vegetables & Fruits' },
  { id: 'Groceries', label: 'Groceries' },
  { id: 'Dairy & Bakery', label: 'Dairy & Bakery' },
  { id: 'Medicines', label: 'Medicines' },
  { id: 'Beverages', label: 'Beverages' },
  { id: 'Snacks', label: 'Snacks' },
  { id: 'Personal Care', label: 'Personal Care' },
  { id: 'Household', label: 'Household' },
];

/** Original product photography, keyed by product name so partner starter catalogues reuse it. */
const martProductImages: Record<string, string> = {
  Apple: '/images/mart/products/apple.jpg',
  'Aashirvaad Atta': '/images/mart/products/atta.jpg',
  'Amul Milk': '/images/mart/products/milk.jpg',
  Banana: '/images/mart/products/banana.jpg',
  'Band-Aid': '/images/mart/products/band-aid.jpg',
  'Bath Soap': '/images/mart/products/soap.jpg',
  Beans: '/images/mart/products/beans.jpg',
  Bread: '/images/mart/products/bread.jpg',
  Butter: '/images/mart/products/butter.jpg',
  Carrot: '/images/mart/products/carrot.jpg',
  'Cough Syrup': '/images/mart/products/cough-syrup.jpg',
  Curd: '/images/mart/products/curd.jpg',
  'Detergent Powder': '/images/mart/products/detergent.jpg',
  'Dettol Antiseptic': '/images/mart/products/antiseptic.jpg',
  'Digital Thermometer': '/images/mart/products/thermometer.jpg',
  'Dishwash Liquid': '/images/mart/products/dishwash.jpg',
  Eggs: '/images/mart/products/eggs.jpg',
  'Filter Coffee': '/images/mart/products/coffee.jpg',
  'Floor Cleaner': '/images/mart/products/floor-cleaner.jpg',
  'Marie Biscuits': '/images/mart/products/biscuits.jpg',
  'Mineral Water': '/images/mart/products/water.jpg',
  Mixture: '/images/mart/products/mixture.jpg',
  Onion: '/images/mart/products/onion.jpg',
  'Orange Juice': '/images/mart/products/orange-juice.jpg',
  'ORS Sachet': '/images/mart/products/ors.jpg',
  Paneer: '/images/mart/products/paneer.jpg',
  'Paracetamol 500 mg': '/images/mart/products/paracetamol.jpg',
  Potato: '/images/mart/products/potato.jpg',
  'Potato Chips': '/images/mart/products/chips.jpg',
  Salt: '/images/mart/products/salt.jpg',
  Shampoo: '/images/mart/products/shampoo.jpg',
  'Sona Masoori Rice': '/images/mart/products/rice.jpg',
  Spinach: '/images/mart/products/spinach.jpg',
  Sugar: '/images/mart/products/sugar.jpg',
  'Sunflower Oil': '/images/mart/products/sunflower-oil.jpg',
  'Tea Powder': '/images/mart/products/tea.jpg',
  Tomato: '/images/mart/products/tomato.jpg',
  'Toor Dal': '/images/mart/products/toor-dal.jpg',
  Toothpaste: '/images/mart/products/toothpaste.jpg',
  'Turmeric Powder': '/images/mart/products/turmeric.jpg',
  'Vitamin C Tablets': '/images/mart/products/vitamin-c.jpg',
};

export const martCategoryImages: Record<MartCategory, string> = {
  'Vegetables & Fruits': '/images/mart/categories/vegetables.jpg',
  Groceries: '/images/mart/categories/groceries.jpg',
  'Dairy & Bakery': '/images/mart/categories/dairy.jpg',
  Medicines: '/images/mart/categories/medicines.jpg',
  Beverages: '/images/mart/categories/beverages.jpg',
  Snacks: '/images/mart/categories/snacks.jpg',
  'Personal Care': '/images/mart/categories/personal-care.jpg',
  Household: '/images/mart/categories/household.jpg',
};

export const martStores: MartStore[] = [
  { id: 's1', name: 'Sri Balaji Supermarket', type: 'Grocery', city: 'Salem', rating: 4.4, minutes: 12 },
  { id: 's2', name: 'Dharmapuri Fresh Farm', type: 'Vegetables & Fruits', city: 'Dharmapuri', rating: 4.3, minutes: 15 },
  { id: 's3', name: 'MedPlus Pharmacy', type: 'Medicines', city: 'Krishnagiri', rating: 4.6, minutes: 18 },
  { id: 's4', name: 'Amma Daily Needs', type: 'Grocery', city: 'Salem', rating: 4.2, minutes: 14 },
  { id: 's5', name: 'Green Leaf Veggies', type: 'Vegetables & Fruits', city: 'Dharmapuri', rating: 4.5, minutes: 16 },
  { id: 's6', name: 'Krishnagiri Wellness Pharmacy', type: 'Medicines', city: 'Krishnagiri', rating: 4.4, minutes: 20 },
  { id: 's7', name: 'Salem Snack Mart', type: 'Snacks & Beverages', city: 'Salem', rating: 4.1, minutes: 13 },
  { id: 's8', name: 'Dharmapuri Home Care', type: 'Household', city: 'Dharmapuri', rating: 4.2, minutes: 19 },
];

const product = (
  id: string,
  name: string,
  unit: string,
  price: number,
  mrp: number,
  category: MartCategory,
  emoji: string,
  storeId: string,
  tint: string,
): MartProduct => ({
  id,
  name,
  unit,
  price,
  mrp,
  category,
  emoji,
  image: martProductImages[name],
  storeId,
  tint,
});

export const martProducts: MartProduct[] = [
  product('p1', 'Tomato', '1 kg', 32, 45, 'Vegetables & Fruits', '🍅', 's2', '#fdecec'),
  product('p2', 'Onion', '1 kg', 38, 50, 'Vegetables & Fruits', '🧅', 's2', '#f6efe4'),
  product('p3', 'Potato', '1 kg', 34, 45, 'Vegetables & Fruits', '🥔', 's5', '#f6efe0'),
  product('p4', 'Carrot', '500 g', 28, 40, 'Vegetables & Fruits', '🥕', 's5', '#fdeee4'),
  product('p5', 'Beans', '500 g', 30, 38, 'Vegetables & Fruits', '🫛', 's5', '#eaf6ea'),
  product('p6', 'Banana', '6 pcs', 45, 55, 'Vegetables & Fruits', '🍌', 's2', '#fdf6e3'),
  product('p7', 'Apple', '4 pcs', 120, 150, 'Vegetables & Fruits', '🍎', 's2', '#fdecec'),
  product('p8', 'Spinach', '1 bunch', 20, 28, 'Vegetables & Fruits', '🥬', 's5', '#e9f6ec'),
  product('p9', 'Sona Masoori Rice', '5 kg', 420, 520, 'Groceries', '🍚', 's1', '#f4f1e8'),
  product('p10', 'Aashirvaad Atta', '5 kg', 285, 340, 'Groceries', '🌾', 's1', '#f6f0e2'),
  product('p11', 'Toor Dal', '1 kg', 165, 190, 'Groceries', '🫘', 's4', '#f7f0e0'),
  product('p12', 'Sunflower Oil', '1 L', 145, 170, 'Groceries', '🛢️', 's1', '#fdf6df'),
  product('p13', 'Sugar', '1 kg', 48, 55, 'Groceries', '🧂', 's4', '#f5f5f5'),
  product('p14', 'Salt', '1 kg', 28, 32, 'Groceries', '🧂', 's4', '#f5f5f5'),
  product('p15', 'Turmeric Powder', '100 g', 38, 45, 'Groceries', '🟡', 's4', '#fdf5dc'),
  product('p16', 'Amul Milk', '500 ml', 28, 30, 'Dairy & Bakery', '🥛', 's1', '#eef4fb'),
  product('p17', 'Curd', '400 g', 35, 40, 'Dairy & Bakery', '🍶', 's4', '#f4f7fb'),
  product('p18', 'Paneer', '200 g', 95, 110, 'Dairy & Bakery', '🧀', 's1', '#fdf7e6'),
  product('p19', 'Eggs', '6 pcs', 42, 48, 'Dairy & Bakery', '🥚', 's1', '#faf4e8'),
  product('p20', 'Butter', '100 g', 62, 70, 'Dairy & Bakery', '🧈', 's1', '#fdf6e0'),
  product('p21', 'Bread', '400 g', 45, 50, 'Dairy & Bakery', '🍞', 's7', '#f8eedd'),
  product('p22', 'Paracetamol 500 mg', '10 tablets', 25, 32, 'Medicines', '💊', 's3', '#eef2fb'),
  product('p23', 'Vitamin C Tablets', '20 tablets', 95, 120, 'Medicines', '🧡', 's3', '#fdf1e6'),
  product('p24', 'ORS Sachet', '1 sachet', 22, 25, 'Medicines', '🧂', 's6', '#eef6ef'),
  product('p25', 'Dettol Antiseptic', '125 ml', 78, 92, 'Medicines', '🧴', 's3', '#f0f6ee'),
  product('p26', 'Digital Thermometer', '1 unit', 210, 260, 'Medicines', '🌡️', 's6', '#eef2fb'),
  product('p27', 'Band-Aid', '20 strips', 45, 55, 'Medicines', '🩹', 's6', '#fdf0ee'),
  product('p28', 'Cough Syrup', '100 ml', 110, 130, 'Medicines', '🍯', 's3', '#fbf2e2'),
  product('p29', 'Tea Powder', '250 g', 130, 155, 'Beverages', '🍵', 's7', '#eef6ea'),
  product('p30', 'Filter Coffee', '200 g', 155, 180, 'Beverages', '☕', 's7', '#f5ece2'),
  product('p31', 'Orange Juice', '1 L', 110, 130, 'Beverages', '🧃', 's1', '#fdf1e3'),
  product('p32', 'Mineral Water', '1 L', 20, 22, 'Beverages', '💧', 's4', '#eef6fb'),
  product('p33', 'Mixture', '200 g', 55, 65, 'Snacks', '🥨', 's7', '#fdf3e3'),
  product('p34', 'Marie Biscuits', '250 g', 40, 45, 'Snacks', '🍪', 's7', '#f8f0e2'),
  product('p35', 'Potato Chips', '90 g', 30, 35, 'Snacks', '🥔', 's7', '#fdf6e6'),
  product('p36', 'Bath Soap', '4 x 100 g', 120, 150, 'Personal Care', '🧼', 's4', '#f1f6f9'),
  product('p37', 'Shampoo', '180 ml', 145, 175, 'Personal Care', '🧴', 's4', '#f3eefa'),
  product('p38', 'Toothpaste', '100 g', 95, 110, 'Personal Care', '🪥', 's4', '#eef6fb'),
  product('p39', 'Dishwash Liquid', '500 ml', 99, 120, 'Household', '🧽', 's8', '#eef7f4'),
  product('p40', 'Detergent Powder', '1 kg', 180, 220, 'Household', '🧺', 's8', '#eef3fa'),
  product('p41', 'Floor Cleaner', '1 L', 145, 170, 'Household', '🧹', 's8', '#f0f7f1'),
];

/**
 * Store partners registered through the partner portal get a starter essentials
 * catalogue so customers can order from them right after signup.
 */
export const partnerStoreId = (id: string) => `partner-${id}`;

const starterTemplate: Omit<MartProduct, 'id' | 'storeId'>[] = [
  { name: 'Tomato', unit: '1 kg', price: 32, mrp: 45, category: 'Vegetables & Fruits', emoji: '🍅', tint: '#fdecec' },
  { name: 'Onion', unit: '1 kg', price: 38, mrp: 50, category: 'Vegetables & Fruits', emoji: '🧅', tint: '#f6efe4' },
  { name: 'Potato', unit: '1 kg', price: 34, mrp: 45, category: 'Vegetables & Fruits', emoji: '🥔', tint: '#f6efe0' },
  { name: 'Banana', unit: '6 pcs', price: 45, mrp: 55, category: 'Vegetables & Fruits', emoji: '🍌', tint: '#fdf6e3' },
  { name: 'Amul Milk', unit: '500 ml', price: 28, mrp: 30, category: 'Dairy & Bakery', emoji: '🥛', tint: '#eef4fb' },
  { name: 'Curd', unit: '400 g', price: 35, mrp: 40, category: 'Dairy & Bakery', emoji: '🍶', tint: '#f4f7fb' },
  { name: 'Eggs', unit: '6 pcs', price: 42, mrp: 48, category: 'Dairy & Bakery', emoji: '🥚', tint: '#faf4e8' },
  { name: 'Bread', unit: '400 g', price: 45, mrp: 50, category: 'Dairy & Bakery', emoji: '🍞', tint: '#f8eedd' },
  { name: 'Sona Masoori Rice', unit: '5 kg', price: 420, mrp: 520, category: 'Groceries', emoji: '🍚', tint: '#f4f1e8' },
  { name: 'Toor Dal', unit: '1 kg', price: 165, mrp: 190, category: 'Groceries', emoji: '🫘', tint: '#f7f0e0' },
  { name: 'Sunflower Oil', unit: '1 L', price: 145, mrp: 170, category: 'Groceries', emoji: '🛢️', tint: '#fdf6df' },
  { name: 'Sugar', unit: '1 kg', price: 48, mrp: 55, category: 'Groceries', emoji: '🧂', tint: '#f5f5f5' },
  { name: 'Tea Powder', unit: '250 g', price: 130, mrp: 155, category: 'Beverages', emoji: '🍵', tint: '#eef6ea' },
  { name: 'Potato Chips', unit: '90 g', price: 30, mrp: 35, category: 'Snacks', emoji: '🥔', tint: '#fdf6e6' },
  { name: 'Bath Soap', unit: '4 x 100 g', price: 120, mrp: 150, category: 'Personal Care', emoji: '🧼', tint: '#f1f6f9' },
  { name: 'Dishwash Liquid', unit: '500 ml', price: 99, mrp: 120, category: 'Household', emoji: '🧽', tint: '#eef7f4' },
];

export const starterCatalogue = (storeId: string): MartProduct[] =>
  starterTemplate.map((item, index) => ({
    ...item,
    id: `${storeId}-p${index + 1}`,
    image: martProductImages[item.name],
    storeId,
  }));
