import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Share2, Eraser, Trash2, Check } from "lucide-react";
import DrawingCanvas from "./DrawingCanvas";
import type { DrawingCanvasHandle } from "./DrawingCanvas";
import { flagOf } from "./LandingPage";

const REACTIONS = ["😂", "💀", "🔥", "❤️"] as const;

const COLORS = [
  { hex: "#211C18", name: "Ink" },
  { hex: "#D94B3D", name: "Tomato" },
  { hex: "#E8833A", name: "Orange" },
  { hex: "#E8B84A", name: "Gold" },
  { hex: "#4A8F5B", name: "Green" },
  { hex: "#3B6BC7", name: "Blue" },
  { hex: "#7A5BA6", name: "Purple" },
  { hex: "#C75E80", name: "Pink" },
] as const;

const PEN_SIZES = [
  { value: 3, dot: 6, label: "Thin" },
  { value: 10, dot: 16, label: "Thick" },
] as const;

type FloatingEmoji = {
  id: number;
  emoji: string;
  startX: number;
  drift: number;
  size: number;
  rotate: number;
  travel: number;
};

type GameState =
  | "waiting"
  | "playing"
  | "revealing"
  | "finished"
  | "opponent_left"
  | "match_failed";

type Countries = { A?: string; B?: string };

function drawSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number
) {
  const chars = text.split("");
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + (chars.length - 1) * spacing;
  let curX = cx - total / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX + widths[i] / 2, y);
    curX += widths[i] + spacing;
  }
}

