import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { cityOf } from '../data';
import { martCategories, martCategoryImages, type MartCategory, type MartProduct } from '../martData';
import { ArrowRightIcon, MinusIcon, PlusIcon, SearchIcon, StarIcon } from '../icons';
import {
  BasketIcon,
  MartCategoryIcon,
  MedicineIcon,
  ScooterIcon,
  StorefrontIcon,
  VegetablesIcon,
  VerifiedIcon,
} from '../martIcons';
import { useStore } from '../store';

function MartControl({ product }: { product: MartProduct }) {
  const { martCart, addMartItem, decrementMartItem } = useStore();
  const qty = martCart[product.id] ?? 0;

  if (qty === 0) {
    return (
      <button type="button" className="mart-add" onClick={() => addMartItem(product.id)}>
        ADD
      </button>
    );
  }

  return (
    <div className="mart-stepper">
      <button type="button" onClick={() => decrementMartItem(product.id)} aria-label={`Remove one ${product.name}`}>
        <MinusIcon width={12} height={12} />
      </button>
      <span>{qty}</span>
      <button type="button" onClick={() => addMartItem(product.id)} aria-label={`Add one ${product.name}`}>
        <PlusIcon width={12} height={12} />
      </button>
    </div>
  );
}

export default function InstamartPage() {
  const { location, martCount, martItemTotal, setMartOpen, martProducts, martStores } = useStore();
  const [category, setCategory] = useState<MartCategory | 'All'>('All');
  const [query, setQuery] = useState('');
  const city = cityOf(location);

  const products = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return martProducts.filter((product) => {
      if (category !== 'All' && product.category !== category) return false;
      if (!needle) return true;
      return `${product.name} ${product.category}`.toLowerCase().includes(needle);
    });
  }, [category, query, martProducts]);

  const nearbyStores = martStores.filter((store) => store.city === city);

  return (
    <div className="instamart-page">
      <section className="mart-hero">
        <div className="container mart-hero-inner">
          <div>
            <span className="mart-promo-tag">INSTAMART</span>
            <h1>Daily essentials in 15 minutes</h1>
            <p>
              Groceries, fresh vegetables, medicines and more from local stores in {city}.
              Delivering only in Dharmapuri, Salem and Krishnagiri.
            </p>
            <div className="mart-hero-badges">
              <span>
                <ScooterIcon width={14} height={14} /> 15 min delivery
              </span>
              <span>
                <StorefrontIcon width={14} height={14} /> {martStores.length} partner stores
              </span>
              <span>
                <VerifiedIcon width={14} height={14} /> Quality checked
              </span>
            </div>
          </div>
          <form className="mart-search" onSubmit={(event) => event.preventDefault()}>
            <SearchIcon width={18} height={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for milk, tomato, medicines.."
              aria-label="Search Instamart products"
            />
          </form>
        </div>
      </section>

      <div className="container">
        <div className="mart-categories">
          {martCategories.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`mart-category${category === entry.id ? ' is-active' : ''}`}
              onClick={() => setCategory(entry.id)}
            >
              <span className="mart-category-media">
                {entry.id === 'All' ? (
                  <span className="mart-category-all">
                    <BasketIcon width={26} height={26} />
                  </span>
                ) : (
                  <img src={martCategoryImages[entry.id]} alt="" loading="lazy" />
                )}
                {entry.id !== 'All' && (
                  <span className="mart-category-icon">
                    <MartCategoryIcon category={entry.id} width={13} height={13} />
                  </span>
                )}
              </span>
              <span className="mart-category-label">{entry.label}</span>
            </button>
          ))}
        </div>

        <section className="section mart-catalogue">
          <div className="section-head">
            <h2>{category === 'All' ? 'Everything near you' : category}</h2>
            <span className="result-count">{products.length} products</span>
          </div>

          {products.length === 0 ? (
            <div className="empty-state">
              <h3>No products found</h3>
              <p>Try another category or search term.</p>
            </div>
          ) : (
            <div className="mart-grid">
              {products.map((product) => {
                const store = martStores.find((entry) => entry.id === product.storeId);
                const discount = Math.round(((product.mrp - product.price) / product.mrp) * 100);
                return (
                  <article className="mart-card" key={product.id}>
                    <div className="mart-media" style={{ background: product.tint }}>
                      {product.image ? (
                        <img src={product.image} alt={product.name} loading="lazy" />
                      ) : (
                        <span aria-hidden="true">{product.emoji}</span>
                      )}
                      {discount > 0 && <span className="mart-discount">{discount}% OFF</span>}
                    </div>
                    <div className="mart-body">
                      <span className="mart-eta">{store?.minutes ?? 15} mins</span>
                      <h3>{product.name}</h3>
                      <p className="mart-unit">{product.unit}</p>
                      <div className="mart-price-row">
                        <strong>₹{product.price}</strong>
                        <s>₹{product.mrp}</s>
                      </div>
                      <p className="mart-store">{store?.name}</p>
                    </div>
                    <MartControl product={product} />
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="section mart-stores">
          <div className="section-head">
            <h2>Stores near you in {city}</h2>
            <Link className="section-link" to="/partner/store">
              List your store <ArrowRightIcon width={15} height={15} />
            </Link>
          </div>
          <div className="store-grid">
            {nearbyStores.map((store) => (
              <article className="store-card" key={store.id}>
                <div className="store-emoji" aria-hidden="true">
                  {store.type.includes('Medicine') ? (
                    <MedicineIcon width={22} height={22} />
                  ) : store.type.includes('Vegetable') ? (
                    <VegetablesIcon width={22} height={22} />
                  ) : (
                    <StorefrontIcon width={22} height={22} />
                  )}
                </div>
                <div>
                  <h3>{store.name}</h3>
                  <p>
                    {store.type} • {store.city}
                  </p>
                  <p className="store-meta">
                    <span className="rating-pill">
                      {store.rating} <StarIcon width={9} height={9} />
                    </span>
                    {store.minutes} mins delivery
                  </p>
                </div>
              </article>
            ))}
            <Link className="store-card store-card-cta" to="/partner/store">
              <div className="store-emoji">
                <StorefrontIcon width={22} height={22} />
              </div>
              <div>
                <h3>Add your store</h3>
                <p>Reach customers across Dharmapuri, Salem &amp; Krishnagiri.</p>
                <span className="link-button">Register as a store partner →</span>
              </div>
            </Link>
          </div>
        </section>

        <p className="mart-note">
          Medicines are fulfilled by licensed pharmacy partners. Groceries and vegetables are packed
          by the nearest partner store.
        </p>
      </div>

      {martCount > 0 && (
        <button type="button" className="cart-bar" onClick={() => setMartOpen(true)}>
          <span>
            {martCount} item{martCount > 1 ? 's' : ''} in Instamart cart
          </span>
          <span className="cart-bar-amount">
            ₹{martItemTotal}
            <ArrowRightIcon width={16} height={16} />
          </span>
        </button>
      )}
    </div>
  );
}
