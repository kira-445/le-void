import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/client.js';
import AdminPanel from '../pages/admin/AdminPanel.jsx';

/**
 * Verifies the current URL path against the backend ADMIN_URL env variable.
 * The secret admin URL is NEVER stored or bundled in frontend code.
 * Non-matching paths silently render the fallback storefront component.
 */
export default function AdminPathGate({ fallback }) {
  const location = useLocation();
  const [status, setStatus] = useState('checking'); // 'checking' | 'valid' | 'invalid'

  useEffect(() => {
    let active = true;
    const pathname = location.pathname || '/';

    if (pathname === '/' || pathname === '') {
      setStatus('invalid');
      return () => {
        active = false;
      };
    }

    setStatus('checking');
    api
      .post('/admin/verify-path', { path: pathname })
      .then((res) => {
        if (!active) return;
        setStatus(res?.valid ? 'valid' : 'invalid');
      })
      .catch(() => {
        if (!active) return;
        setStatus('invalid');
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
          Loading...
        </span>
      </div>
    );
  }

  if (status === 'valid') {
    return <AdminPanel adminPath={location.pathname} />;
  }

  return fallback;
}
