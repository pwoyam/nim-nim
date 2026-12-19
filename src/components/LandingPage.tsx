import { useState } from "react";
import { motion } from "framer-motion";

export const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "CN", name: "China" },
  { code: "IN", name: "India" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AR", name: "Argentina" },
  { code: "TR", name: "Türkiye" },
  { code: "RU", name: "Russia" },
  { code: "IR", name: "Iran" },
  { code: "IL", name: "Israel" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "AE", name: "UAE" },
  { code: "EG", name: "Egypt" },
  { code: "ZA", name: "South Africa" },
  { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" },
];


export function flagOf(code: string | null | undefined): string {
  if (code === "BOT") return "·";
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "🏳️";
  return String.fromCodePoint(
    ...code.toUpperCase().split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

function PresencePill({ count }: { count: number | null }) {
  if (count === null) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink/15 rounded-full text-[10px] font-bold text-ink/40 uppercase tracking-[0.15em] pt-20">
      {/* بنر بالای سایت */}
      <div dir="rtl" className="fixed top-3 left-1/2 -translate-x-1/2 z-[999] w-[calc(100%-2rem)] max-w-md flex items-center justify-center bg-tomato border-2 border-ink rounded-xl shadow-offset-sm px-4 py-2">
        <span className="font-display font-bold text-paper text-base md:text-lg text-center tracking-tight">
          همه دخترا فدای ملیسا
        </span>
      </div>
      <span className="w-2 h-2 rounded-full bg-ink/20" />
        connecting…
      </div>
    );
  }
  const label = count === 1 ? "you're first" : `${count} online`;
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink/15 rounded-full text-[10px] font-bold text-ink/60 uppercase tracking-[0.15em]">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-60" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
      </span>
      {label}
    </div>
  );
}

export default function LandingPage({
  onStart,
  onCreateRoom,
  onJoinRoom,
  onlineCount,
  invitedRoomId,
}: {
  onStart: (country: string) => void;
  onCreateRoom: (country: string) => void;
  onJoinRoom: (roomId: string, country: string) => void;
  onlineCount: number | null;
  invitedRoomId: string | null;
}) {
  const [country, setCountry] = useState("IR");

  // ── Invited guest flow ──
  if (invitedRoomId) {
    return (
      <div className="min-h-full flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="mb-10">
            <h1 className="font-display text-5xl font-bold text-ink tracking-tight">
              nim &amp; nim
            </h1>
            <p className="mt-3 text-tomato text-xs uppercase tracking-[0.25em] font-bold">
              You're invited
            </p>
            <p className="mt-2 text-ink/60 text-sm">
              A friend wants to draw with you
            </p>
          </div>

          <div className="mb-6 text-left">
            <label className="block text-xs uppercase tracking-widest text-ink/50 mb-2">
              Your country
            </label>
            <div className="relative">
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full appearance-none bg-paper border-2 border-ink rounded-xl px-4 py-3 font-bold text-lg shadow-offset cursor-pointer pr-12"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {flagOf(c.code)} {c.name}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl text-ink/60">
                ▾
              </span>
            </div>
          </div>

          <button
            onClick={() => onJoinRoom(invitedRoomId, country)}
            className="w-full px-6 py-4 bg-tomato text-paper rounded-2xl font-bold text-xl border-2 border-ink shadow-offset hover:-translate-y-1 transition-transform"
          >
            Join Game
          </button>

          <button
            onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete("room");
              window.location.href = url.toString();
            }}
            className="mt-4 text-xs text-ink/40 hover:text-ink/60 underline"
          >
            or start a random game
          </button>
        </motion.div>
      </div>
    );
  }

  // ── Normal landing ──
  return (
    <div className="min-h-full flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md text-center"
      >
        <div className="mb-5 flex justify-center">
          <PresencePill count={onlineCount} />
        </div>

        <div className="mb-10">
          <h1 className="font-display text-6xl font-bold text-ink tracking-tight">
            nim &amp; nim
          </h1>
          <p className="mt-3 text-ink/60 text-xs uppercase tracking-[0.25em]">
            Two strangers. One notebook. Draw together.
          </p>
        </div>

        {/* Country */}
        <div className="mb-5 text-left">
          <label className="block text-xs uppercase tracking-widest text-ink/50 mb-2">
            Your country
          </label>
          <div className="relative">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full appearance-none bg-paper border-2 border-ink rounded-xl px-4 py-3 font-bold text-lg shadow-offset cursor-pointer pr-12"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {flagOf(c.code)} {c.name}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl text-ink/60">
              ▾
            </span>
          </div>
        </div>

        {/* Duration */}
        

        <button
          onClick={() => onStart(country)}
          className="w-full px-6 py-4 bg-tomato text-paper rounded-2xl font-bold text-xl border-2 border-ink shadow-offset hover:-translate-y-1 transition-transform"
        >
          Start Drawing
        </button>

        <button
          onClick={() => onCreateRoom(country)}
          className="mt-3 w-full px-6 py-3 bg-paper text-ink rounded-2xl font-bold text-lg border-2 border-ink shadow-offset-sm hover:-translate-y-0.5 transition-transform flex items-center justify-center gap-2"
        >
          <span>Play with a friend</span>
          <span className="text-ink/40">→</span>
        </button>

        <p className="mt-6 text-xs text-ink/40">
          Anonymous · No signup · Random stranger
        </p>
      </motion.div>
    </div>
  );
}
