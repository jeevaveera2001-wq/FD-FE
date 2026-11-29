import { Link } from 'react-router-dom';
import { cities } from '../data';

const columns = [
  {
    title: 'Company',
    links: ['About us', 'Careers', 'Team', 'Order Machi One', 'Order Machi Instamart', 'Order Machi Genie'],
  },
  {
    title: 'Contact us',
    links: [
      'Help & Support',
      'Become Restaurant Partner',
      'Rider Partner',
      'Store Partner',
    ],
  },
  {
    title: 'Legal',
    links: [
      'Terms & Conditions',
      'Refund & Cancellation',
      'Privacy Policy',
      'Cookie Policy',
      'Offer Terms',
    ],
  },
  {
    title: 'Available in',
    links: ['Dharmapuri', 'Salem', 'Krishnagiri'],
  },
];

const partnerDashboards: Record<string, string> = {
  'Become Restaurant Partner': '/partner/restaurant?mode=signup',
  'Rider Partner': '/dashboard/rider',
  'Store Partner': '/dashboard/store',
};

const linkTarget = (link: string) => {
  if (link === 'Order Machi Instamart') return '/instamart';
  if (partnerDashboards[link]) return partnerDashboards[link];
  if (link === 'Help & Support') return '/#help';
  if (['Dharmapuri', 'Salem', 'Krishnagiri'].includes(link)) {
    return `/search?q=${encodeURIComponent(link)}`;
  }
  return '/search';
};

export default function Footer() {
  return (
    <footer className="site-footer" id="help">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" className="brand-link">
              <span className="brand">
                <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true">
                  <rect width="64" height="64" rx="14" fill="#fc8019" />
                  <path
                    d="M18 16h28v5H18zM18 27h28c0 9-5.5 13.5-10 15v8h-8v-8c-4.5-1.5-10-6-10-15z"
                    fill="#fff"
                  />
                </svg>
                <span className="brand-word">Order Machi</span>
              </span>
            </Link>
                          <p className="footer-tagline">
              Food and daily essentials from local restaurants and stores, delivered across
              Dharmapuri, Salem and Krishnagiri.
            </p>
            <div className="store-badges">
              <span className="store-badge">
                <small>Download on the</small>
                App Store
              </span>
              <span className="store-badge">
                <small>Get it on</small>
                Google Play
              </span>
            </div>
          </div>

          <div className="footer-links">
            {columns.map((column) => (
              <div key={column.title} className="footer-column">
                <h4>{column.title}</h4>
                <ul>
                  {column.links.map((link) => (
                    <li key={link}>
                      <Link to={linkTarget(link)}>{link}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="footer-cities">
          <h4>We deliver to:</h4>
          <p>{cities.join(' · ')} — Tamil Nadu. More cities coming soon.</p>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Order Machi Technologies Pvt. Ltd. All rights reserved.</span>
          <div className="footer-social">
            <span>Facebook</span>
            <span>Instagram</span>
            <span>X</span>
            <span>LinkedIn</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
