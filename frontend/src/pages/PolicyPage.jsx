import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FileText,
  Mail,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';

const LAST_UPDATED = 'December 22, 2026';

const POLICIES = [
  {
    id: 'privacy',
    path: '/privacy-policy',
    label: 'Privacy Policy',
    tag: '01 · Data & Privacy',
    icon: ShieldCheck,
    summary:
      'How LE VOID Print Studio collects, stores, and protects your personal information when you browse, customise prints, or place an order.',
    sections: [
      {
        heading: 'Information We Collect',
        body: [
          'Account & contact details: your name, email address, phone number, and saved shipping addresses when you register, place an order, or submit a support inquiry.',
          'Order & customisation data: selected products, sizes, colors, custom text monograms, and any artwork files you choose to upload for printing.',
          'Technical & session data: browser local storage tokens used to keep you signed in, save your shopping bag, and maintain your wishlist. We do not sell your personal information to third parties.',
        ],
      },
      {
        heading: 'How We Use Your Information',
        body: [
          'To produce, pack, ship, and provide order tracking updates for your made-to-order purchases.',
          'To send transactional emails and real-time in-app notifications (welcome messages, order confirmations, shipping updates, and support ticket replies).',
          'To respond to customer support requests, prevent fraud, and comply with Indian tax and legal obligations.',
        ],
      },
      {
        heading: 'Payments & Third-Party Services',
        body: [
          'Online payments are processed securely by Razorpay (PCI-DSS compliant). LE VOID Print Studio never stores your card number, CVV, UPI PIN, or net-banking credentials on our servers.',
          'Uploaded custom artwork is securely stored and delivered via Cloudinary so our print desk can accurately produce your order.',
          'Transactional emails are dispatched through our configured SMTP email provider.',
        ],
      },
      {
        heading: 'Data Retention & Your Rights',
        body: [
          'You may request access, correction, or deletion of your account data at any time by writing to studio@levoidprint.in from your registered email address.',
          'Order and invoice records may be retained where required for accounting, warranty, or regulatory compliance.',
        ],
      },
    ],
  },
  {
    id: 'terms',
    path: '/terms',
    label: 'Terms & Conditions',
    tag: '02 · Store Terms',
    icon: FileText,
    summary:
      'The terms governing your use of the LE VOID Print Studio storefront, customisation tools, and purchases made with us.',
    sections: [
      {
        heading: 'Made-to-Order Production',
        body: [
          'All products are printed individually after your order is placed. Slight variations in ink saturation, placement (within a few millimetres), or screen-to-print color tone are normal characteristics of artisan pigment printing.',
          'Product dimensions, garment GSM weights, and paper finishes are displayed accurately as guides; please double-check size selections before confirming your order.',
        ],
      },
      {
        heading: 'Custom Artwork & Intellectual Property',
        body: [
          'By uploading artwork or entering custom text in the Customisation Studio, you confirm that you own the rights or have permission to reproduce the content.',
          'We reserve the right to cancel or refuse orders containing copyrighted material you are not licensed to use, unlawful imagery, or abusive content. All original LE VOID designs, graphics, and site copy remain the property of LE VOID Print Studio.',
        ],
      },
      {
        heading: 'Pricing, Promo Codes & Payments',
        body: [
          'All prices are listed in Indian Rupees (INR). Shipping fees (₹99 below ₹1,499; free at or above ₹1,499) and valid promotional discounts such as FIRST10 are recalculated authoritatively on our server at checkout.',
          'Orders placed via Razorpay enter production once payment is verified. Cash on Delivery (COD) orders are subject to address confirmation.',
        ],
      },
      {
        heading: 'Accounts & Governing Law',
        body: [
          'You are responsible for maintaining the confidentiality of your account password and activity under your account.',
          'These terms are governed by the laws of India, with exclusive jurisdiction in the courts of Kolkata, West Bengal.',
        ],
      },
    ],
  },
  {
    id: 'shipping',
    path: '/shipping-policy',
    label: 'Shipping & Delivery',
    tag: '03 · Dispatch Info',
    icon: Truck,
    summary:
      'Clear production, dispatch, delivery timelines, and shipping fee rules for orders across India.',
    sections: [
      {
        heading: 'Processing & Studio Dispatch',
        body: [
          'Because every piece is made to order at our Kolkata print desk, please allow 2–3 business days for printing, curing, quality inspection, and careful packing.',
          'Custom artwork orders may occasionally take 1 additional business day for print-file verification.',
        ],
      },
      {
        heading: 'Delivery Timelines (Pan-India)',
        body: [
          'Metro cities (Kolkata, Delhi NCR, Mumbai, Bengaluru, Chennai, Hyderabad, Pune): typically 3–5 business days after dispatch.',
          'Tier-2, Tier-3, and remote PIN codes: typically 5–8 business days after dispatch.',
          'Timelines are estimates and may be extended slightly during national holidays, extreme weather, or courier disruptions.',
        ],
      },
      {
        heading: 'Shipping Charges',
        body: [
          'Orders of ₹1,499 or more qualify for FREE standard shipping across India.',
          'Orders below ₹1,499 carry a flat shipping fee of ₹99 calculated automatically at checkout.',
        ],
      },
      {
        heading: 'Tracking & Delivery Issues',
        body: [
          'Once your order is marked Shipped, your tracking ID is emailed to you and posted live inside Account → Orders and your notification bell.',
          'If a package appears delayed, lost, or visibly damaged upon arrival, contact studio@levoidprint.in within 48 hours with your order ID (LV-YYYY-XXXX).',
        ],
      },
    ],
  },
  {
    id: 'refund',
    path: '/refund-policy',
    label: 'Refunds & Cancellations',
    tag: '04 · Returns Policy',
    icon: RotateCcw,
    summary:
      'How cancellations, replacements for damaged or misprinted orders, and refunds are handled for made-to-order goods.',
    sections: [
      {
        heading: 'Order Cancellations',
        body: [
          'You may request cancellation within 6 hours of placing your order (or before it enters print production) by emailing studio@levoidprint.in or contacting us with your order ID.',
          'Once an order has entered printing or been dispatched, cancellations cannot be guaranteed.',
        ],
      },
      {
        heading: 'Damaged, Defective, or Wrong Items',
        body: [
          'We gladly offer a free replacement or full refund if your item arrives damaged in transit, has a print defect, or differs from what you ordered.',
          'Please reach out within 7 days of delivery with clear photos of the product, defect, and packaging alongside your order ID.',
        ],
      },
      {
        heading: 'Custom & Made-to-Order Returns',
        body: [
          'Because custom-text and uploaded-artwork items are produced uniquely for you, they cannot be returned or exchanged for change of mind or incorrect size selection unless the item is defective, misprinted, or damaged.',
          'For standard (non-custom) apparel sizing issues, contact us within 7 days of delivery to check exchange eligibility.',
        ],
      },
      {
        heading: 'Refund Processing Timeline',
        body: [
          'Approved refunds are initiated within 2 business days to the original payment method (UPI, card, or bank account via Razorpay).',
          'Depending on your bank or payment provider, it typically takes 5–7 business days for the refunded amount to reflect in your account.',
        ],
      },
    ],
  },
];

