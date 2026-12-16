'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { streamServiceLogs } from '@/lib/api';

const MAX_LINES = 1000;

/**
 * Live container logs of a service, read line by line from the stream
 * endpoint. `endedLine` is appended when the server closes the stream.
 */
export function useServiceLogs(id: string, endedLine: string, autoStart = false) {
  const [lines, setLines] = useState<string[]>([]);
  const [streaming, setStreaming] = useState(false);
  const ctrl = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    ctrl.current?.abort();
    ctrl.current = null;
    setStreaming(false);
  }, []);

  const start = useCallback(async () => {
    ctrl.current?.abort();
    const ac = new AbortController();
    ctrl.current = ac;
    setLines([]);
    setStreaming(true);
    try {
      const res = await streamServiceLogs(id, ac.signal);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n');
        buf = parts.pop() ?? '';
        if (parts.length) {
          setLines((prev) => [...prev, ...parts].slice(-MAX_LINES));
        }
      }
      if (buf.trim()) setLines((prev) => [...prev, buf].slice(-MAX_LINES));
      setLines((prev) => [...prev, endedLine]);
    } catch {
      // aborted by the user or a stream error — nothing to surface
    } finally {
      if (ctrl.current === ac) ctrl.current = null;
      setStreaming(false);
    }
  }, [id, endedLine]);

  useEffect(() => {
    if (autoStart) void start();
    return () => ctrl.current?.abort();
  }, [autoStart, start]);

  const clear = useCallback(() => setLines([]), []);

  return { lines, streaming, start, stop, clear };
}
