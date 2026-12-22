import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  QrCode,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import api from '../api/client.js';
import QrPaymentModal from '../components/QrPaymentModal.jsx';
import {
  FALLBACK_IMG_SVG,
  FREE_SHIPPING_THRESHOLD,
  formatINR,
} from '../data/catalogMeta.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function CartCheckoutPage() {
  const {
    items,
    promoCode,
    subtotal,
    discount,
    shippingFee,
    total,
    remainingForFreeShipping,
    freeShippingProgress,
    updateQty,
    removeItem,
    clearCart,
    applyPromoCode,
    removePromoCode,
  } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [promoInput, setPromoInput] = useState(promoCode || '');
  const [paymentMethod, setPaymentMethod] = useState('QR');
  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Simulated QR Payment Modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [pendingQrOrder, setPendingQrOrder] = useState(null);
  const [qrPayload, setQrPayload] = useState('');
  const [qrCancelToken, setQrCancelToken] = useState('');
  const [confirmingQr, setConfirmingQr] = useState(false);
  const [qrSuccessTxnId, setQrSuccessTxnId] = useState('');
  const [qrFinalOrder, setQrFinalOrder] = useState(null);

  const [shipping, setShipping] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    pin: '',
  });

  useEffect(() => {
    if (user) {
      const addr = user.addresses?.[0];
      setShipping((prev) => ({
        name: prev.name || addr?.name || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || addr?.phone || user.phone || '',
        address: prev.address || addr?.line || '',
        city: prev.city || addr?.city || '',
        pin: prev.pin || addr?.pin || '',
      }));
    }
  }, [user]);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    showToast(res.message, res.ok ? 'success' : 'error');
  };

  const payloadItems = items.map((i) => ({
    productId: i.productId,
    slug: i.slug,
    name: i.name,
    color: i.color,
    size: i.size,
    qty: i.qty,
    customText: i.customText,
    customArtUrl: i.customArtUrl,
    customMeta: i.customMeta,
  }));

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!shipping.name || !shipping.address || !shipping.city || !shipping.pin) {
      showToast('Please complete all required shipping fields.', 'error');
      return;
    }

    setProcessing(true);

    try {
      if (paymentMethod === 'COD') {
        const res = await api.post('/orders/cod', {
          items: payloadItems,
          promoCode,
          shipping,
        });
        setConfirmedOrder(res.order);
        clearCart();
        showToast(`Order ${res.order.orderId} confirmed (COD)!`, 'success');
        return;
      }

      // Simulated Demo QR Payment Flow
      const initRes = await api.post('/payments/initiate', {
        items: payloadItems,
        promoCode,
        shipping,
      });

      setPendingQrOrder(initRes.order);
      setQrPayload(initRes.qrPayload);
      setQrCancelToken(initRes.cancelToken || '');
      setQrSuccessTxnId('');
      setQrFinalOrder(null);
      setQrModalOpen(true);
    } catch (err) {
      showToast(err.message || 'Checkout failed. Please try again.', 'error', 4500);
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmQrPayment = async () => {
    if (!pendingQrOrder?.orderId) return;
    setConfirmingQr(true);
    try {
      const res = await api.post('/payments/confirm', {
        orderId: pendingQrOrder.orderId,
      });
      setQrSuccessTxnId(res.transactionId || res.order?.transactionId || 'TXN-DEMO');
      setQrFinalOrder(res.order);
      clearCart();
      showToast(`Payment successful! Order ${res.order.orderId} confirmed.`, 'success');

      window.setTimeout(() => {
        setQrModalOpen(false);
        setConfirmedOrder(res.order);
      }, 1300);
    } catch (err) {
      showToast(err.message || 'Could not confirm payment.', 'error');
    } finally {
      setConfirmingQr(false);
    }
  };

  const handleCancelQrModal = async () => {
    const orderToCancel = pendingQrOrder;
    const token = qrCancelToken;
    setQrModalOpen(false);
    setPendingQrOrder(null);
    setQrPayload('');
    setQrCancelToken('');
    setQrSuccessTxnId('');
    setQrFinalOrder(null);

    if (orderToCancel?.orderId && token && !qrSuccessTxnId) {
      api
        .delete(`/payments/pending/${encodeURIComponent(orderToCancel.orderId)}`, {
          headers: { 'x-cancel-token': token },
        })
        .catch(() => {});
      showToast('Payment cancelled.', 'info');
    }
  };

  const handleViewReceiptFromModal = () => {
    if (!qrFinalOrder) return;
    setQrModalOpen(false);
    setConfirmedOrder(qrFinalOrder);
  };

  // Order Confirmed + Printable Receipt View
  if (confirmedOrder) {
    return (
      <main className="bg-canvas py-12 px-4 sm:px-6 lg:px-8 min-h-screen">
        <div className="max-w-3xl mx-auto">
          <div className="print-receipt bg-surface border-2 border-ink shadow-brutal-xl p-7 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 bg-accent text-white font-mono text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 border border-ink mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Order Confirmed
                </div>
                <h1 className="font-display font-black uppercase text-2xl sm:text-3xl">
                  {confirmedOrder.orderId}
                </h1>
                <p className="font-sans text-sm text-ink-secondary mt-1">
                  Thank you, {confirmedOrder.shipping?.name}. Your prints are queued for production.
                </p>
              </div>
              <div className="text-left sm:text-right font-mono text-[11px]">
                <p className="font-bold uppercase">LE VOID Print Studio</p>
                <p className="text-ink-muted">Kolkata · Made to Order</p>
                <p className="mt-1 text-accent font-bold">
                  {confirmedOrder.paymentMethod === 'QR' ? 'QR PAYMENT' : confirmedOrder.paymentMethod} · {confirmedOrder.paymentStatus}
                </p>
                {confirmedOrder.transactionId && (
                  <p className="mt-0.5 text-[10px] text-ink-muted">
                    Txn ID: {confirmedOrder.transactionId}
                  </p>
                )}
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-3">
              {confirmedOrder.items?.map((item, idx) => (
                <div
                  key={`${item.slug}-${idx}`}
                  className="flex items-center justify-between gap-4 pb-3 border-b border-line"
                >
                  <div>
                    <p className="font-sans font-bold text-sm">{item.name}</p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      {item.color} · {item.size} · Qty {item.qty}
                    </p>
                    {item.customText && (
                      <p className="font-mono text-[10px] text-accent">
                        Custom Text: &quot;{item.customText}&quot;
                      </p>
                    )}
                    {item.customArtUrl && (
                      <p className="font-mono text-[10px] text-accent">
                        Custom Artwork Attached
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums">
                    {formatINR(item.price * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals + Ship To */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="bg-canvas border-2 border-ink p-4 font-sans text-sm">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  Shipping To
                </p>
                <p className="font-bold text-ink">{confirmedOrder.shipping?.name}</p>
                <p className="text-ink-secondary">{confirmedOrder.shipping?.address}</p>
                <p className="text-ink-secondary">
                  {confirmedOrder.shipping?.city} — {confirmedOrder.shipping?.pin}
                </p>
              </div>

              <div className="space-y-1.5 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Subtotal</span>
                  <span>{formatINR(confirmedOrder.subtotal)}</span>
                </div>
                {confirmedOrder.discount > 0 && (
                  <div className="flex justify-between text-accent">
                    <span>Discount ({confirmedOrder.promoCode})</span>
                    <span>−{formatINR(confirmedOrder.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Shipping</span>
                  <span>
                    {confirmedOrder.shippingFee === 0 ? 'FREE' : formatINR(confirmedOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t-2 border-ink font-display font-black text-base">
                  <span>Total</span>
                  <span>{formatINR(confirmedOrder.total)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-11 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-2 brutal-btn"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <Link
                to="/shop"
                className="h-11 px-5 bg-surface text-ink font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-2 brutal-btn hover:bg-subtle"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-canvas py-10 px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="max-w-[1440px] mx-auto">
        <div className="border-b-2 border-ink pb-5 mb-8">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-1">
            Studio Checkout
          </p>
          <h1 className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
            Shopping Bag
          </h1>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="bg-surface border-2 border-ink shadow-brutal-sm p-4 mb-8">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider flex items-center gap-2">
              <Truck className="w-4 h-4 text-accent" />
              {remainingForFreeShipping === 0 && subtotal > 0
                ? 'Unlocked Free Studio Shipping!'
                : `Add ${formatINR(remainingForFreeShipping)} more for Free Shipping (₹${FREE_SHIPPING_THRESHOLD.toLocaleString('en-IN')})`}
            </span>
            <span className="font-mono text-[10px] font-bold text-ink-muted">
              {Math.round(freeShippingProgress)}%
            </span>
          </div>
          <div className="h-2.5 w-full bg-subtle border-2 border-ink overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bg-surface border-2 border-ink shadow-brutal-md p-14 text-center max-w-xl mx-auto">
            <ShoppingBag className="w-10 h-10 mx-auto text-ink-muted mb-3" />
            <h2 className="font-display font-black uppercase text-2xl">Your Bag Is Empty</h2>
            <p className="font-sans text-sm text-ink-secondary mt-2">
              Explore our archival posters, heavyweight tees, and custom-ready objects.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center h-11 px-6 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-wider brutal-btn"
            >
              Shop Collections
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-7 space-y-4">
              {items.map((item) => (
                <div
                  key={item.lineKey}
                  className="bg-surface border-2 border-ink shadow-brutal-sm p-4 flex flex-col sm:flex-row gap-4"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-full sm:w-28 h-28 bg-subtle border-2 border-ink shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.img}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMG_SVG;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-sans font-bold text-base hover:text-accent transition-colors"
                        >
                          {item.name}
                        </Link>
                        <p className="font-mono text-[10px] text-ink-muted uppercase mt-0.5">
                          {item.color} · {item.size}
                        </p>
                        {item.customText && (
                          <p className="font-mono text-[10px] font-bold text-accent mt-1">
                            Text: &quot;{item.customText}&quot;
                          </p>
                        )}
                        {item.customArtUrl && (
                          <p className="font-mono text-[10px] font-bold text-accent">
                            Custom Artwork Attached
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.lineKey)}
                        className="text-ink-muted hover:text-accent p-1"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-line">
                      <div className="flex items-center border-2 border-ink bg-canvas h-8">
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, item.qty - 1)}
                          className="w-8 h-full flex items-center justify-center hover:bg-subtle"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, item.qty + 1)}
                          className="w-8 h-full flex items-center justify-center hover:bg-subtle"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-display font-black text-base tabular-nums">
                        {formatINR(item.price * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Checkout Form & Summary */}
            <div className="lg:col-span-5 bg-surface border-2 border-ink shadow-brutal-md p-6 space-y-6">
              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="space-y-2">
                <label className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-accent" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="FIRST10"
                    className="flex-1 h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs uppercase focus:outline-none focus:border-accent"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 bg-ink text-canvas font-mono text-[10px] font-bold uppercase tracking-wider brutal-btn"
                  >
                    Apply
                  </button>
                </div>
                {promoCode && (
                  <div className="flex items-center justify-between font-mono text-[10px] text-accent font-bold">
                    <span>Applied: {promoCode} (10% OFF)</span>
                    <button
                      type="button"
                      onClick={() => {
                        removePromoCode();
                        setPromoInput('');
                      }}
                      className="underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </form>

              {/* Price Summary */}
              <div className="border-y-2 border-ink py-4 space-y-2 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Subtotal</span>
                  <span className="font-bold tabular-nums">{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-accent">
                    <span>Promo ({promoCode})</span>
                    <span className="font-bold tabular-nums">−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-ink-secondary">Shipping</span>
                  <span className="font-bold tabular-nums">
                    {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-line font-display font-black text-lg">
                  <span>Total</span>
                  <span className="tabular-nums">{formatINR(total)}</span>
                </div>
              </div>

              {/* Shipping Form & Payment Selector */}
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                  Shipping Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={shipping.name}
                    onChange={(e) => setShipping({ ...shipping, name: e.target.value })}
                    placeholder="Full Name *"
                    className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                  />
                  <input
                    type="tel"
                    value={shipping.phone}
                    onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                    placeholder="Phone Number"
                    className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                  />
                </div>
                <input
                  type="email"
                  required
                  value={shipping.email}
                  onChange={(e) => setShipping({ ...shipping, email: e.target.value })}
                  placeholder="Email for Order Receipt *"
                  className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                />
                <input
                  type="text"
                  required
                  value={shipping.address}
                  onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                  placeholder="Street Address / Flat / Landmark *"
                  className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    placeholder="City *"
                    className="h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    required
                    value={shipping.pin}
                    onChange={(e) => setShipping({ ...shipping, pin: e.target.value })}
                    placeholder="PIN Code *"
                    className="h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                {/* Payment Method */}
                <div className="space-y-2 pt-2">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-secondary">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('QR')}
                      className={`p-3 border-2 border-ink text-left flex items-center gap-2.5 transition-all ${
                        paymentMethod === 'QR'
                          ? 'bg-ink text-canvas shadow-[3px_3px_0_#157A74]'
                          : 'bg-canvas text-ink hover:bg-subtle'
                      }`}
                    >
                      <QrCode className="w-4 h-4 shrink-0 text-accent" />
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase">
                          Pay via QR
                        </span>
                        <span className={`block font-sans text-[11px] ${paymentMethod === 'QR' ? 'text-line' : 'text-ink-muted'}`}>
                          Demo QR Payment
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`p-3 border-2 border-ink text-left flex items-center gap-2.5 transition-all ${
                        paymentMethod === 'COD'
                          ? 'bg-ink text-canvas shadow-[3px_3px_0_#157A74]'
                          : 'bg-canvas text-ink hover:bg-subtle'
                      }`}
                    >
                      <Wallet className="w-4 h-4 shrink-0 text-accent" />
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase">
                          Cash on Delivery
                        </span>
                        <span className={`block font-sans text-[11px] ${paymentMethod === 'COD' ? 'text-line' : 'text-ink-muted'}`}>
                          Pay on arrival
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full h-12 bg-accent text-white font-mono text-xs font-bold uppercase tracking-[0.14em] brutal-btn disabled:opacity-60"
                >
                  {processing
                    ? 'Processing...'
                    : paymentMethod === 'QR'
                    ? 'Pay'
                    : `Place COD Order — ${formatINR(total)}`}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <QrPaymentModal
        open={qrModalOpen}
        order={pendingQrOrder}
        qrPayload={qrPayload}
        confirming={confirmingQr}
        successTxnId={qrSuccessTxnId}
        onConfirm={handleConfirmQrPayment}
        onClose={handleCancelQrModal}
        onViewReceipt={handleViewReceiptFromModal}
      />
    </main>
  );
}
