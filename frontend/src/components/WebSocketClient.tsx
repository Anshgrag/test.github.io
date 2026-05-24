import { useEffect } from 'react';
import { useStore } from '../stores/useStore';

export const WebSocketClient = () => {
  const updateHandState = useStore((state) => state.updateHandState);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: number;

    const connect = () => {
      ws = new WebSocket('ws://localhost:8000/ws');

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          updateHandState(data);

          // Optional audio feedback on gesture change, throttle it if needed.
          // For now we just rely on visual, audio might be too noisy if constantly triggered.
        } catch (e) {
          console.error(e);
        }
      };

      ws.onclose = () => {
        console.log('WS disconnected, reconnecting...');
        reconnectTimeout = window.setTimeout(connect, 1000);
      };

      ws.onerror = (e) => {
        console.error('WebSocket Error', e);
      }
    };

    connect();

    return () => {
      if (ws) ws.close();
      clearTimeout(reconnectTimeout);
    };
  }, [updateHandState]);

  return null;
};
