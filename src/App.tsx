import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminDashboardPage from './components/AdminDashboardPage';
import AdminPage from './components/AdminPage';
import CartDrawer from './components/CartDrawer';
import CheckoutPage from './components/CheckoutPage';
import DashboardPage from './components/DashboardPage';
import Footer from './components/Footer';
import Header from './components/Header';
import HomePage from './components/HomePage';
import InstamartPage from './components/InstamartPage';
import LoginPage from './components/LoginPage';
import MartCartDrawer from './components/MartCartDrawer';
import { LocationModal, LoginModal, Toast } from './components/Modals';

import PartnerPage from './components/PartnerPage';
import RestaurantPage from './components/RestaurantPage';
import RiderPage from './components/RiderPage';
import SearchPage from './components/SearchPage';
import TrackPage from './components/TrackPage';
import { useStore } from './store';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.slice(1));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

function OrderToast() {
  const { toast } = useStore();
  if (!toast) return null;
  return <Toast message={toast} />;
}

export default function App() {
  return (
    <div className="app">
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/restaurant/:id" element={<RestaurantPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/instamart" element={<InstamartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/partner" element={<Navigate to="/partner/rider" replace />} />
          <Route path="/partner/:role" element={<PartnerPage />} />
          <Route path="/track/:orderNo" element={<TrackPage />} />
          <Route path="/rider/:orderNo" element={<RiderPage />} />
          <Route path="/dashboard/:role" element={<DashboardPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <MartCartDrawer />
      <LocationModal />
      <LoginModal />
      <OrderToast />
    </div>
  );
}
