import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { connectNotificationStream } from '../utils/sseStream.js';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [streamStatus, setStreamStatus] = useState('idle');
  const [syncTicks, setSyncTicks] = useState({ orders: 0, inquiries: 0, all: 0 });

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      // silent failure when offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setNotifications([]);
      setUnreadCount(0);
      setStreamStatus('idle');
      return;
    }

    refreshNotifications();

    const cleanup = connectNotificationStream({
      endpoint: '/notifications/stream',
      token,
      onStatusChange: (status) => setStreamStatus(status),
      onEvent: (event, payload) => {
        if (event === 'notification' && payload?._id) {
          setNotifications((prev) => {
            if (prev.some((n) => n._id === payload._id)) return prev;
            return [payload, ...prev].slice(0, 60);
          });
          setUnreadCount((prev) => prev + 1);
          showToast(`${payload.title} — ${payload.message}`, 'info', 4800);
        } else if (event === 'sync' && payload?.scope) {
          setSyncTicks((prev) => ({
            ...prev,
            [payload.scope]: (prev[payload.scope] || 0) + 1,
            all: prev.all + 1,
          }));
        }
      },
    });

    return cleanup;
  }, [isAuthenticated, token, refreshNotifications, showToast]);

  const markRead = useCallback(async (id) => {
    try {
      const data = await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount(Number(data.unreadCount ?? 0));
    } catch {
      // ignore
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      const data = await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount(Number(data.unreadCount ?? 0));
    } catch {
      // ignore
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        streamStatus,
        syncTicks,
        refreshNotifications,
        markRead,
        markAllRead,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};
