import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { cities, cityOf, foodOptions, localityLinks } from '../data';
import { ArrowRightIcon, MapPinIcon, PercentIcon, ShieldIcon, TruckIcon } from '../icons';
import {
  BasketIcon,
  DairyIcon,
  GroceriesIcon,
  MedicineIcon,
  VegetablesIcon,
} from '../martIcons';
import { useStore } from '../store';
import RestaurantCard from './RestaurantCard';

type Filter = 'fast' | 'rating' | 'veg' | 'offers';
type Sort = 'relevance' | 'rating' | 'delivery';

const filters: { id: Filter; label: string }[] = [
  { id: 'fast', label: 'Fast Delivery' },
  { id: 'rating', label: 'Ratings 4.0+' },
  { id: 'veg', label: 'Pure Veg' },
  { id: 'offers', label: 'Offers' },
];

export default function HomePage() {
  const { location, setLocation, restaurants } = useStore();
  const navigate = useNavigate();
  const activeCity = cityOf(location);
  const [draft, setDraft] = useState('');
  const [active, setActive] = useState<Filter[]>([]);
  const [sort, setSort] = useState<Sort>('relevance');

  const visible = useMemo(() => {
    let list = restaurants.filter((restaurant) => {
      if (restaurant.city !== activeCity) return false;
      if (active.includes('fast') && restaurant.deliveryTime > 30) return false;
      if (active.includes('rating') && restaurant.rating < 4) return false;
      if (active.includes('veg') && restaurant.menu.some((item) => !item.veg)) return false;
      if (active.includes('offers') && !restaurant.offer) return false;
      return true;
    });
    if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    if (sort === 'delivery') list = [...list].sort((a, b) => a.deliveryTime - b.deliveryTime);
    return list;
  }, [active, sort, activeCity, restaurants]);

  const toggleFilter = (id: Filter) =>
    setActive((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-card">
            <div className="hero-copy">
              <h1>
                Order food &amp; groceries. Discover best restaurants.{' '}
                <span>Order Machi!</span>
              </h1>
              <form
                className="hero-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (draft.trim()) {
                    setLocation(draft.trim());
                    setDraft('');
                  }
                  navigate('/#restaurants');
                }}
              >
                <div className="hero-input">
                  <MapPinIcon width={19} height={19} />
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Enter your delivery location"
                    aria-label="Enter your delivery location"
                  />
                  <button type="button" className="locate-link" onClick={() => setDraft(location)}>
                    Locate Me
                  </button>
                </div>
                <button type="submit" className="btn-find">
                  FIND FOOD
                </button>
              </form>
            </div>
            <div className="hero-art">
              <img src="/images/hero.jpg" alt="A spread of freshly prepared Indian dishes" />
            </div>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head">
          <h2>Order our best food options</h2>
        </div>
        <div className="food-strip">
          {foodOptions.map((option) => (
            <Link key={option.id} className="food-tile" to={`/search?q=${encodeURIComponent(option.label)}`}>
              <img src={option.image} alt={option.label} loading="lazy" />
              <span>{option.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section container offers-section" id="offers">
        <div className="offer-row">
          <div className="offer-card">
            <PercentIcon width={22} height={22} />
            <div>
              <strong>50% OFF up to ₹100</strong>
              <span>Use code ORDERMACHI50</span>
            </div>
          </div>
          <div className="offer-card">
            <TruckIcon width={22} height={22} />
            <div>
              <strong>Free delivery on first order</strong>
              <span>No minimum order value</span>
            </div>
          </div>
          <div className="offer-card">
            <ShieldIcon width={22} height={22} />
            <div>
              <strong>Hygiene rated restaurants</strong>
              <span>Only trusted kitchens near you</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section container" id="restaurants">
        <div className="section-head">
          <h2>Restaurants with online food delivery in {activeCity}</h2>
        </div>

        <div className="filter-bar">
          <div className="filter-pills">
            <select
              className="sort-select"
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              aria-label="Sort restaurants"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="rating">Sort: Rating</option>
              <option value="delivery">Sort: Delivery time</option>
            </select>
            {filters.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`filter-pill${active.includes(filter.id) ? ' is-active' : ''}`}
                onClick={() => toggleFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <span className="result-count">{visible.length} restaurants</span>
        </div>

        {visible.length > 0 ? (
          <div className="rest-grid">
            {visible.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No restaurants match these filters</h3>
            <p>Clear a filter or two to see more places around you.</p>
            <button type="button" className="btn-outline" onClick={() => setActive([])}>
              Clear filters
            </button>
          </div>
        )}
      </section>

      <section className="section container">
        <div className="section-head">
          <h2>Explore localities near you</h2>
        </div>
        <div className="chip-wrap">
          {localityLinks.map((locality) => (
            <Link key={locality} className="chip" to={`/search?q=${encodeURIComponent(locality)}`}>
              {locality}
            </Link>
          ))}
        </div>
      </section>

      <section className="section container" id="instamart">
        <div className="mart-promo">
          <div className="mart-promo-copy">
            <span className="mart-promo-tag">INSTAMART</span>
            <h2>Groceries, vegetables &amp; medicines in 15 minutes</h2>
            <p>
              Order daily essentials from trusted local stores in {activeCity} — fresh produce,
              pharmacy items and household needs delivered to your door.
            </p>
            <div className="mart-promo-chips">
              <span>
                <VegetablesIcon width={14} height={14} /> Vegetables
              </span>
              <span>
                <GroceriesIcon width={14} height={14} /> Groceries
              </span>
              <span>
                <MedicineIcon width={14} height={14} /> Medicines
              </span>
              <span>
                <DairyIcon width={14} height={14} /> Dairy
              </span>
            </div>
            <Link className="btn-primary" to="/instamart">
              Shop Instamart
            </Link>
          </div>
          <div className="mart-promo-art" aria-hidden="true">
            <span>
              <BasketIcon width={40} height={40} />
            </span>
            <span>
              <VegetablesIcon width={40} height={40} />
            </span>
            <span>
              <MedicineIcon width={40} height={40} />
            </span>
            <span>
              <DairyIcon width={40} height={40} />
            </span>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="section-head">
          <h2>We deliver across Tamil Nadu</h2>
          <span className="service-note">Dharmapuri • Salem • Krishnagiri only</span>
          <Link className="section-link" to="/search">
            See all <ArrowRightIcon width={15} height={15} />
          </Link>
        </div>
        <div className="city-grid city-grid-3">
          {cities.map((city) => (
            <Link key={city} className="city-card" to={`/search?q=${encodeURIComponent(city)}`}>
              Order in <strong>{city}</strong>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
