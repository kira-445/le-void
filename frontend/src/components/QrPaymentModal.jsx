import React, { useMemo } from 'react';
import { CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react';
import { formatINR } from '../data/catalogMeta.js';

/**
 * Generates a deterministic 25x25 demonstration QR matrix from a string payload.
 * Pure local SVG — initiates NO real UPI or financial transaction.
 */
function buildDemoQrMatrix(seedText) {
  const size = 25;
  const grid = Array.from({ length: size }, () => Array(size).fill(null));

  const placeFinder = (row0, col0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = row0 + r;
        const cc = col0 + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const isBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const isOuter = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = !isBorder && (isOuter || isInner);
      }
    }
  };

  const placeAlignment = (centerR, centerC) => {
    for (let r = -2; r <= 2; r += 1) {
      for (let c = -2; c <= 2; c += 1) {
        const isOuter = Math.abs(r) === 2 || Math.abs(c) === 2;
        const isCenter = r === 0 && c === 0;
        grid[centerR + r][centerC + c] = isOuter || isCenter;
      }
    }
  };

  // Finder squares
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern
  placeAlignment(size - 7, size - 7);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
  }

  // Deterministic PRNG seeded by payload
  let h = 2166136261;
  const text = String(seedText || 'DEMO');
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const nextBit = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) % 2 === 1;
  };

  // Leave center 5x5 clear for brand badge
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (r >= 10 && r <= 14 && c >= 10 && c <= 14) {
        grid[r][c] = false;
      } else if (grid[r][c] === null) {
        grid[r][c] = nextBit();
      }
    }
  }

  return grid;
}

export default function QrPaymentModal({
  open,
  order,
  qrPayload,
  confirming,
  successTxnId,
  onConfirm,
  onClose,
  onViewReceipt,
}) {
  const matrix = useMemo(() => buildDemoQrMatrix(qrPayload || order?.orderId), [qrPayload, order?.orderId]);

  if (!open || !order) return null;

  const size = matrix.length;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-payment-title"
    >
      <div
        className="absolute inset-0 bg-ink/70 backdrop-blur-[2px]"
        onClick={() => {
          if (!confirming && !successTxnId) onClose();
        }}
      />

      <div className="relative w-full max-w-md bg-surface border-2 border-ink shadow-[8px_8px_0_#FFD23F] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-ink text-canvas px-5 py-4 border-b-2 border-ink flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] bg-pop text-ink px-2 py-0.5 mb-1">
              <ShieldAlert className="w-3 h-3" />
              Demo Payment · No Real Charge
            </span>
            <h2 id="qr-payment-title" className="font-display font-black uppercase text-lg leading-tight">
              {successTxnId ? 'Payment Successful' : 'Scan & Pay'}
            </h2>
          </div>

          {!confirming && !successTxnId && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 border border-canvas/40 flex items-center justify-center hover:bg-pop hover:text-ink hover:border-pop transition-colors"
              aria-label="Cancel payment"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        {successTxnId ? (
          <div className="p-7 text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-accent text-white border-2 border-ink shadow-brutal-sm flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display font-black uppercase text-xl text-ink">
                Payment Confirmed!
              </p>
              <p className="font-sans text-sm text-ink-secondary mt-1">
                Order <strong>{order.orderId}</strong> is now marked as{' '}
                <strong className="text-accent">Paid</strong>.
              </p>
            </div>

            <div className="bg-canvas border-2 border-ink p-3.5 font-mono text-xs space-y-1">
              <p className="text-[10px] uppercase text-ink-muted">Transaction ID</p>
              <p className="font-bold text-ink break-all">{successTxnId}</p>
              <p className="text-[11px] font-bold text-accent pt-1">
                Amount: {formatINR(order.total)}
              </p>
            </div>

            <button
              type="button"
              onClick={onViewReceipt}
              className="w-full h-11 bg-ink text-canvas font-mono text-xs font-bold uppercase tracking-[0.12em] brutal-btn"
            >
              View Order Confirmation
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Order ID & Total Summary Strip */}
            <div className="grid grid-cols-2 border-2 border-ink bg-canvas">
              <div className="p-3 border-r-2 border-ink">
                <p className="font-mono text-[9px] font-bold uppercase text-ink-muted">Order ID</p>
                <p className="font-display font-black text-sm text-ink mt-0.5 truncate">
                  {order.orderId}
                </p>
              </div>
              <div className="p-3 text-right">
                <p className="font-mono text-[9px] font-bold uppercase text-ink-muted">Total Amount</p>
                <p className="font-display font-black text-lg text-accent mt-0.5 tabular-nums">
                  {formatINR(order.total)}
                </p>
              </div>
            </div>

            {/* Generated Demo QR Code */}
            <div className="flex flex-col items-center">
              <div className="relative bg-white p-3.5 border-2 border-ink shadow-brutal-sm">
                <svg
                  viewBox={`-1 -1 ${size + 2} ${size + 2}`}
                  className="w-52 h-52 sm:w-56 sm:h-56 block"
                  role="img"
                  aria-label={`Demo QR code for order ${order.orderId}`}
                  shapeRendering="crispEdges"
                >
                  <rect x="-1" y="-1" width={size + 2} height={size + 2} fill="#FFFFFF" />
                  {matrix.map((row, r) =>
                    row.map((cell, c) =>
                      cell ? (
                        <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0B1F3A" />
                      ) : null
                    )
                  )}
                </svg>

                {/* Center LV Demo Mark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-10 h-10 bg-pop text-ink border-2 border-ink flex items-center justify-center font-display font-black text-xs tracking-tighter">
                    LV
                  </div>
                </div>
              </div>

              <p className="font-sans text-sm font-semibold text-ink text-center mt-4">
                Scan this QR code to complete your payment.
              </p>
              <p className="font-mono text-[10px] text-ink-muted text-center mt-1">
                Demonstration QR only — does not initiate any real transaction.
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={confirming}
                onClick={onConfirm}
                className="w-full h-12 bg-accent text-white font-mono text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 brutal-btn disabled:opacity-60"
              >
                {confirming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming Payment...
                  </>
                ) : (
                  'Confirm Payment'
                )}
              </button>

              <button
                type="button"
                disabled={confirming}
                onClick={onClose}
                className="w-full h-10 bg-canvas text-ink font-mono text-[10px] font-bold uppercase tracking-wider border-2 border-ink hover:bg-subtle disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
