import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MENU_CATEGORIES, type MenuItem } from '../data';
import { ArrowRightIcon, LeafIcon, MinusIcon, PlusIcon, StarIcon } from '../icons';
import { useStore } from '../store';

function AddControl({ restaurantId, item }: { restaurantId: string; item: MenuItem }) {
  const { cart, addItem, decrementItem } = useStore();
  const qty = cart?.restaurantId === restaurantId ? (cart.items[item.id] ?? 0) : 0;

  if (qty === 0) {
    return (
      <button type="button" className="btn-add" onClick={() => addItem(restaurantId, item.id)}>
        ADD
        <PlusIcon width={13} height={13} />
      </button>
    );
  }

  return (
    <div className="stepper">
      <button type="button" onClick={() => decrementItem(item.id)} aria-label={`Remove one ${item.name}`}>
        <MinusIcon width={14} height={14} />
      </button>
      <span>{qty}</span>
      <button type="button" onClick={() => addItem(restaurantId, item.id)} aria-label={`Add one ${item.name}`}>
        <PlusIcon width={14} height={14} />
      </button>
    </div>
  );
}

export default function RestaurantPage() {
  const { id } = useParams();
  const { cartCount, itemTotal, setCartOpen, location, restaurants } = useStore();
  const restaurant = restaurants.find((entry) => entry.id === id);
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategory, setActiveCategory] = useState('');

  const categories = useMemo(() => {
    if (!restaurant) return [];
    return MENU_CATEGORIES.filter((category) =>
      restaurant.menu.some((item) => item.category === category && (!vegOnly || item.veg)),
    );
  }, [restaurant, vegOnly]);

  if (!restaurant) {
    return (
      <div className="container empty-page">
        <h2>Restaurant not found</h2>
        <p>The restaurant you were looking for is no longer available.</p>
        <Link className="btn-outline" to="/">
          Back to home
        </Link>
      </div>
    );
  }

  const city = location.split(',')[1]?.trim() || 'Bengaluru';
  const currentCategory = activeCategory && categories.includes(activeCategory)
    ? activeCategory
    : categories[0];

  const jumpTo = (category: string) => {
    setActiveCategory(category);
    const element = document.getElementById(`menu-${category.replace(/\s+/g, '-')}`);
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="rest-page container">
      <nav className="crumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/search">{city}</Link>
        <span>/</span>
        <Link to={`/search?q=${encodeURIComponent(restaurant.area)}`}>{restaurant.area}</Link>
        <span>/</span>
        <span>{restaurant.name}</span>
      </nav>

      <section className="rest-hero">
        <div className="rest-hero-main">
          <h1>{restaurant.name}</h1>
          <p className="rest-hero-meta">
            {restaurant.cuisines.join(', ')} • {restaurant.area}, {city}
          </p>
          <p className="rest-hero-meta">
            {restaurant.distanceKm} km away • ₹{restaurant.priceForTwo} for two
          </p>
          <div className="rest-hero-badges">
            <span className="rating-pill rating-pill-lg">
              {restaurant.rating.toFixed(1)}
              <StarIcon width={11} height={11} />
            </span>
            <span className="rest-rating-count">{restaurant.ratingCount} ratings</span>
            <span className="dot" />
            <span>{restaurant.deliveryTime} mins delivery</span>
          </div>
        </div>
        <div className="rest-hero-offers">
          <div className="offer-box">
            <span className="offer-box-label">OFFER</span>
            <strong>{restaurant.offer}</strong>
            <small>Above ₹199</small>
          </div>
          <div className="offer-box">
            <span className="offer-box-label">OFFER</span>
            <strong>Flat ₹50 OFF</strong>
            <small>Use code ORDERMACHI50</small>
          </div>
        </div>
      </section>

      <div className="veg-bar">
        <label className="veg-toggle">
          <input
            type="checkbox"
            checked={vegOnly}
            onChange={(event) => setVegOnly(event.target.checked)}
          />
          <span className="veg-toggle-track">
            <span className="veg-toggle-thumb" />
          </span>
          <span className="veg-toggle-label">
            <LeafIcon width={15} height={15} /> Veg only
          </span>
        </label>
      </div>

      <div className="menu-layout">
        <aside className="menu-nav">
          <p className="menu-nav-title">{categories.length} categories</p>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`menu-nav-link${category === currentCategory ? ' is-active' : ''}`}
              onClick={() => jumpTo(category)}
            >
              {category}
              <span>
                {restaurant.menu.filter((item) => item.category === category && (!vegOnly || item.veg)).length}
              </span>
            </button>
          ))}
        </aside>

        <div className="menu-sections">
          {categories.map((category) => {
            const items = restaurant.menu.filter(
              (item) => item.category === category && (!vegOnly || item.veg),
            );
            return (
              <section
                key={category}
                className="menu-section"
                id={`menu-${category.replace(/\s+/g, '-')}`}
              >
                <h2>
                  {category} <span>({items.length})</span>
                </h2>
                <ul className="menu-items">
                  {items.map((item) => (
                    <li key={item.id} className="menu-item">
                      <div className="menu-item-copy">
                        <div className="menu-item-tags">
                          <span className={`veg-dot${item.veg ? ' is-veg' : ' is-nonveg'}`}>
                            <span />
                          </span>
                          {item.bestseller && (
                            <span className="bestseller">
                              <StarIcon width={10} height={10} /> Bestseller
                            </span>
                          )}
                        </div>
                        <h3>{item.name}</h3>
                        <p className="menu-price">₹{item.price}</p>
                        {item.rating && (
                          <p className="menu-rating">
                            <StarIcon width={9} height={9} /> {item.rating} • highly rated
                          </p>
                        )}
                        <p className="menu-desc">{item.description}</p>
                      </div>
                      {item.image && (
                        <div className="menu-item-media">
                          <img src={item.image} alt={item.name} loading="lazy" />
                          <AddControl restaurantId={restaurant.id} item={item} />
                        </div>
                      )}
                      {!item.image && (
                        <div className="menu-item-add">
                          <AddControl restaurantId={restaurant.id} item={item} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {categories.length === 0 && (
            <div className="empty-state">
              <h3>No vegetarian dishes here</h3>
              <p>Turn off the veg filter to see the full menu.</p>
            </div>
          )}
        </div>
      </div>

      {cartCount > 0 && (
        <button type="button" className="cart-bar" onClick={() => setCartOpen(true)}>
          <span>
            {cartCount} item{cartCount > 1 ? 's' : ''} added
          </span>
          <span className="cart-bar-amount">
            ₹{itemTotal}
            <ArrowRightIcon width={16} height={16} />
          </span>
        </button>
      )}
    </div>
  );
}
