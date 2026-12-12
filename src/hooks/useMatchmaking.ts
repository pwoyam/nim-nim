import { useState, useRef, useCallback } from "react";

type Status = "idle" | "waiting" | "matched" | "error";

export function useMatchmaking() {
  const [status, setStatus] = useState<Status>("idle");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(15);
  const [isBotMatch, setIsBotMatch] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  const startMatchmaking = useCallback((countryCode: string, durationSec: number) => {
    setStatus("waiting");
    setCountry(countryCode);
    setDuration(durationSec);
    setIsBotMatch(false);

    const wsBase = import.meta.env.VITE_WS_URL || "ws://localhost:8787";
    const ws = new WebSocket(
      `${wsBase}/ws/match?country=${encodeURIComponent(countryCode)}&duration=${durationSec}`
    );
    wsRef.current = ws;
    let matched = false;
    let botTimer: ReturnType<typeof setTimeout> | undefined;

    ws.onopen = () => {
      botTimer = setTimeout(() => {
        if (!matched && ws.readyState === WebSocket.OPEN) {
          try { ws.send(JSON.stringify({ type: "request_bot" })); } catch {}
        }
      }, 10000);
    };

    ws.onmessage = (event) => {
      if (wsRef.current !== ws) return;
      const data = JSON.parse(event.data);
      if (data.type === "waiting") setStatus("waiting");
      if (data.type === "matched") {
        matched = true;
        if (botTimer) clearTimeout(botTimer);
        setIsBotMatch(!!data.bot);
        setStatus("matched");
        setRoomId(data.roomId);
        ws.close();
      }
    };

    ws.onerror = () => {
      if (wsRef.current !== ws) return;
      setStatus("error");
    };

    ws.onclose = () => {
      if (botTimer) clearTimeout(botTimer);
      if (wsRef.current !== ws) return;
      setStatus((prev) => (prev === "waiting" ? "idle" : prev));
    };
  }, []);

  const cancelMatchmaking = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) { try { ws.close(); } catch {} }
    setStatus("idle");
    setRoomId(null);
    setCountry(null);
    setIsBotMatch(false);
  }, []);

  return { status, roomId, country, duration, isBotMatch, startMatchmaking, cancelMatchmaking };
}