function DrawingToolbar({
  color,
  onColor,
  isEraser,
  onToggleEraser,
  size,
  onSize,
  onClear,
}: {
  color: string;
  onColor: (c: string) => void;
  isEraser: boolean;
  onToggleEraser: () => void;
  size: number;
  onSize: (s: number) => void;
  onClear: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mt-3 flex flex-wrap items-center justify-center gap-2 bg-paper border-2 border-ink rounded-2xl px-3 py-2 shadow-offset max-w-md md:max-w-xl"
    >
      <div className="flex items-center gap-1.5">
        {COLORS.map((c) => {
          const active = !isEraser && color === c.hex;
          return (
            <button
              key={c.hex}
              onClick={() => onColor(c.hex)}
              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                active
                  ? "border-ink scale-110 ring-2 ring-ink/20"
                  : "border-ink/30 hover:scale-105"
              }`}
              style={{ backgroundColor: c.hex }}
              aria-label={c.name}
              title={c.name}
            />
          );
        })}
      </div>

      <div className="w-px h-6 bg-ink/20 mx-1 hidden sm:block" />

      <button
        onClick={onToggleEraser}
        className={`p-2 rounded-lg border-2 transition-all ${
          isEraser
            ? "bg-ink text-paper border-ink"
            : "bg-paper text-ink border-ink/30 hover:border-ink"
        }`}
        aria-label="Eraser"
        title="Eraser"
      >
        <Eraser className="w-4 h-4" />
      </button>

      <div className="w-px h-6 bg-ink/20 mx-1 hidden sm:block" />

      <div className="flex items-center gap-1">
        {PEN_SIZES.map((s) => {
          const active = size === s.value;
          return (
            <button
              key={s.value}
              onClick={() => onSize(s.value)}
              className={`w-9 h-9 rounded-lg border-2 flex items-center justify-center transition-all ${
                active
                  ? "bg-ink border-ink"
                  : "bg-paper border-ink/30 hover:border-ink"
              }`}
              aria-label={`Pen size ${s.label}`}
              title={s.label}
            >
              <div
                className="rounded-full"
                style={{
                  width: s.dot,
                  height: s.dot,
                  backgroundColor: active ? "#E7D9BD" : "#211C18",
                }}
              />
            </button>
          );
        })}
      </div>

      <div className="w-px h-6 bg-ink/20 mx-1 hidden sm:block" />

      <button
        onClick={onClear}
        className="p-2 rounded-lg border-2 border-ink/30 hover:border-tomato hover:text-tomato transition-all"
        aria-label="Clear canvas"
        title="Clear"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

export default function GameScreen({
  roomId,
  myCountry,
  duration,
  isBotMatch,
  onNext,
  isFriendRoom,
  onCancel,}: {
  roomId: string;
  myCountry: string;
  duration: number;
  isBotMatch: boolean;
  isFriendRoom: boolean;
  onNext: () => void;
  onCancel: () => void;

}) {
  const [role, setRole] = useState<string>("");
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [timeLeft, setTimeLeft] = useState(duration);
  const [prompt, setPrompt] = useState("");
  const [countries, setCountries] = useState<Countries>({});
  const [myDrawing, setMyDrawing] = useState<string | null>(null);
  const [partnerDrawing, setPartnerDrawing] = useState<string | null>(null);
  const [opponentLeft, setOpponentLeft] = useState(false);
  const [floating, setFloating] = useState<FloatingEmoji[]>([]);

  const [color, setColor] = useState<string>(COLORS[0].hex);
  const [isEraser, setIsEraser] = useState(false);
  const [doneLocally, setDoneLocally] = useState(false);
  const [copied, setCopied] = useState(false);
  const [penSize, setPenSize] = useState<number>(PEN_SIZES[0].value);

  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  });

  const canvasRef = useRef<DrawingCanvasHandle>(null);
  const submittedRef = useRef(false);
  const socketRef = useRef<WebSocket | null>(null);
  const nextEmojiIdRef = useRef(0);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  const shareUrl = `${window.location.origin}?room=${roomId}`;

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: select input
      const inp = document.querySelector<HTMLInputElement>('input[data-share-url]');
      inp?.select();
    }
  };

  const spawnEmoji = useCallback((emoji: string) => {
    const id = nextEmojiIdRef.current++;
    setFloating((prev) => [
      ...prev,
      {
        id,
        emoji,
        startX: 25 + Math.random() * 50,
        drift: (Math.random() - 0.5) * 140,
        size: 56 + Math.random() * 24,
        rotate: (Math.random() - 0.5) * 25,
        travel: Math.max(window.innerHeight * 0.65, 320),
      },
    ]);
    window.setTimeout(() => {
      setFloating((prev) => prev.filter((e) => e.id !== id));
    }, 2400);
  }, []);

  useEffect(() => {
    const wsBase = import.meta.env.VITE_WS_URL || "ws://localhost:8787";
    const socket = new WebSocket(
      `${wsBase}/ws/room/${roomId}?country=${encodeURIComponent(myCountry)}&duration=${duration}${isBotMatch ? "&bot=1" : ""}`
    );
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "joined") setRole(data.role);

      if (data.type === "game_started") {
        setGameState("playing");
        setTimeLeft(data.timeLeft);
        setPrompt(data.prompt);
        if (data.countries) setCountries(data.countries);
      }

      if (data.type === "tick") setTimeLeft(data.timeLeft);

      if (data.type === "reveal_phase") {
        if (!submittedRef.current) {
          const img = canvasRef.current?.getImage() ?? "";
          setMyDrawing(img);
          submittedRef.current = true;
          try {
            socket.send(JSON.stringify({ type: "submit_drawing", image: img }));
          } catch (e) {
            console.error("submit_drawing failed", e);
          }
        }
        setGameState("revealing");
      }

      if (data.type === "show_partner") setPartnerDrawing(data.image);

      if (data.type === "partner_reaction") {
        spawnEmoji(data.emoji);
      }

      if (data.type === "opponent_left") {
        setOpponentLeft(true);
        setGameState((prev) => {
          if (prev === "revealing" || prev === "finished") return prev;
          return "opponent_left";
        });
      }

      if (data.type === "match_failed") {
        setGameState((prev) => (prev === "waiting" ? "match_failed" : prev));
      }
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [roomId, myCountry, duration, isBotMatch, spawnEmoji]);

  const handleDrawingEnd = useCallback((image: string) => setMyDrawing(image), []);

  const sendReaction = (emoji: string) => {
    spawnEmoji(emoji);
    const ws = socketRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.warn("[reaction] socket not open, sent locally only");
      return;
    }
    try {
      ws.send(JSON.stringify({ type: "reaction", emoji }));
    } catch (e) {
      console.error("[reaction] send failed", e);
    }
  };

  const composeNotebook = async (): Promise<string | null> => {
    const leftImg = leftIsMine ? myDrawing : partnerDrawing;
    const rightImg = leftIsMine ? partnerDrawing : myDrawing;
    if (!leftImg || !rightImg) return null;

    try {
      await document.fonts.ready;
    } catch {}

    const PAD = 56;
    const HALF_W = 400;
    const HALF_H = 500;
    const PROMPT_H = 180;
    const FLAGS_H = 110;
    const BRAND_H = 140;
    const INNER_W = HALF_W * 2;
    const W = PAD * 2 + INNER_W;
    const H = PAD + PROMPT_H + HALF_H + FLAGS_H + BRAND_H + PAD;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    // پس‌زمینه‌ی شیری — بین سفید و کرم
    ctx.fillStyle = "#F8F4E8";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";

    // Prompt label
    ctx.fillStyle = "rgba(33, 28, 24, 0.55)";
    ctx.font = "600 12px 'Space Grotesk', system-ui, sans-serif";
    drawSpaced(ctx, "THE PROMPT WAS", W / 2, PAD + 22, 4);

    // Prompt
    ctx.fillStyle = "#211C18";
    ctx.font = "bold 44px 'Fredoka', system-ui, sans-serif";
    ctx.fillText((prompt || "Drawing").toUpperCase(), W / 2, PAD + 82);

    ctx.fillStyle = "#D94B3D";
    ctx.beginPath();
    ctx.arc(W / 2, PAD + 118, 5, 0, Math.PI * 2);
    ctx.fill();

    // Notebook
    const nX = PAD;
    const nY = PAD + PROMPT_H;
    const nW = INNER_W;
    const nH = HALF_H;

    const load = (src: string): Promise<HTMLImageElement> =>
      new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = src;
      });

    const [lImg, rImg] = await Promise.all([load(leftImg), load(rightImg)]);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(nX, nY, nW, nH, 24);
    ctx.clip();

    ctx.drawImage(lImg, nX, nY, HALF_W, HALF_H);
    ctx.drawImage(rImg, nX + HALF_W, nY, HALF_W, HALF_H);

    // Spine
    ctx.strokeStyle = "rgba(33, 28, 24, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nX + HALF_W, nY);
    ctx.lineTo(nX + HALF_W, nY + nH);
    ctx.stroke();

    ctx.restore();

    // Border
    ctx.strokeStyle = "#211C18";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(nX, nY, nW, nH, 24);
    ctx.stroke();

    // Flags
    const fY = nY + nH + 48;
    ctx.font =
      "38px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', system-ui, sans-serif";
    ctx.fillText(flagOf(countries.A), nX + HALF_W / 2, fY);
    ctx.fillText(flagOf(countries.B), nX + HALF_W + HALF_W / 2, fY);

    ctx.font = "600 11px 'Space Grotesk', system-ui, sans-serif";
    ctx.fillStyle = "rgba(33, 28, 24, 0.55)";
    drawSpaced(ctx, "PLAYER A", nX + HALF_W / 2, fY + 30, 3);
    drawSpaced(ctx, "PLAYER B", nX + HALF_W + HALF_W / 2, fY + 30, 3);

    // Brand
    const bY = fY + FLAGS_H;

    ctx.strokeStyle = "rgba(33, 28, 24, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 100, bY);
    ctx.lineTo(W / 2 + 100, bY);
    ctx.stroke();

    ctx.fillStyle = "#211C18";
    ctx.font = "bold 40px 'Fredoka', system-ui, sans-serif";
    ctx.fillText("nim & nim", W / 2, bY + 54);

    ctx.fillStyle = "rgba(33, 28, 24, 0.5)";
    ctx.font = "500 10px 'Space Grotesk', system-ui, sans-serif";
    drawSpaced(
      ctx,
      "TWO STRANGERS · ONE NOTEBOOK · FIFTEEN SECONDS",
      W / 2,
      bY + 84,
      2
    );

    return canvas.toDataURL("image/png");
  };

  const handleDone = () => {
    setDoneLocally(true);
    submittedRef.current = true;

    // انکود همگام (سریع، ~۳۰ms) — کاربر نقاشی خودش را فوری می‌بیند
    const img = canvasRef.current?.getImage() ?? "";
    setMyDrawing(img);

    // برای bot: بلافاصله UI reveal شود، بقیه در پس‌زمینه می‌رسد
    if (isBotMatch) setGameState("revealing");

    try {
      socketRef.current?.send(JSON.stringify({ type: "done" }));
      socketRef.current?.send(JSON.stringify({ type: "submit_drawing", image: img }));
    } catch (e) {
      console.error("submit failed", e);
    }
  };

  const downloadPNG = async () => {
    const dataUrl = await composeNotebook();
    if (!dataUrl) {
      alert("Waiting for both drawings...");
      return;
    }
    const link = document.createElement("a");
    link.download = `half-and-half-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  const shareOnX = async () => {
    const text = `I drew "${prompt}" with a stranger in ${duration}s on nim & nim`;
    const url = window.location.origin;

    const dataUrl = await composeNotebook();
    if (dataUrl && typeof navigator.canShare === "function") {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], "half-and-half.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text, url });
          return;
        }
      } catch (e) {
        console.warn("Web Share failed, falling back to X intent", e);
      }
    }

    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(url)}`;
    window.open(intent, "_blank", "noopener,noreferrer");
  };

  if (!role) {
    return (
      <div className="min-h-full bg-paper flex items-center justify-center font-display text-xl text-ink/60">
        Connecting to room...
      </div>
    );
  }

  const isWaitingForFriend = isFriendRoom && gameState === "waiting" && !opponentLeft;

  if (isWaitingForFriend) {
    return (
      <div className="min-h-full bg-paper flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-ink/20 rounded-full text-[10px] font-bold text-ink/60 uppercase tracking-[0.15em] mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              Room ready
            </div>
            <h1 className="font-display text-3xl font-bold text-ink mb-2">
              Your room is ready
            </h1>
            <p className="text-ink/60 text-sm">Share this link with a friend</p>
          </div>

          <div className="bg-paper border-2 border-ink rounded-2xl p-3 shadow-offset">
            <div className="flex gap-2">
              <input
                data-share-url
                value={shareUrl}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 bg-aged border-2 border-ink/20 rounded-lg px-3 py-2 text-xs font-mono text-ink/80 focus:outline-none focus:border-ink/60"
              />
              <button
                onClick={copyShareUrl}
                className={`shrink-0 px-4 py-2 rounded-lg font-bold text-sm border-2 transition-all ${
                  copied
                    ? "bg-green-600 text-paper border-green-600"
                    : "bg-ink text-paper border-ink hover:bg-ink/90"
                }`}
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-ink/50 text-sm">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            Waiting for them to join…
          </div>

          <button
            onClick={onCancel}
            className="mt-8 w-full px-4 py-3 text-ink/50 hover:text-ink transition-colors text-sm font-bold"
          >
            Cancel
          </button>
        </motion.div>
      </div>
    );
  }

  const isRevealed = gameState === "revealing" || gameState === "finished";
  const showEndCard = gameState === "opponent_left" || gameState === "match_failed";
  const leftIsMine = role === "A";
  const leftImage = isRevealed ? (leftIsMine ? myDrawing : partnerDrawing) : null;
  const rightImage = isRevealed ? (leftIsMine ? partnerDrawing : myDrawing) : null;
  const showToolbar = gameState === "playing";
  const partnerCountry = role === "A" ? countries.B : countries.A;

  return (
    <div className="min-h-full bg-paper flex flex-col items-center justify-start md:justify-center p-4">
      {/* لایه ایموجی‌های تبخیری */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        <AnimatePresence>
          {floating.map((f) => (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, y: 0, scale: 0.4, rotate: 0 }}
              animate={{
                opacity: 1,
                y: -f.travel,
                x: f.drift,
                scale: 1.15,
                rotate: f.rotate,
              }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 2.1, ease: [0.2, 0.8, 0.4, 1] }}
              className="absolute pointer-events-none select-none"
              style={{
                left: `${f.startX}%`,
                bottom: "20%",
                marginLeft: `-${f.size / 2}px`,
                fontSize: `${f.size}px`,
                lineHeight: 1,
                filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.15))",
              }}
            >
              {f.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="w-full max-w-md md:max-w-xl flex justify-between items-center mb-3">
        <div className="bg-ink text-paper px-4 py-2 rounded-xl font-bold shadow-offset-sm">
          {isRevealed
            ? "Reveal!"
            : gameState === "opponent_left"
              ? "Ended"
              : gameState === "match_failed"
                ? "No Match"
                : `⏱ ${timeLeft}s`}
        </div>
        <div className="font-bold text-ink/70 flex items-center gap-2 text-sm">
          <span title={countries.A === "BOT" ? "Practice partner" : undefined} className={role === "A" ? "text-ink" : "text-ink/40"}>
            {flagOf(countries.A)} A
          </span>
          <span className="text-ink/30">vs</span>
          <span title={countries.B === "BOT" ? "Practice partner" : undefined} className={role === "B" ? "text-ink" : "text-ink/40"}>
            {flagOf(countries.B)} B
          </span>
        </div>
      </div>

      {!showEndCard && prompt && (
        <div className="text-center mb-2">
          <p className="text-xs text-ink/50 uppercase tracking-widest">
            {isRevealed ? "Prompt was" : "Draw this"}
          </p>
          <p
            className={`${
              isRevealed ? "text-xl" : "text-2xl"
            } font-bold font-display text-ink`}
          >
            {prompt}
          </p>
        </div>
      )}

      {showEndCard && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 my-10 text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-full border-4 border-ink bg-paper flex items-center justify-center text-4xl shadow-offset">
            {gameState === "opponent_left" ? "👋" : "🕐"}
          </div>
          <h2 className="font-display text-2xl font-bold text-ink">
            {gameState === "opponent_left"
              ? "Opponent disconnected"
              : "Couldn't find a partner"}
          </h2>
          <p className="text-ink/60">
            {gameState === "opponent_left"
              ? "Your partner left the room before the reveal."
              : "The other player didn't connect. Let's try again."}
          </p>
          <button
            onClick={onNext}
            className="px-6 py-3 bg-tomato text-paper rounded-xl font-bold shadow-offset hover:-translate-y-1 transition-transform"
          >
            Find New Stranger
          </button>
        </motion.div>
      )}

      {/* موبایل + در حال بازی: فقط canvas خودت، تمام‌صفحه */}
      {!showEndCard && !isRevealed && isMobile && (
        <div className="w-full max-w-md md:max-w-xl aspect-[4/5] md:aspect-[8/5] bg-paper border-4 border-ink shadow-offset-lg rounded-[2rem] overflow-hidden relative">
          <DrawingCanvas
            ref={canvasRef}
            disabled={gameState !== "playing" || doneLocally}
            color={color}
            isEraser={isEraser}
            size={penSize}
            onDrawEnd={handleDrawingEnd}
          />
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-paper/90 backdrop-blur px-3 py-1.5 rounded-full border-2 border-ink/20 flex items-center gap-1.5 text-xs font-bold text-ink/60 pointer-events-none">
            <span title={partnerCountry === "BOT" ? "Practice partner" : undefined}>{flagOf(partnerCountry)}</span>
            <span>{doneLocally ? "Waiting for partner…" : "Partner is drawing…"}</span>
          </div>
        </div>
      )}

      {/* دفترچه: دسکتاپ همیشه (در حال بازی)، و همه‌جا در reveal */}
      {!showEndCard && (isRevealed || !isMobile) && (
        <motion.div
          layout
          className="w-full max-w-md md:max-w-xl aspect-[8/5] bg-paper border-4 border-ink shadow-offset-lg rounded-[2rem] overflow-hidden flex flex-row relative"
        >
          {/* شِق دفترچه: هاله‌ی محو + خط نازک مرکزی */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[6px] bg-gradient-to-r from-transparent via-ink/10 to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-ink/25 z-10 pointer-events-none" />
          <div className="flex-1 relative flex items-center justify-center">
            {isRevealed ? (
              leftImage ? (
                <>
                  <motion.img
                    key="left-image"
                    initial={{ x: -40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    src={leftImage}
                    alt="Player A drawing"
                    className="w-full h-full object-cover bg-aged"
                  />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-paper/85 backdrop-blur px-2.5 py-0.5 rounded-full border border-ink/15">
                    <span className="text-base" title={countries.A === "BOT" ? "Practice partner" : undefined}>{flagOf(countries.A)}</span>
                    <span className="text-xs font-bold text-ink/60">A</span>
                  </div>
                </>
              ) : (
                <span className="font-display font-bold text-ink/40 text-sm">
                  {leftIsMine
                    ? "..."
                    : opponentLeft
                      ? "Partner left"
                      : "Waiting for partner..."}
                </span>
              )
            ) : leftIsMine ? (
              <DrawingCanvas
                ref={canvasRef}
                disabled={gameState !== "playing" || doneLocally}
                color={color}
                isEraser={isEraser}
                size={penSize}
                onDrawEnd={handleDrawingEnd}
              />
            ) : (
              <span className="font-display font-bold text-ink/30">
                Player A is drawing...
              </span>
            )}
          </div>

          <div className="flex-1 relative flex items-center justify-center">
            {isRevealed ? (
              rightImage ? (
                <>
                  <motion.img
                    key="right-image"
                    initial={{ x: 40, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    src={rightImage}
                    alt="Player B drawing"
                    className="w-full h-full object-cover bg-aged"
                  />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-paper/85 backdrop-blur px-2.5 py-0.5 rounded-full border border-ink/15">
                    <span className="text-base" title={countries.B === "BOT" ? "Practice partner" : undefined}>{flagOf(countries.B)}</span>
                    <span className="text-xs font-bold text-ink/60">B</span>
                  </div>
                </>
              ) : (
                <span className="font-display font-bold text-ink/40 text-sm">
                  {!leftIsMine
                    ? "..."
                    : opponentLeft
                      ? "Partner left"
                      : "Waiting for partner..."}
                </span>
              )
            ) : !leftIsMine ? (
              <DrawingCanvas
                ref={canvasRef}
                disabled={gameState !== "playing" || doneLocally}
                color={color}
                isEraser={isEraser}
                size={penSize}
                onDrawEnd={handleDrawingEnd}
              />
            ) : (
              <span className="font-display font-bold text-ink/30">
                Player B is drawing...
              </span>
            )}
          </div>
        </motion.div>
      )}

      {showToolbar && (
        <DrawingToolbar
          color={color}
          onColor={(c) => {
            setColor(c);
            setIsEraser(false);
          }}
          isEraser={isEraser}
          onToggleEraser={() => setIsEraser((v) => !v)}
          size={penSize}
          onSize={setPenSize}
          onClear={() => canvasRef.current?.clear()}
        />
      )}

      {showToolbar && !doneLocally && (
        <motion.button
          type="button"
          onClick={handleDone}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.95 }}
          className="mt-3 flex items-center gap-2 px-7 py-3 bg-ink text-paper rounded-xl font-bold text-lg border-2 border-ink shadow-offset hover:-translate-y-1 transition-transform"
        >
          <Check className="w-5 h-5" />
          Done
        </motion.button>
      )}

      {showToolbar && doneLocally && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 flex items-center gap-2 px-4 py-2.5 bg-aged border-2 border-ink/25 rounded-xl text-sm font-bold text-ink/70"
        >
          <span className="w-2 h-2 rounded-full bg-tomato animate-pulse" />
          Locked in — waiting for partner…
        </motion.div>
      )}

      {isRevealed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-3 mt-4"
        >
          {!opponentLeft && (
            <>
              <div className="flex gap-3">
                {REACTIONS.map((emoji) => (
                  <motion.button
                    key={emoji}
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    whileHover={{ scale: 1.1, y: -4 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    onClick={() => sendReaction(emoji)}
                    className="text-4xl p-3 rounded-2xl border-2 border-ink bg-paper shadow-offset"
                    aria-label={`React with ${emoji}`}
                  >
                    {emoji}
                  </motion.button>
                ))}
              </div>
            </>
          )}

          {opponentLeft && (
            <p className="text-tomato font-bold text-sm">
              Partner disconnected before reveal.
            </p>
          )}

          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={downloadPNG}
              className="flex items-center gap-2 px-5 py-3 bg-ink text-paper rounded-xl font-bold shadow-offset hover:-translate-y-1 transition-transform"
            >
              <Download className="w-5 h-5" /> Download PNG
            </button>
            <button
              onClick={shareOnX}
              className="flex items-center gap-2 px-5 py-3 bg-paper text-ink border-2 border-ink rounded-xl font-bold shadow-offset hover:-translate-y-1 transition-transform"
            >
              <Share2 className="w-5 h-5" /> Share on X
            </button>
            <button
              onClick={onNext}
              className="px-5 py-3 bg-tomato text-paper rounded-xl font-bold shadow-offset hover:-translate-y-1 transition-transform"
            >
              Next Stranger
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
