import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  customerApi,
  foodApi,
  getCustomerToken,
  getToken,
  setCustomerToken,
  setToken,
  type ApiCustomer,
  type ApiMartCatalogue,
  type ApiPartner,
  type ApiRestaurant,
  type SignupInput,
} from './api';
import { restaurants as seededRestaurants, serviceCities, type MenuItem, type Restaurant } from './data';
import {
  martProducts as seededProducts,
  martStores as seededStores,
  type MartProduct,
  type MartStore,
} from './martData';
import type { Partner } from './partnerData';

export type Cart = { restaurantId: string; items: Record<string, number> };

export type Address = {
  id: string;
  label: string;
  line: string;
  area: string;
  city: string;
};

export type User = { id: string; name: string; phone: string };

type PartnerResult = { ok: true; partner: Partner } | { ok: false; error: string };
type CustomerAuthResult = { ok: true } | { ok: false; error: string };

type StoreValue = {
  cart: Cart | null;
  cartRestaurant: Restaurant | null;
  cartLines: { item: MenuItem; qty: number }[];
  cartCount: number;
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  gst: number;
  toPay: number;
  addItem: (restaurantId: string, itemId: string) => void;
  decrementItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  location: string;
  setLocation: (value: string) => void;
  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => Promise<string>;
  updateAddress: (id: string, address: Omit<Address, 'id'>) => Promise<boolean>;
  removeAddress: (id: string) => Promise<boolean>;
  reorder: (order: {
    kind: 'food' | 'mart';
    vendor: string;
    items: { name: string; qty: number }[];
  }) => { matched: number; missing: string[] } | null;
  user: User | null;
  customerLoading: boolean;
  customerLogin: (phone: string, password: string) => Promise<CustomerAuthResult>;
  customerSignup: (name: string, phone: string, password: string) => Promise<CustomerAuthResult>;
  customerSignOut: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  locationOpen: boolean;
  setLocationOpen: (open: boolean) => void;
  loginOpen: boolean;
  setLoginOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (message: string) => void;

  martCart: Record<string, number>;
  martStores: MartStore[];
  martProducts: MartProduct[];
  martLines: { product: MartProduct; qty: number }[];
  martCount: number;
  martItemTotal: number;
  martDeliveryFee: number;
  martHandlingFee: number;
  martGst: number;
  martToPay: number;
  addMartItem: (productId: string) => void;
  decrementMartItem: (productId: string) => void;
  removeMartItem: (productId: string) => void;
  clearMartCart: () => void;
  martOpen: boolean;
  setMartOpen: (open: boolean) => void;
  martVendor: string;
  martCity: string;

  restaurants: Restaurant[];

  partner: Partner | null;
  authLoading: boolean;
  partnerSignup: (input: SignupInput) => Promise<PartnerResult>;
  partnerLogin: (phone: string, password: string) => Promise<PartnerResult>;
  partnerSignOut: () => void;
  updatePartner: (patch: Partial<Partner>) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const toPartner = (account: ApiPartner): Partner => ({
  id: account.id,
  role: account.role,
  name: account.name,
  businessName: account.businessName,
  phone: account.phone,
  city: account.city,
  isOnline: account.isOnline,
  rating: account.rating,
  catalogue: account.catalogue ?? {},
  menu: account.menu ?? [],
});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(() => readJSON<Cart | null>('orderMachi.cart', null));
  const [martCart, setMartCart] = useState<Record<string, number>>(() =>
    readJSON<Record<string, number>>('orderMachi.martCart', {}),
  );
  const [apiCatalogue, setApiCatalogue] = useState<ApiMartCatalogue | null>(null);
  const [partnerRestaurants, setPartnerRestaurants] = useState<Restaurant[]>([]);
  const [location, setLocationState] = useState<string>(() => {
    const stored = readJSON<string>('orderMachi.location', '');
    return serviceCities.some((city) => stored.includes(city.name)) ? stored : 'Fairlands, Salem';
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [customerLoading, setCustomerLoading] = useState<boolean>(() =>
    Boolean(getCustomerToken()),
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [martOpen, setMartOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getToken()));
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('orderMachi.cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('orderMachi.martCart', JSON.stringify(martCart));
  }, [martCart]);

  useEffect(() => {
    localStorage.setItem('orderMachi.location', JSON.stringify(location));
  }, [location]);

  /* Seeded Instamart stores and products, persisted in MongoDB. */
  useEffect(() => {
    let cancelled = false;
    foodApi
      .instamartCatalogue()
      .then((catalogue) => {
        if (!cancelled && catalogue.stores.length > 0 && catalogue.products.length > 0) {
          setApiCatalogue(catalogue);
        }
      })
      .catch(() => {
        /* the bundled catalogue is the offline fallback */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /* Restaurant partners signed up in the API appear beside the seeded restaurants. */
  useEffect(() => {
    let cancelled = false;
    foodApi
      .restaurants()
      .then(({ restaurants: list }) => {
        if (cancelled) return;
        setPartnerRestaurants(
          list.map(
            (entry: ApiRestaurant): Restaurant => ({
              id: entry.id,
              name: entry.name,
              city: entry.city as Restaurant['city'],
              cuisines: ['Multi-cuisine'],
              rating: entry.rating,
              ratingCount: 'New',
              deliveryTime: 25,
              distanceKm: 2,
              priceForTwo: 300,
              offer: '',
              image: '/images/biryani.jpg',
              area: entry.city,
              menu: entry.menu,
            }),
          ),
        );
      })
      .catch(() => {
        /* the seeded restaurants stand in when the API is unreachable */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const restaurants = useMemo(
    () => [...seededRestaurants, ...partnerRestaurants],
    [partnerRestaurants],
  );

  const applyCustomer = useCallback((customer: ApiCustomer, token?: string) => {
    if (token) setCustomerToken(token);
    setUser({ id: customer.id, name: customer.name, phone: customer.phone });
    setAddresses(customer.addresses);
  }, []);

  /* Restore the customer session from the JWT stored by the API. */
  useEffect(() => {
    if (!getCustomerToken()) {
      setCustomerLoading(false);
      return;
    }

    let cancelled = false;
    customerApi
      .me()
      .then(({ customer }) => {
        if (!cancelled) applyCustomer(customer);
      })
      .catch(() => {
        if (cancelled) return;
        setCustomerToken(null);
        setUser(null);
        setAddresses([]);
      })
      .finally(() => {
        if (!cancelled) setCustomerLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applyCustomer]);

  /* Restore the partner session from the JWT stored by the API. */
  useEffect(() => {
    if (!getToken()) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    foodApi
      .me()
      .then(({ partner: account }) => {
        if (cancelled) return;
        setPartner(toPartner(account));
      })
      .catch(() => {
        if (cancelled) return;
        setToken(null);
        setPartner(null);
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cartOpen && !martOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCartOpen(false);
        setMartOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cartOpen, martOpen]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const cartRestaurant = useMemo(
    () => restaurants.find((r) => r.id === cart?.restaurantId) ?? null,
    [cart, restaurants],
  );

  const cartLines = useMemo(() => {
    if (!cart || !cartRestaurant) return [];
    return Object.entries(cart.items)
      .map(([itemId, qty]) => {
        const item = cartRestaurant.menu.find((menuItem) => menuItem.id === itemId);
        return item ? { item, qty } : null;
      })
      .filter((line): line is { item: MenuItem; qty: number } => line !== null);
  }, [cart, cartRestaurant]);

  const cartCount = cartLines.reduce((sum, line) => sum + line.qty, 0);
  const itemTotal = cartLines.reduce((sum, line) => sum + line.qty * line.item.price, 0);
  const deliveryFee = cartCount > 0 ? 30 : 0;
  const platformFee = cartCount > 0 ? 5 : 0;
  const gst = cartCount > 0 ? Math.round(itemTotal * 0.05) : 0;
  const toPay = itemTotal + deliveryFee + platformFee + gst;

  const addItem = useCallback(
    (restaurantId: string, itemId: string) => {
      setCart((prev) => {
        if (!prev || prev.restaurantId !== restaurantId) {
          return { restaurantId, items: { [itemId]: 1 } };
        }
        return {
          ...prev,
          items: { ...prev.items, [itemId]: (prev.items[itemId] ?? 0) + 1 },
        };
      });
      if (cart && cart.restaurantId !== restaurantId) {
        const next = restaurants.find((r) => r.id === restaurantId);
        showToast(`Cart cleared. Added items from ${next?.name ?? 'this restaurant'}`);
      }
    },
    [cart, restaurants, showToast],
  );

  const decrementItem = useCallback((itemId: string) => {
    setCart((prev) => {
      if (!prev) return prev;
      const nextQty = (prev.items[itemId] ?? 0) - 1;
      const items = { ...prev.items };
      if (nextQty <= 0) delete items[itemId];
      else items[itemId] = nextQty;
      if (Object.keys(items).length === 0) return null;
      return { ...prev, items };
    });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setCart((prev) => {
      if (!prev) return prev;
      const items = { ...prev.items };
      delete items[itemId];
      if (Object.keys(items).length === 0) return null;
      return { ...prev, items };
    });
  }, []);

  const clearCart = useCallback(() => setCart(null), []);

  const setLocation = useCallback((value: string) => {
    setLocationState(value);
    setLocationOpen(false);
  }, []);

  const addAddress = useCallback(
    async (address: Omit<Address, 'id'>): Promise<string> => {
      if (!getCustomerToken()) {
        const id = `addr-${Date.now()}`;
        setAddresses((prev) => [{ ...address, id }, ...prev]);
        return id;
      }

      try {
        const { customer } = await customerApi.addAddress(address);
        setAddresses(customer.addresses);
        return customer.addresses[customer.addresses.length - 1]?.id ?? '';
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Could not save the address');
        return '';
      }
    },
    [showToast],
  );

  /* ---------- customer auth (API backed) ---------- */
  const customerLogin = useCallback(
    async (phone: string, password: string): Promise<CustomerAuthResult> => {
      try {
        const { customer, token } = await customerApi.login(phone, password);
        applyCustomer(customer, token);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Login failed' };
      }
    },
    [applyCustomer],
  );

  const customerSignup = useCallback(
    async (name: string, phone: string, password: string): Promise<CustomerAuthResult> => {
      try {
        const { customer, token } = await customerApi.signup({ name, phone, password });
        applyCustomer(customer, token);
        return { ok: true };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Signup failed' };
      }
    },
    [applyCustomer],
  );

  const syncAddresses = useCallback(
    async (
      request: () => Promise<{ customer: ApiCustomer }>,
      updateLocal: () => void,
    ): Promise<boolean> => {
      if (!getCustomerToken()) {
        updateLocal();
        return true;
      }

      try {
        const { customer } = await request();
        setAddresses(customer.addresses);
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Could not save the address');
        return false;
      }
    },
    [showToast],
  );

  const updateAddress = useCallback(
    (id: string, address: Omit<Address, 'id'>): Promise<boolean> =>
      syncAddresses(
        () => customerApi.updateAddress(id, address),
        () =>
          setAddresses((prev) =>
            prev.map((entry) => (entry.id === id ? { ...address, id } : entry)),
          ),
      ),
    [syncAddresses],
  );

  const removeAddress = useCallback(
    (id: string): Promise<boolean> =>
      syncAddresses(
        () => customerApi.removeAddress(id),
        () => setAddresses((prev) => prev.filter((entry) => entry.id !== id)),
      ),
    [syncAddresses],
  );

  const customerSignOut = useCallback(() => {
    setCustomerToken(null);
    setUser(null);
    setAddresses([]);
  }, []);

  /* ---------- Instamart catalogue & cart ---------- */
  const martStores = apiCatalogue?.stores ?? seededStores;
  const martProducts = apiCatalogue?.products ?? seededProducts;

  const martProductById = useMemo(
    () => new Map(martProducts.map((product) => [product.id, product])),
    [martProducts],
  );

  const reorder = useCallback(
    (order: { kind: 'food' | 'mart'; vendor: string; items: { name: string; qty: number }[] }) => {
      const missing: string[] = [];

      if (order.kind === 'mart') {
        const matched = order.items.flatMap((line) => {
          const product = martProducts.find(
            (entry) => entry.name.toLowerCase() === line.name.toLowerCase(),
          );
          if (!product) {
            missing.push(line.name);
            return [];
          }
          return [{ product, qty: line.qty }];
        });
        if (matched.length === 0) return null;

        /* Instamart carts hold one store, so other stores' items are unavailable. */
        const storeId = matched[0].product.storeId;
        const items: Record<string, number> = {};
        for (const line of matched) {
          if (line.product.storeId === storeId) items[line.product.id] = line.qty;
          else missing.push(line.product.name);
        }
        if (Object.keys(items).length === 0) return null;

        setMartCart(items);
        return { matched: Object.keys(items).length, missing };
      }

      const restaurant = restaurants.find(
        (entry) => entry.name.toLowerCase() === order.vendor.toLowerCase(),
      );
      if (!restaurant) return null;

      const items: Record<string, number> = {};
      for (const line of order.items) {
        const menuItem = restaurant.menu.find(
          (entry) => entry.name.toLowerCase() === line.name.toLowerCase(),
        );
        if (menuItem) items[menuItem.id] = line.qty;
        else missing.push(line.name);
      }
      if (Object.keys(items).length === 0) return null;

      setCart({ restaurantId: restaurant.id, items });
      return { matched: Object.keys(items).length, missing };
    },
    [martProducts, restaurants],
  );

  const martLines = useMemo(
    () =>
      Object.entries(martCart).flatMap(([productId, qty]) => {
        const product = martProductById.get(productId);
        return product && qty > 0 ? [{ product, qty }] : [];
      }),
    [martCart, martProductById],
  );

  const addMartItem = useCallback(
    (productId: string) => {
      const product = martProductById.get(productId);
      if (!product) return;
      const currentStore = martLines[0]?.product.storeId;
      if (currentStore && currentStore !== product.storeId) {
        setMartCart({ [productId]: 1 });
        showToast('Instamart delivers from one store per order — cart cleared');
        return;
      }
      setMartCart((prev) => ({ ...prev, [productId]: (prev[productId] ?? 0) + 1 }));
    },
    [martLines, martProductById, showToast],
  );

  const decrementMartItem = useCallback((productId: string) => {
    setMartCart((prev) => {
      const nextQty = (prev[productId] ?? 0) - 1;
      const next = { ...prev };
      if (nextQty <= 0) delete next[productId];
      else next[productId] = nextQty;
      return next;
    });
  }, []);

  const removeMartItem = useCallback((productId: string) => {
    setMartCart((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }, []);

  const clearMartCart = useCallback(() => setMartCart({}), []);

  const martCount = martLines.reduce((sum, line) => sum + line.qty, 0);
  const martItemTotal = martLines.reduce((sum, line) => sum + line.qty * line.product.price, 0);
  const martDeliveryFee = martCount > 0 ? 19 : 0;
  const martHandlingFee = martCount > 0 ? 4 : 0;
  const martGst = martCount > 0 ? Math.round(martItemTotal * 0.05) : 0;
  const martToPay = martItemTotal + martDeliveryFee + martHandlingFee + martGst;

  const martVendor = useMemo(() => {
    const storeNames = new Set(
      martLines
        .map((line) => martStores.find((store) => store.id === line.product.storeId)?.name)
        .filter((name): name is string => Boolean(name)),
    );
    const names = Array.from(storeNames);
    return names.length === 1 ? names[0] : 'Instamart';
  }, [martLines, martStores]);

  const martCity = useMemo(
    () =>
      serviceCities.find((city) => location.includes(city.name))?.name ?? 'Salem',
    [location],
  );

  /* ---------- partner auth (API backed) ---------- */
  const partnerSignup = useCallback(async (input: SignupInput): Promise<PartnerResult> => {
    try {
      const result = await foodApi.signup(input);
      setToken(result.token);
      setPartner(toPartner(result.partner));
      return { ok: true, partner: toPartner(result.partner) };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Signup failed' };
    }
  }, []);

  const partnerLogin = useCallback(
    async (phone: string, password: string): Promise<PartnerResult> => {
      try {
        const result = await foodApi.login(phone, password);
        setToken(result.token);
        setPartner(toPartner(result.partner));
        return { ok: true, partner: toPartner(result.partner) };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Login failed' };
      }
    },
    [],
  );

  const partnerSignOut = useCallback(() => {
    setToken(null);
    setPartner(null);
  }, []);

  const updatePartner = useCallback((patch: Partial<Partner>) => {
    setPartner((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const value: StoreValue = {
    cart,
    cartRestaurant,
    cartLines,
    cartCount,
    itemTotal,
    deliveryFee,
    platformFee,
    gst,
    toPay,
    addItem,
    decrementItem,
    removeItem,
    clearCart,
    location,
    setLocation,
    addresses,
    addAddress,
    updateAddress,
    removeAddress,
    reorder,
    user,
    customerLoading,
    customerLogin,
    customerSignup,
    customerSignOut,
    cartOpen,
    setCartOpen,
    locationOpen,
    setLocationOpen,
    loginOpen,
    setLoginOpen,
    toast,
    showToast,
    martCart,
    martStores,
    martProducts,
    martLines,
    martCount,
    martItemTotal,
    martDeliveryFee,
    martHandlingFee,
    martGst,
    martToPay,
    addMartItem,
    decrementMartItem,
    removeMartItem,
    clearMartCart,
    martOpen,
    setMartOpen,
    martVendor,
    martCity,
    restaurants,
    partner,
    authLoading,
    partnerSignup,
    partnerLogin,
    partnerSignOut,
    updatePartner,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
