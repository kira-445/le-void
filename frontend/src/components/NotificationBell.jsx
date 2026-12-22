import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Radio } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.jsx';

const formatTimeAgo = (iso) => {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

const TYPE_LABEL = {
  ORDER_STATUS: 'Order',
  PAYMENT_STATUS: 'Payment',
  INQUIRY_REPLY: 'Support',
  BROADCAST: 'Studio',
  DIRECT_MESSAGE: 'Message',
};

export default function NotificationBell() {
  const {
    notifications,
    unreadCount,
    streamStatus,
    markRead,
    markAllRead,
    deleteNotification,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleItemClick = async (n) => {
    if (!n.isRead) {
      await markRead(n._id);
    }
    setOpen(false);
    if (n.link) {
      navigate(n.link);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="relative h-9 w-9 bg-lavender text-ink border-2 border-ink flex items-center justify-center hover:opacity-90 transition-opacity shadow-[2px_2px_0_#0B1F3A]"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" strokeWidth={2.5} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-pop text-ink text-[9px] font-mono font-bold flex items-center justify-center border border-ink">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] w-[330px] sm:w-[370px] bg-surface border-2 border-ink shadow-brutal-md z-50 overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-ink text-canvas border-b-2 border-ink">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                Notifications
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono text-[8px] font-bold uppercase px-1.5 py-0.5 border border-canvas/30 ${
                  streamStatus === 'live' ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <Radio className="w-2.5 h-2.5" />
                {streamStatus === 'live' ? 'Live' : 'Sync'}
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3 h-3" />
                Mark all
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-line">
            {notifications.length === 0 ? (
              <div className="p-6 text-center">
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  All caught up
                </p>
                <p className="font-sans text-xs text-ink-secondary mt-1">
                  Order updates and studio messages appear here in real time.
                </p>
              </div>
            ) : (
              notifications.slice(0, 12).map((n) => (
                <div
                  key={n._id}
                  className={`flex items-start gap-2.5 px-3.5 py-3 transition-colors ${
                    n.isRead ? 'bg-surface hover:bg-subtle/60' : 'bg-accent/5 hover:bg-accent/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleItemClick(n)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                      )}
                      <span className="font-mono text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-subtle border border-ink/40">
                        {TYPE_LABEL[n.type] || 'Update'}
                      </span>
                      <span className="font-mono text-[9px] text-ink-muted ml-auto shrink-0">
                        {formatTimeAgo(n.createdAt)}
                      </span>
                    </div>
                    <p className="font-sans font-bold text-xs text-ink truncate">
                      {n.title}
                    </p>
                    <p className="font-sans text-[11px] text-ink-secondary line-clamp-2 mt-0.5 leading-snug">
                      {n.message}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNotification(n._id)}
                    className="p-1 text-ink-muted hover:text-accent shrink-0"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <Link
            to="/account?tab=notifications"
            onClick={() => setOpen(false)}
            className="block text-center py-2.5 bg-canvas border-t-2 border-ink font-mono text-[10px] font-bold uppercase tracking-[0.14em] hover:bg-subtle transition-colors"
          >
            View All Notifications
          </Link>
        </div>
      )}
    </div>
  );
}
