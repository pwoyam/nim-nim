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

export const DURATIONS = [
  { value: 10, label: "10s", sub: "Quick" },
  { value: 20, label: "20s", sub: "Standard" },
  { value: 30, label: "30s", sub: "Chill" },
] as const;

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
      <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink/15 rounded-full text-[10px] font-bold text-ink/40 uppercase tracking-[0.15em]">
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
  onlineCount,
}: {
  onStart: (country: string, duration: number) => void;
  onlineCount: number | null;
}) {
  const [country, setCountry] = useState("US");
  const [duration, setDuration] = useState<number>(15);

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
        <div className="mb-8 text-left">
          <label className="block text-xs uppercase tracking-widest text-ink/50 mb-2">
            Challenge length
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DURATIONS.map((d) => {
              const active = duration === d.value;
              return (
                <button
                  key={d.value}
                  onClick={() => setDuration(d.value)}
                  className={`flex flex-col items-center justify-center py-3 rounded-xl border-2 font-bold transition-all ${
                    active
                      ? "bg-ink text-paper border-ink shadow-offset -translate-y-0.5"
                      : "bg-paper text-ink border-ink/30 hover:border-ink"
                  }`}
                >
                  <span className="text-xl leading-none">{d.label}</span>
                  <span
                    className={`text-[10px] uppercase tracking-widest mt-1 ${
                      active ? "text-paper/70" : "text-ink/40"
                    }`}
                  >
                    {d.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => onStart(country, duration)}
          className="w-full px-6 py-4 bg-tomato text-paper rounded-2xl font-bold text-xl border-2 border-ink shadow-offset hover:-translate-y-1 transition-transform"
        >
          Start Drawing
        </button>

        <p className="mt-6 text-xs text-ink/40">
          Anonymous · No signup · Random stranger
        </p>
      </motion.div>
    </div>
  );
}
