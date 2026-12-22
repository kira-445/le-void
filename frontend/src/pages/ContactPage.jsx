import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import api from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

const FAQS = [
  {
    q: 'How long does made-to-order printing take?',
    a: 'All apparel, posters, and custom-personalised prints are produced fresh in our Kolkata studio and dispatched within 2–3 business days.',
  },
  {
    q: 'What artwork file formats work best in the Customisation Studio?',
    a: 'Upload PNG (transparent background recommended), JPG, WEBP, or crisp vector SVG files up to 5MB. Assets are stored securely on Cloudinary.',
  },
  {
    q: 'Do you offer free shipping and promo codes?',
    a: 'Yes! Orders of ₹1,499 or more ship free across India (₹99 flat below threshold). Use code FIRST10 at checkout for 10% off your subtotal.',
  },
  {
    q: 'Can I request bulk studio or corporate print runs?',
    a: 'Absolutely. Use the inquiry form and select "Bulk / Custom Collaboration" with quantities and desired print dates.',
  },
];

export default function ContactPage() {
  const { showToast } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    topic: 'Custom Print Question',
    orderRef: '',
    message: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact', form);
      setTicket(res.inquiry);
      setForm({
        name: '',
        email: '',
        topic: 'Custom Print Question',
        orderRef: '',
        message: '',
      });
      showToast(`Ticket ${res.inquiry.ticketId} logged!`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not send inquiry.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-canvas py-10 sm:py-14 px-4 sm:px-6 lg:px-8 min-h-screen">
      <div className="max-w-[1440px] mx-auto">
        <div className="border-b-2 border-ink pb-6 mb-10">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
            Studio Desk
          </p>
          <h1 className="font-display font-black uppercase text-3xl sm:text-5xl tracking-tight">
            Contact Us
          </h1>
          <p className="font-sans text-sm sm:text-base text-ink-secondary mt-2 max-w-2xl">
            Questions about paper weight, custom artwork sizing, or an active print order? Reach
            out directly to our Kolkata print desk.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Direct Studio Channels + Expandable FAQs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface border-2 border-ink shadow-brutal-md p-6 space-y-5">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] border-b-2 border-ink pb-3">
                Direct Studio Channels
              </h2>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-accent text-white border-2 border-ink flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Email</p>
                  <a
                    href="mailto:studio@levoidprint.in"
                    className="font-mono text-sm font-bold text-ink hover:text-accent"
                  >
                    studio@levoidprint.in
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-ink text-canvas border-2 border-ink flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    Print Studio
                  </p>
                  <p className="font-sans text-sm font-medium text-ink">
                    14B Hindustan Park, Gariahat
                    <br />
                    Kolkata, West Bengal 700029
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 bg-subtle text-ink border-2 border-ink flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase text-ink-muted">Hours</p>
                  <p className="font-sans text-sm font-medium text-ink">
                    Mon – Sat · 10:00 AM – 7:00 PM IST
                  </p>
                </div>
              </div>
            </div>

            {/* Expandable Quick Answers */}
            <div className="bg-surface border-2 border-ink shadow-brutal-sm p-6">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] border-b-2 border-ink pb-3 mb-3">
                Quick Answers
              </h2>
              <div className="divide-y divide-line">
                {FAQS.map((faq, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={faq.q} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-3 text-left font-sans font-bold text-sm hover:text-accent transition-colors"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            open ? 'rotate-180 text-accent' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <p className="font-sans text-sm text-ink-secondary mt-2 leading-relaxed">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Inquiry Ticket Form */}
          <div className="lg:col-span-7 bg-surface border-2 border-ink shadow-brutal-md p-6 sm:p-8">
            {ticket ? (
              <div className="text-center py-8 space-y-4">
                <CheckCircle2 className="w-12 h-12 mx-auto text-accent" />
                <span className="inline-block font-mono text-[10px] font-bold uppercase bg-ink text-canvas px-3 py-1">
                  Ticket Logged
                </span>
                <h2 className="font-display font-black uppercase text-3xl">{ticket.ticketId}</h2>
                <p className="font-sans text-sm text-ink-secondary max-w-md mx-auto">
                  Thanks, {ticket.name}. We saved your inquiry and sent a confirmation email to{' '}
                  <strong>{ticket.email}</strong>. Our studio desk replies within one business day.
                </p>
                <button
                  type="button"
                  onClick={() => setTicket(null)}
                  className="mt-2 h-10 px-5 bg-ink text-canvas font-mono text-[11px] font-bold uppercase brutal-btn"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="border-b-2 border-ink pb-3">
                  <h2 className="font-display font-black uppercase text-xl">
                    Open a Studio Ticket
                  </h2>
                  <p className="font-sans text-sm text-ink-secondary mt-1">
                    Receive an instant confirmation ticket ID (LV-MSG-XXXX).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full h-11 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full h-11 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      Topic *
                    </label>
                    <select
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                      className="w-full h-11 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                    >
                      <option value="Custom Print Question">Custom Print Question</option>
                      <option value="Order Status / Shipping">Order Status / Shipping</option>
                      <option value="Bulk / Custom Collaboration">
                        Bulk / Custom Collaboration
                      </option>
                      <option value="Damaged Print Replacement">Damaged Print Replacement</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      Order Ref (optional)
                    </label>
                    <input
                      type="text"
                      value={form.orderRef}
                      onChange={(e) => setForm({ ...form, orderRef: e.target.value })}
                      placeholder="LV-2026-XXXX"
                      className="w-full h-11 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us about your print idea, artwork dimensions, or order..."
                    className="w-full p-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 px-7 bg-accent text-white font-mono text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 brutal-btn disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
