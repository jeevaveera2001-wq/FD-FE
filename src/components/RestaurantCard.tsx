import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Restaurant } from '../data';
import { HeartIcon, PercentIcon, StarIcon } from '../icons';

export default function RestaurantCard({ restaurant }: { restaurant: Restaurant }) {
  const [favourite, setFavourite] = useState(false);

  return (
    <article className="rest-card">
      <Link to={`/restaurant/${restaurant.id}`} className="rest-cover">
        <img src={restaurant.image} alt={restaurant.name} loading="lazy" />
        <span className="rest-offer">
          <PercentIcon width={13} height={13} />
          {restaurant.offer}
        </span>
        <button
          type="button"
          className={`rest-fav${favourite ? ' is-active' : ''}`}
          aria-label={favourite ? 'Remove from favourites' : 'Add to favourites'}
          onClick={(event) => {
            event.preventDefault();
            setFavourite((value) => !value);
          }}
        >
          <HeartIcon width={17} height={17} />
        </button>
        {restaurant.promoted && <span className="rest-promoted">Promoted</span>}
      </Link>
      <div className="rest-body">
        <div className="rest-title-row">
          <h3>{restaurant.name}</h3>
          <span className="rating-pill">
            {restaurant.rating.toFixed(1)}
            <StarIcon width={10} height={10} />
          </span>
        </div>
        <p className="rest-meta">{restaurant.cuisines.join(', ')}</p>
        <p className="rest-meta">
          {restaurant.area} • {restaurant.distanceKm} km
        </p>
        <p className="rest-price">₹{restaurant.priceForTwo} for two</p>
        <p className="rest-time">{restaurant.deliveryTime} mins</p>
      </div>
    </article>
  );
}
