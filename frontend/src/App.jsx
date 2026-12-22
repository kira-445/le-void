import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import RouteProgressBar from './components/RouteProgressBar.jsx';
import AdminPathGate from './components/AdminPathGate.jsx';
import HomePage from './pages/HomePage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartCheckoutPage from './pages/CartCheckoutPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import PolicyPage from './pages/PolicyPage.jsx';

function StoreLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <RouteProgressBar />
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StoreLayout><HomePage /></StoreLayout>} />
      <Route path="/shop" element={<StoreLayout><ShopPage /></StoreLayout>} />
      <Route path="/category/:slug" element={<StoreLayout><ShopPage /></StoreLayout>} />
      <Route path="/product/:slug" element={<StoreLayout><ProductDetailPage /></StoreLayout>} />
      <Route path="/cart" element={<StoreLayout><CartCheckoutPage /></StoreLayout>} />
      <Route path="/account" element={<StoreLayout><AccountPage /></StoreLayout>} />
      <Route path="/contact" element={<StoreLayout><ContactPage /></StoreLayout>} />
      <Route path="/privacy-policy" element={<StoreLayout><PolicyPage /></StoreLayout>} />
      <Route path="/terms" element={<StoreLayout><PolicyPage /></StoreLayout>} />
      <Route path="/shipping-policy" element={<StoreLayout><PolicyPage /></StoreLayout>} />
      <Route path="/refund-policy" element={<StoreLayout><PolicyPage /></StoreLayout>} />
      <Route
        path="*"
        element={
          <AdminPathGate
            fallback={
              <StoreLayout>
                <HomePage />
              </StoreLayout>
            }
          />
        }
      />
    </Routes>
  );
}
