import express from "express";
import cors from "cors";
import http from "http";
import { WebSocketServer } from "ws";
import crypto from "crypto";

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));
const port = Number(process.env.PORT || 10000);

const users = new Map();
const sessions = new Map();
const messages = new Map();
const groups = new Map();
const sockets = new Map();

const id = () => crypto.randomUUID();
const hash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const now = () => new Date().toISOString();
const keyFor = (a, b) => [a, b].sort().join(":");
const safeUser = (u) => ({ id: u.id, username: u.username, name: u.name, avatar: u.avatar, createdAt: u.createdAt });

function seed() {
  if (users.size) return;
  const demo = [
    ["jiacheng", "佳成", "👤", "jiacheng123"],
    ["xiaoming", "小明", "🙂", "123456"],
    ["xiaohong", "小红", "🌸", "123456"]
  ];
  for (const [username, name, avatar, password] of demo) {
    const u = { id: id(), username, name, avatar, passwordHash: hash(password), createdAt: now() };
    users.set(username, u);
  }
}
seed();

app.get("/health", (_req, res) => res.json({
  ok: true,
  service: "changliao-chat-api",
  ws: "/ws",
  users: users.size,
  conversations: messages.size
}));

app.post("/api/auth/register", (req, res) => {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const name = String(req.body?.name || username).trim().slice(0, 40);
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: "账号需为3-24位字母、数字或下划线" });
  if (password.length < 6) return res.status(400).json({ error: "密码至少6位" });
  if (users.has(username)) return res.status(409).json({ error: "账号已存在" });
  const u = { id: id(), username, name: name || username, avatar: "🙂", passwordHash: hash(password), createdAt: now() };
  users.set(username, u);
  const token = id();
  sessions.set(token, u.id);
  res.json({ token, user: safeUser(u) });
});

app.post("/api/auth/login", (req, res) => {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const u = users.get(username);
  if (!u || u.passwordHash !== hash(password)) return res.status(401).json({ error: "账号或密码错误" });
  const token = id();
  sessions.set(token, u.id);
  res.json({ token, user: safeUser(u) });
});

app.post("/api/auth/guest", (_req, res) => {
  const username = "guest_" + crypto.randomBytes(5).toString("hex");
  const u = { id: id(), username, name: "畅聊用户", avatar: "🙂", passwordHash: "", createdAt: now() };
  users.set(username, u);
  const token = id();
  sessions.set(token, u.id);
  res.json({ token, user: safeUser(u) });
});

app.get("/api/me", (req, res) => {
  const uid = sessions.get(String(req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
  const u = [...users.values()].find(x => x.id === uid);
  if (!u) return res.status(401).json({ error: "未登录" });
  res.json({ user: safeUser(u) });
});

function auth(req, res, next) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const uid = sessions.get(token);
  const u = [...users.values()].find(x => x.id === uid);
  if (!u) return res.status(401).json({ error: "请先登录" });
  req.user = u; req.token = token; next();
}

app.post("/api/auth/logout", auth, (req, res) => {
  sessions.delete(req.token);
  res.json({ ok: true });
});

app.get("/api/users", auth, (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const list = [...users.values()]
    .filter(u => u.id !== req.user.id && (!q || u.username.includes(q) || u.name.toLowerCase().includes(q)))
    .slice(0, 50).map(safeUser);
  res.json({ users: list });
});

app.get("/api/conversations", auth, (req, res) => {
  const out = [];
  for (const [key, list] of messages) {
    if (!key.split(":").includes(req.user.id) || !list.length) continue;
    const last = list[list.length - 1];
    const otherId = key.split(":").find(x => x !== req.user.id);
    const other = [...users.values()].find(u => u.id === otherId);
    if (other) out.push({ id: key, type: "direct", user: safeUser(other), last });
  }
  out.sort((a, b) => new Date(b.last.createdAt) - new Date(a.last.createdAt));
  res.json({ conversations: out });
});

app.get("/api/messages/:userId", auth, (req, res) => {
  const other = [...users.values()].find(u => u.id === req.params.userId);
  if (!other) return res.status(404).json({ error: "用户不存在" });
  res.json({ messages: messages.get(keyFor(req.user.id, other.id)) || [] });
});

app.post("/api/messages", auth, (req, res) => {
  const to = String(req.body?.to || "");
  const text = String(req.body?.text || "").trim();
  const other = [...users.values()].find(u => u.id === to);
  if (!other) return res.status(404).json({ error: "用户不存在" });
  if (!text) return res.status(400).json({ error: "消息不能为空" });
  const msg = { id: id(), type: "text", from: req.user.id, to, text: text.slice(0, 4000), createdAt: now(), status: "sent" };
  const key = keyFor(req.user.id, to);
  const list = messages.get(key) || [];
  list.push(msg); messages.set(key, list.slice(-500));
  broadcast(to, { type: "message", message: msg });
  res.json({ message: msg });
});

app.post("/api/friends/add", auth, (req, res) => {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const target = users.get(username);
  if (!target) return res.status(404).json({ error: "找不到该用户" });
  if (target.id === req.user.id) return res.status(400).json({ error: "不能添加自己" });
  res.json({ ok: true, user: safeUser(target), message: "已找到用户，可以开始聊天" });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });
const send = (ws, msg) => { if (ws?.readyState === 1) ws.send(JSON.stringify(msg)); };
function broadcast(uid, msg) {
  const set = sockets.get(uid);
  if (!set) return;
  for (const ws of set) send(ws, msg);
}

wss.on("connection", (ws, req) => {
  const u = new URL(req.url, "http://localhost");
  const token = u.searchParams.get("token") || "";
  const uid = sessions.get(token);
  const user = [...users.values()].find(x => x.id === uid);
  if (!user) { send(ws, { type: "error", error: "未登录" }); return ws.close(); }
  if (!sockets.has(uid)) sockets.set(uid, new Set());
  sockets.get(uid).add(ws);
  send(ws, { type: "ready", user: safeUser(user) });
  ws.on("message", raw => {
    try {
      const m = JSON.parse(raw.toString());
      if (m.type === "ping") return send(ws, { type: "pong" });
    } catch {}
  });
  ws.on("close", () => {
    const set = sockets.get(uid); set?.delete(ws);
    if (set && !set.size) sockets.delete(uid);
  });
});

server.listen(port, "0.0.0.0", () => console.log("Changliao Chat API listening on " + port));