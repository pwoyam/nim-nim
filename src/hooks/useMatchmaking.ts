import { useState, useRef, useCallback } from "react";

type Status = "idle" | "waiting" | "matched" | "error";

export function useMatchmaking() {
  const [status, setStatus] = useState<Status>("idle");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(15);
  const wsRef = useRef<WebSocket | null>(null);

  const startMatchmaking = useCallback((countryCode: string, durationSec: number) => {
    setStatus("waiting");
    setCountry(countryCode);
    setDuration(durationSec);

    const wsBase = import.meta.env.VITE_WS_URL || "ws://localhost:8787";
    const ws = new WebSocket(
      `${wsBase}/ws/match?country=${encodeURIComponent(countryCode)}&duration=${durationSec}`
    );
    wsRef.current = ws;

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "waiting") setStatus("waiting");
      if (data.type === "matched") {
        setStatus("matched");
        setRoomId(data.roomId);
        ws.close();
      }
    };

    ws.onerror = () => {
      if (wsRef.current !== ws) return;
      console.error("WebSocket Error: Is the backend running?");
      setStatus("error");
    };

    ws.onclose = () => {
      if (wsRef.current !== ws) return;
      setStatus((prev) => (prev === "waiting" ? "idle" : prev));
    };
  }, []);

  const cancelMatchmaking = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try { ws.close(); } catch {}
    }
    setStatus("idle");
    setRoomId(null);
    setCountry(null);
  }, []);

  return { status, roomId, country, duration, startMatchmaking, cancelMatchmaking };
}
