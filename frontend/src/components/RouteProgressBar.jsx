import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export default function RouteProgressBar() {
  const { pathname, search } = useLocation();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setVisible(true);
    setProgress(28);

    const t1 = window.setTimeout(() => setProgress(78), 110);
    const t2 = window.setTimeout(() => setProgress(100), 260);
    const t3 = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 460);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [pathname, search]);

  if (!visible) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[120] h-[3px] bg-transparent pointer-events-none no-print"
      aria-hidden="true"
    >
      <div
        className="h-full bg-accent transition-all duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
