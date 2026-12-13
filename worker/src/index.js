import { DurableObject } from "cloudflare:workers";

const PROMPTS = [
  "A house with legs", "The sun having breakfast", "A cat wearing a crown",
  "A tree with eyes", "A boat in a cup", "A fish on a bicycle",
  "A moon with sunglasses", "A robot gardening", "A pizza with wings",
  "A ghost drinking tea", "A shoe with a hat", "A cloud eating ice cream",
  "A snail with a trumpet", "A mushroom family", "A bird wearing boots",
  "A star with a balloon", "A frog on a throne", "A book with teeth",
  "A whale in a jar", "A cactus playing guitar",
];
const ALLOWED_REACTIONS = new Set(["😂", "💀", "🔥", "❤️"]);
const ALLOWED_DURATIONS = new Set([10, 20, 30]);

function sanitizeCountry(input) {
  if (typeof input !== "string") return "US";
  const u = input.toUpperCase();
  return /^[A-Z]{2}$/.test(u) ? u : "US";
}
function sanitizeDuration(_input) {
  // همه‌ی بازی‌ها ۱۵ ثانیه‌اند — برای سازگاری عقب‌رو با URL قدیمی، پارامتر نادیده گرفته می‌شود
  return 15;
}

// ============ Bot SVG generator ============
function mulberry32(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function wobblyCircle(cx, cy, r, rng) {
  const seg = 20;
  let d = "";
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const rw = r + (rng() - 0.5) * r * 0.14;
    const x = cx + Math.cos(a) * rw;
    const y = cy + Math.sin(a) * rw;
    d += (i === 0 ? "M " : " L ") + x.toFixed(1) + "," + y.toFixed(1);
  }
  return d;
}
function wobblyLine(x1, y1, x2, y2, rng) {
  const steps = 6;
  let d = "M " + x1.toFixed(1) + "," + y1.toFixed(1);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t + (rng() - 0.5) * 7;
    const y = y1 + (y2 - y1) * t + (rng() - 0.5) * 7;
    d += " L " + x.toFixed(1) + "," + y.toFixed(1);
  }
  return d;
}
function generateBotSVG(prompt, seed) {
  const rng = mulberry32(Math.floor(seed * 100000) | 0);
  const paths = [];
  const p = (prompt || "").toLowerCase();
  const cx = 180 + rng() * 40;
  const cy = 240 + rng() * 40;
  const ink = "#211C18";
  const sw = 3 + rng() * 1.5;

  if (/sun|moon|star/.test(p)) {
    const r = 45 + rng() * 20;
    const c = /sun/.test(p) ? "#E8B84A" : ink;
    paths.push(`<path d="${wobblyCircle(cx, cy, r, rng)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (/sun/.test(p)) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        paths.push(`<path d="${wobblyLine(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), cx + Math.cos(a) * (r + 20), cy + Math.sin(a) * (r + 20), rng)}" fill="none" stroke="#E8B84A" stroke-width="2.5" stroke-linecap="round"/>`);
      }
    }
  } else if (/cat|dog|animal|bird|frog/.test(p)) {
    paths.push(`<path d="${wobblyCircle(cx, cy, 42, rng)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`);
    paths.push(`<path d="${wobblyLine(cx - 35, cy - 30, cx - 42, cy - 65, rng)}${wobblyLine(cx - 42, cy - 65, cx - 15, cy - 40, rng).slice(1)}" fill="none" stroke="${ink}" stroke-width="3"/>`);
    paths.push(`<path d="${wobblyLine(cx + 35, cy - 30, cx + 42, cy - 65, rng)}${wobblyLine(cx + 42, cy - 65, cx + 15, cy - 40, rng).slice(1)}" fill="none" stroke="${ink}" stroke-width="3"/>`);
  } else if (/house|building|robot/.test(p)) {
    paths.push(`<path d="${wobblyLine(cx - 55, cy + 40, cx + 55, cy + 40, rng)}${wobblyLine(cx + 55, cy + 40, cx + 55, cy - 30, rng).slice(1)}${wobblyLine(cx + 55, cy - 30, cx - 55, cy - 30, rng).slice(1)}${wobblyLine(cx - 55, cy - 30, cx - 55, cy + 40, rng).slice(1)}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
    paths.push(`<path d="${wobblyLine(cx - 65, cy - 30, cx, cy - 85, rng)}${wobblyLine(cx, cy - 85, cx + 65, cy - 30, rng).slice(1)}" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linecap="round"/>`);
  } else if (/fish|whale|boat/.test(p)) {
    paths.push(`<path d="${wobblyCircle(cx - 10, cy, 40, rng)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`);
    paths.push(`<path d="M ${cx + 28},${cy} L ${cx + 60},${cy - 20} L ${cx + 60},${cy + 20} Z" fill="none" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  } else if (/tree|flower|plant|mushroom/.test(p)) {
    paths.push(`<path d="${wobblyLine(cx, cy + 60, cx, cy - 10, rng)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`);
    paths.push(`<path d="${wobblyCircle(cx, cy - 30, 35 + rng() * 15, rng)}" fill="none" stroke="#4A8F5B" stroke-width="${sw}"/>`);
  } else if (/pizza|food|cake|cloud/.test(p)) {
    paths.push(`<path d="${wobblyCircle(cx, cy, 48, rng)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`);
    paths.push(`<path d="${wobblyLine(cx - 38, cy - 5, cx + 38, cy - 5, rng)}" fill="none" stroke="#D94B3D" stroke-width="${sw}"/>`);
  } else {
    paths.push(`<path d="${wobblyCircle(cx, cy, 48 + rng() * 18, rng)}" fill="none" stroke="${ink}" stroke-width="${sw}"/>`);
  }

  const extras = 2 + Math.floor(rng() * 3);
  const pal = ["#D94B3D", "#E8833A", "#E8B84A", "#4A8F5B", "#3B6BC7"];
  for (let i = 0; i < extras; i++) {
    const c = pal[Math.floor(rng() * pal.length)];
    const x = 40 + rng() * 320;
    const y = 40 + rng() * 420;
    paths.push(`<path d="${wobblyLine(x, y, x + (rng() - 0.5) * 80, y + (rng() - 0.5) * 80, rng)}" fill="none" stroke="${c}" stroke-width="${1.5 + rng() * 2}" stroke-linecap="round"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500"><rect width="400" height="500" fill="#E7D9BD"/>${paths.join("")}</svg>`;
}
function botDataUrl(prompt) {
  const svg = generateBotSVG(prompt, Math.random());
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

// ============ Worker ============
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ws/match") {
      const id = env.MATCHMAKER.idFromName("global");
      return env.MATCHMAKER.get(id).fetch(request);
    }
    if (url.pathname.startsWith("/ws/room/")) {
      const roomId = url.pathname.split("/").pop();
      const id = env.GAME_ROOM.idFromName(roomId);
      return env.GAME_ROOM.get(id).fetch(request);
    }
    if (url.pathname === "/ws/presence") {
      const id = env.PRESENCE.idFromName("global");
      return env.PRESENCE.get(id).fetch(request);
    }
    return new Response("Not Found", { status: 404 });
  },
};

export class Matchmaker extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.queues = new Map();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.type === "matchmaker") {
        const d = a.duration;
        if (!this.queues.has(d)) this.queues.set(d, []);
        this.queues.get(d).push(ws);
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const duration = sanitizeDuration(url.searchParams.get("duration"));
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ type: "matchmaker", duration });

    if (!this.queues.has(duration)) this.queues.set(duration, []);
    this.queues.get(duration).push(server);
    server.send(JSON.stringify({ type: "waiting" }));
    this.tryMatch(duration);
    return new Response(null, { status: 101, webSocket: client });
  }

  tryMatch(duration) {
    const q = this.queues.get(duration) || [];
    while (q.length >= 2) {
      let p1 = q.shift(); let p2 = q.shift();
      while (p1 && p1.readyState !== 1) p1 = q.shift();
      while (p2 && p2.readyState !== 1) p2 = q.shift();
      if (!p1 || !p2) { if (p1) q.unshift(p1); if (p2) q.unshift(p2); return; }
      const roomId = crypto.randomUUID();
      try {
        p1.send(JSON.stringify({ type: "matched", roomId }));
        p2.send(JSON.stringify({ type: "matched", roomId }));
      } catch (e) { console.error("match send failed", e); }
    }
  }

  async webSocketMessage(ws, message) {
    const data = JSON.parse(message);
    if (data.type === "request_bot") {
      for (const q of this.queues.values()) {
        const i = q.indexOf(ws);
        if (i >= 0) q.splice(i, 1);
      }
      const roomId = crypto.randomUUID();
      try { ws.send(JSON.stringify({ type: "matched", roomId, bot: true })); }
      catch (e) { console.error("bot match failed", e); }
    }
  }

  async webSocketClose(ws) {
    for (const q of this.queues.values()) {
      const i = q.indexOf(ws);
      if (i >= 0) q.splice(i, 1);
    }
  }
}

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sessions = new Map();
    this.timer = null;
    this.isBotRoom = false;
    this.botRevealed = false;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.type === "game_room") {
        this.sessions.set(ws, { id: a.id, role: a.role, country: a.country, duration: a.duration, drawing: a.drawing || null });
      }
    }
    this.ctx.blockConcurrencyWhile(async () => {
      this.gameState = (await this.ctx.storage.get("gameState")) || "waiting";
      this.prompt = (await this.ctx.storage.get("prompt")) || null;
    });
  }

  async fetch(request) {
    if (this.sessions.size >= 2) return new Response("Room full", { status: 403 });
    const url = new URL(request.url);
    const country = sanitizeCountry(url.searchParams.get("country"));
    const duration = sanitizeDuration(url.searchParams.get("duration"));
    const isBot = url.searchParams.get("bot") === "1";
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    const id = crypto.randomUUID();
    const role = this.sessions.size === 0 ? "A" : "B";
    const sess = { id, role, drawing: null, country, duration };
    this.sessions.set(server, sess);
    server.serializeAttachment({ type: "game_room", ...sess });
    server.send(JSON.stringify({ type: "joined", role }));

    if (isBot) {
      this.isBotRoom = true;
      await this.startBotGame(server, country, duration);
    } else if (this.sessions.size === 2 && this.gameState === "waiting") {
      await this.startGame();
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async startGame() {
    this.gameState = "playing";
    this.prompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    await this.ctx.storage.put("gameState", "playing");
    await this.ctx.storage.put("prompt", this.prompt);
    const countries = {};
    let duration = 15; let first = true;
    for (const s of this.sessions.values()) {
      countries[s.role] = s.country;
      if (first) { duration = s.duration || 15; first = false; }
    }
    let timeLeft = duration;
    this.broadcast({ type: "game_started", timeLeft, prompt: this.prompt, countries });
    this.timer = setInterval(() => {
      timeLeft -= 1;
      this.broadcast({ type: "tick", timeLeft });
      if (timeLeft <= 0) {
        clearInterval(this.timer); this.timer = null;
        this.gameState = "revealing";
        this.ctx.storage.put("gameState", "revealing");
        this.broadcast({ type: "reveal_phase" });
        for (const [, s] of this.sessions) if (s.drawing) this.forwardToPartner(s);
      }
    }, 1000);
  }

  async startBotGame(userWs, userCountry, duration) {
    this.gameState = "playing";
    this.prompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    await this.ctx.storage.put("gameState", "playing");
    await this.ctx.storage.put("prompt", this.prompt);
    const countries = { A: userCountry, B: "BOT" };
    let timeLeft = duration;
    userWs.send(JSON.stringify({ type: "game_started", timeLeft, prompt: this.prompt, countries }));
    this.timer = setInterval(() => {
      timeLeft -= 1;
      if (userWs.readyState === 1) userWs.send(JSON.stringify({ type: "tick", timeLeft }));
      if (timeLeft <= 0) {
        clearInterval(this.timer); this.timer = null;
        this.gameState = "revealing";
        if (userWs.readyState === 1) {
          userWs.send(JSON.stringify({ type: "reveal_phase" }));
          userWs.send(JSON.stringify({ type: "show_partner", image: botDataUrl(this.prompt) }));
        }
        this.botRevealed = true;
        setTimeout(() => {
          if (userWs.readyState !== 1) return;
          const r = ["😂", "💀", "🔥", "❤️"][Math.floor(Math.random() * 4)];
          userWs.send(JSON.stringify({ type: "partner_reaction", emoji: r }));
        }, 2500 + Math.random() * 2000);
      }
    }, 1000);
  }

  revealBot(userWs) {
    if (this.botRevealed) return;
    this.botRevealed = true;
    if (userWs.readyState !== 1) return;
    userWs.send(JSON.stringify({ type: "show_partner", image: botDataUrl(this.prompt) }));
    setTimeout(() => {
      if (userWs.readyState !== 1) return;
      const r = ["😂", "💀", "🔥", "❤️"][Math.floor(Math.random() * 4)];
      userWs.send(JSON.stringify({ type: "partner_reaction", emoji: r }));
    }, 2500 + Math.random() * 2000);
  }

  async webSocketMessage(ws, message) {
    const data = JSON.parse(message);
    const session = this.sessions.get(ws);
    if (!session) return;

    if (data.type === "done") {
      // fast path: انسانی بلافاصله bot را می‌بیند، صرف‌نظر از حجم PNG
      if (this.isBotRoom && this.gameState === "playing") {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        this.gameState = "revealing";
        if (ws.readyState === 1) {
          ws.send(JSON.stringify({ type: "reveal_phase" }));
          ws.send(JSON.stringify({ type: "show_partner", image: botDataUrl(this.prompt) }));
        }
        this.botRevealed = true;
        setTimeout(() => {
          if (ws.readyState !== 1) return;
          const r = ["😂", "💀", "🔥", "❤️"][Math.floor(Math.random() * 4)];
          ws.send(JSON.stringify({ type: "partner_reaction", emoji: r }));
        }, 2500 + Math.random() * 2000);
      }
      return;
    }

    if (data.type === "submit_drawing") {
      if (this.gameState !== "playing" && this.gameState !== "revealing") return;
      session.drawing = data.image;
      ws.serializeAttachment({ type: "game_room", ...session });

      if (this.isBotRoom) {
        // اگر از طریق done قبلاً reveal شده، هیچ کاری لازم نیست
        if (this.botRevealed) return;
        if (this.gameState === "playing") {
          if (this.timer) { clearInterval(this.timer); this.timer = null; }
          this.gameState = "revealing";
          ws.send(JSON.stringify({ type: "reveal_phase" }));
        }
        this.revealBot(ws);
        return;
      }

      if (this.gameState === "revealing") {
        this.forwardToPartner(session);
        const all = [...this.sessions.values()].every(s => s.drawing !== null);
        if (all) { this.gameState = "finished"; this.ctx.storage.put("gameState", "finished"); }
      } else {
        const all = [...this.sessions.values()].every(s => s.drawing !== null);
        if (all) {
          if (this.timer) { clearInterval(this.timer); this.timer = null; }
          this.gameState = "revealing";
          this.broadcast({ type: "reveal_phase" });
          for (const [, s] of this.sessions) if (s.drawing) this.forwardToPartner(s);
          this.gameState = "finished";
          this.ctx.storage.put("gameState", "finished");
        }
      }
    }

    if (data.type === "reaction" && ALLOWED_REACTIONS.has(data.emoji)) {
      if (this.isBotRoom) return; // bot reacts on its own timer
      const partner = [...this.sessions.entries()].find(([, s]) => s.role !== session.role);
      if (partner) {
        try { partner[0].send(JSON.stringify({ type: "partner_reaction", emoji: data.emoji })); }
        catch (e) {}
      }
    }
  }

  forwardToPartner(session) {
    const partner = [...this.sessions.entries()].find(([, s]) => s.role !== session.role);
    if (!partner) return;
    try { partner[0].send(JSON.stringify({ type: "show_partner", image: session.drawing })); }
    catch (e) {}
  }

  broadcast(message, exclude = null) {
    const str = JSON.stringify(message);
    for (const ws of this.sessions.keys()) {
      if (ws !== exclude && ws.readyState === 1) {
        try { ws.send(str); } catch (e) {}
      }
    }
  }

  async webSocketClose(ws) {
    this.sessions.delete(ws);
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.sessions.size > 0 && !this.isBotRoom) this.broadcast({ type: "opponent_left" });
  }
}

// ============ Presence (online count) ============
export class Presence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // با Hibernation API، تعداد WebSocketها خودش حفظ می‌شود
  }

  async fetch(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    const count = this.ctx.getWebSockets().filter((w) => w.readyState === 1).length;
    this.broadcast(count);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketClose(ws) {
    const count = this.ctx
      .getWebSockets()
      .filter((w) => w !== ws && w.readyState === 1).length;
    this.broadcast(count);
  }

  async webSocketError(ws) {
    const count = this.ctx
      .getWebSockets()
      .filter((w) => w !== ws && w.readyState === 1).length;
    this.broadcast(count);
  }

  broadcast(count) {
    const msg = JSON.stringify({ type: "count", count });
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState === 1) {
        try { ws.send(msg); } catch {}
      }
    }
  }
}
