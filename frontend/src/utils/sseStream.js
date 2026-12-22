import { API_BASE } from '../api/client.js';

/**
 * Fetch-based SSE client supporting Authorization Bearer header (tokens never leak into URLs).
 * Returns a cleanup function that aborts the active stream and cancels any pending reconnect.
 */
export function connectNotificationStream({
  endpoint,
  token,
  onEvent,
  onStatusChange,
}) {
  if (!token) return () => {};

  let aborted = false;
  let controller = null;
  let retryTimer = null;
  let retryDelay = 2000;

  const parseAndDispatch = (chunk) => {
    const lines = chunk.split(/\r?\n/);
    let eventName = 'message';
    const dataLines = [];

    for (const line of lines) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    try {
      const parsed = JSON.parse(rawData);
      onEvent?.(eventName, parsed);
    } catch {
      onEvent?.(eventName, rawData);
    }
  };

  const connect = async () => {
    if (aborted) return;
    controller = new AbortController();
    onStatusChange?.('connecting');

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 403 || response.status === 503) {
        onStatusChange?.('unauthorized');
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error(`SSE HTTP ${response.status}`);
      }

      retryDelay = 2000;
      onStatusChange?.('live');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || '';
        for (const block of parts) {
          if (block.trim()) parseAndDispatch(block);
        }
      }
    } catch {
      // ignore abort errors; schedule reconnect below if not aborted
    }

    if (!aborted) {
      onStatusChange?.('reconnecting');
      const delay = retryDelay;
      retryDelay = Math.min(15000, Math.round(retryDelay * 1.6));
      retryTimer = window.setTimeout(connect, delay);
    }
  };

  connect();

  return () => {
    aborted = true;
    if (retryTimer) window.clearTimeout(retryTimer);
    if (controller) controller.abort();
  };
}