export default function PolicyPage() {
  const { pathname } = useLocation();
  const active = POLICIES.find((p) => p.path === pathname) || POLICIES[0];
  const ActiveIcon = active.icon;

  return (
    <main className="bg-canvas py-12 px-4 sm:px-6 lg:px-8 min-h-[75vh]">
      <div className="max-w-[1280px] mx-auto">
        {/* Header */}
        <div className="border-b-2 border-ink pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-[0.16em] bg-pop text-ink px-2.5 py-1 border-2 border-ink shadow-brutal-sm -rotate-1 mb-3">
              {active.tag}
            </span>
            <h1 className="font-display font-black uppercase text-3xl sm:text-4xl tracking-tight text-ink">
              {active.label}
            </h1>
            <p className="font-sans text-sm sm:text-base text-ink-secondary mt-2 max-w-2xl">
              {active.summary}
            </p>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-surface border-2 border-ink px-3 py-1.5 self-start sm:self-auto shrink-0">
            Updated: {LAST_UPDATED}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-surface border-2 border-ink shadow-brutal-sm p-3 space-y-1.5 lg:sticky lg:top-24">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted px-3 pt-1 pb-2 border-b border-line">
              Studio Policies
            </p>
            {POLICIES.map((p) => {
              const Icon = p.icon;
              const isCurrent = p.id === active.id;
              return (
                <Link
                  key={p.id}
                  to={p.path}
                  className={`flex items-center gap-2.5 px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider border-2 transition-colors ${
                    isCurrent
                      ? 'bg-ink text-canvas border-ink'
                      : 'border-transparent text-ink hover:bg-subtle'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-pop' : 'text-accent'}`} />
                  {p.label}
                </Link>
              );
            })}
          </aside>

          {/* Policy Body */}
          <article className="lg:col-span-9 space-y-5">
            {active.sections.map((section, idx) => (
              <section
                key={section.heading}
                className="bg-surface border-2 border-ink shadow-brutal-sm p-6 sm:p-7"
              >
                <div className="flex items-center gap-3 border-b-2 border-ink pb-3 mb-4">
                  <span className="font-mono text-[10px] font-bold bg-pop text-ink border border-ink px-2 py-0.5">
                    0{idx + 1}
                  </span>
                  <h2 className="font-display font-black uppercase text-base sm:text-lg text-ink">
                    {section.heading}
                  </h2>
                </div>
                <ul className="space-y-3 font-sans text-sm sm:text-base text-ink-secondary leading-relaxed">
                  {section.body.map((paragraph, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2.5">
                      <span className="w-2 h-2 mt-2 bg-accent shrink-0" />
                      <span>{paragraph}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {/* Help Box */}
            <div className="bg-ink text-canvas border-2 border-ink shadow-brutal-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 bg-pop text-ink border-2 border-canvas flex items-center justify-center shrink-0">
                  <ActiveIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-black uppercase text-base">
                    Questions About This Policy?
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-canvas/80 mt-0.5">
                    Reach our Kolkata print desk at{' '}
                    <a href="mailto:studio@levoidprint.in" className="text-pop underline font-mono text-xs">
                      studio@levoidprint.in
                    </a>{' '}
                    — we typically respond within one business day.
                  </p>
                </div>
              </div>
              <Link
                to="/contact"
                className="h-10 px-5 bg-pop text-ink font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 brutal-btn shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                Contact Us
              </Link>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
