import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PlusIcon, StarIcon } from '../icons';
import { useStore } from '../store';
import RestaurantCard from './RestaurantCard';

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const needle = query.toLowerCase();
  const { addItem, cart, decrementItem, restaurants } = useStore();

  const matchedRestaurants = useMemo(() => {
    if (!needle) return restaurants;
    return restaurants.filter((restaurant) =>
      [
        restaurant.name,
        restaurant.area,
        restaurant.cuisines.join(' '),
        ...restaurant.menu.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [needle, restaurants]);

  const matchedDishes = useMemo(() => {
    if (!needle) return [];
    const results: {
      restaurantId: string;
      restaurantName: string;
      item: (typeof restaurants)[number]['menu'][number];
    }[] = [];
    restaurants.forEach((restaurant) => {
      restaurant.menu.forEach((item) => {
        if (
          item.name.toLowerCase().includes(needle) ||
          item.category.toLowerCase().includes(needle) ||
          (item.veg && needle === 'veg')
        ) {
          results.push({ restaurantId: restaurant.id, restaurantName: restaurant.name, item });
        }
      });
    });
    return results.slice(0, 12);
  }, [needle, restaurants]);

  return (
    <div className="container search-page">
      <h1 className="search-title">
        {query ? `Search results for “${query}”` : 'Explore restaurants near you'}
      </h1>
      <p className="search-sub">
        {matchedRestaurants.length} restaurant{matchedRestaurants.length === 1 ? '' : 's'}
        {matchedDishes.length > 0 ? ` • ${matchedDishes.length} dishes` : ''}
      </p>

      {matchedDishes.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Dishes you might like</h2>
          </div>
          <div className="dish-grid">
            {matchedDishes.map(({ restaurantId, restaurantName, item }) => {
              const qty =
                cart?.restaurantId === restaurantId ? (cart.items[item.id] ?? 0) : 0;
              return (
                <div className="dish-card" key={`${restaurantId}-${item.id}`}>
                  <div className="dish-media">
                    <img src={item.image ?? '/images/paneer.jpg'} alt={item.name} loading="lazy" />
                  </div>
                  <div className="dish-copy">
                    <span className={`veg-dot${item.veg ? ' is-veg' : ' is-nonveg'}`}>
                      <span />
                    </span>
                    <h3>{item.name}</h3>
                    <p>₹{item.price}</p>
                    <Link to={`/restaurant/${restaurantId}`} className="dish-rest">
                      {restaurantName}
                    </Link>
                    <div className="dish-rating">
                      <StarIcon width={9} height={9} /> {item.rating ?? '4.2'}
                    </div>
                    {qty === 0 ? (
                      <button
                        type="button"
                        className="btn-add"
                        onClick={() => addItem(restaurantId, item.id)}
                      >
                        ADD <PlusIcon width={13} height={13} />
                      </button>
                    ) : (
                      <div className="stepper">
                        <button type="button" onClick={() => decrementItem(item.id)} aria-label="Remove one">
                          −
                        </button>
                        <span>{qty}</span>
                        <button type="button" onClick={() => addItem(restaurantId, item.id)} aria-label="Add one">
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Restaurants</h2>
        </div>
        {matchedRestaurants.length > 0 ? (
          <div className="rest-grid">
            {matchedRestaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No results found</h3>
            <p>Try a different dish, cuisine or locality.</p>
            <Link className="btn-outline" to="/">
              Browse all restaurants
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
