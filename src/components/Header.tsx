import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BagIcon,
  ChevronDownIcon,
  MapPinIcon,
  SearchIcon,
  UserIcon,
} from '../icons';
import { useStore } from '../store';

function Logo() {
  return (
    <span className="brand">
      <svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#fc8019" />
        <path
          d="M18 16h28v5H18zM18 27h28c0 9-5.5 13.5-10 15v8h-8v-8c-4.5-1.5-10-6-10-15z"
          fill="#fff"
        />
      </svg>
      <span className="brand-word">Order Machi</span>
    </span>
  );
}

export default function Header() {
  const {
    location,
    setLocationOpen,
    setLoginOpen,
    user,
    cartCount,
    setCartOpen,
  } = useStore();
  const navigate = useNavigate();
  const route = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');

  useEffect(() => {
    setQuery(route.pathname === '/search' ? (params.get('q') ?? '') : '');
  }, [params, route.pathname]);

  const showSearch = route.pathname === '/' || route.pathname === '/search';

  return (
    <header className="site-header">
      <div className="header-inner container">
        <Link to="/" className="brand-link" aria-label="Order Machi home">
          <Logo />
        </Link>

        <button type="button" className="location-button" onClick={() => setLocationOpen(true)}>
          <span className="location-other">Other</span>
          <span className="location-current">
            <MapPinIcon width={16} height={16} />
            <span className="location-text">{location}</span>
            <ChevronDownIcon width={14} height={14} />
          </span>
        </button>

        <nav className="header-nav">
          <Link className="nav-link" to="/#offers">
            Offers
          </Link>
          <Link className="nav-link" to="/#help">
            Help
          </Link>
          <Link className="nav-link nav-mart" to="/instamart">
            Instamart
          </Link>
          {user && (
            <Link className="nav-link" to="/orders">
              My Orders
            </Link>
          )}
          <Link className="nav-link" to="/partner/rider">
            Partner with us
          </Link>
          <button
            type="button"
            className="nav-link nav-user"
            onClick={() => (user ? setLoginOpen(true) : navigate('/login'))}
          >
            <UserIcon width={17} height={17} />
            {user ? user.name.split(' ')[0] : 'Sign In'}
          </button>
          <button type="button" className="nav-link nav-cart" onClick={() => setCartOpen(true)}>
            <BagIcon width={18} height={18} />
            Cart
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
        </nav>
      </div>

      {showSearch && (
        <div className="search-row container">
          <form
            className="global-search"
            onSubmit={(event) => {
              event.preventDefault();
              navigate(`/search?q=${encodeURIComponent(query.trim())}`);
            }}
          >
            <SearchIcon width={18} height={18} className="search-icon" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for restaurant, cuisine or a dish"
              aria-label="Search for restaurant, cuisine or a dish"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                Clear
              </button>
            )}
          </form>
        </div>
      )}
    </header>
  );
}
