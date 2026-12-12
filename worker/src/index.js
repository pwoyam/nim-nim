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
  const upper = input.toUpperCase();
  return /^[A-Z]{2}$/.test(upper) ? upper : "US";
}
function sanitizeDuration(input) {
  const n = parseInt(input, 10);
  return ALLOWED_DURATIONS.has(n) ? n : 15;
}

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
    // CORS preflight (اگر فرانت‌اند در origin دیگری باشد)
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
    return new Response("Not Found", { status: 404 });
  },
};

export class Matchmaker extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.queues = new Map(); // duration -> WebSocket[]
    // بازیابی صف از WebSocketهای hibernated
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.type === "matchmaker") {
        const d = att.duration;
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
    // بازیابی sessionها از WebSocketهای hibernated
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.type === "game_room") {
        this.sessions.set(ws, {
          id: att.id, role: att.role, country: att.country,
          duration: att.duration, drawing: att.drawing || null,
        });
      }
    }
    // بازیابی وضعیت از storage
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
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    const id = crypto.randomUUID();
    const role = this.sessions.size === 0 ? "A" : "B";
    const sess = { id, role, drawing: null, country, duration };
    this.sessions.set(server, sess);
    server.serializeAttachment({ type: "game_room", ...sess });
    server.send(JSON.stringify({ type: "joined", role }));

    if (this.sessions.size === 2 && this.gameState === "waiting") {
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
        for (const [, s] of this.sessions) {
          if (s.drawing) this.forwardToPartner(s);
        }
      }
    }, 1000);
  }

  async webSocketMessage(ws, message) {
    const data = JSON.parse(message);
    const session = this.sessions.get(ws);
    if (!session) return;

    if (data.type === "submit_drawing") {
      if (this.gameState !== "playing" && this.gameState !== "revealing") return;
      session.drawing = data.image;
      // ذخیره drawing در attachment
      ws.serializeAttachment({ type: "game_room", ...session });

      if (this.gameState === "revealing") {
        this.forwardToPartner(session);
        const all = [...this.sessions.values()].every(s => s.drawing !== null);
        if (all) { this.gameState = "finished"; this.ctx.storage.put("gameState", "finished"); }
      } else {
        const all = [...this.sessions.values()].every(s => s.drawing !== null);
        if (all) {
          if (this.timer) { clearInterval(this.timer); this.timer = null; }
          this.gameState = "revealing";
          this.ctx.storage.put("gameState", "revealing");
          this.broadcast({ type: "reveal_phase" });
          for (const [, s] of this.sessions) {
            if (s.drawing) this.forwardToPartner(s);
          }
          this.gameState = "finished";
          this.ctx.storage.put("gameState", "finished");
        }
      }
    }

    if (data.type === "reaction" && ALLOWED_REACTIONS.has(data.emoji)) {
      const partner = [...this.sessions.entries()].find(([, s]) => s.role !== session.role);
      if (partner) {
        try { partner[0].send(JSON.stringify({ type: "partner_reaction", emoji: data.emoji })); }
        catch (e) { console.error("reaction forward failed", e); }
      }
    }
  }

  forwardToPartner(session) {
    const partner = [...this.sessions.entries()].find(([, s]) => s.role !== session.role);
    if (!partner) return;
    try { partner[0].send(JSON.stringify({ type: "show_partner", image: session.drawing })); }
    catch (e) { console.error("forward to partner failed", e); }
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
    if (this.sessions.size > 0) this.broadcast({ type: "opponent_left" });
  }
}
