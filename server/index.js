import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "node:fs";
import path from "node:path";

const app = express();

const PORT = Number(process.env.PORT || 5175);
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "";

const DATA_PATH = process.env.DATA_PATH
  ? path.resolve(process.env.DATA_PATH)
  : path.join(process.cwd(), "server", "rbac-data.json");

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (!FRONTEND_ORIGIN) return cb(null, true);
    return cb(null, origin === FRONTEND_ORIGIN);
  },
}));
app.use(express.json());

const DEFAULT_DATA = {
  users: [
    // password: admin1234
    { id: "u-1", username: "admin", name: "系統管理員", role: "admin", passwordHash: bcrypt.hashSync("admin1234", 10), permissionsOverride: null },
    // password: staff1234
    { id: "u-2", username: "staff", name: "倉管人員", role: "staff", passwordHash: bcrypt.hashSync("staff1234", 10), permissionsOverride: null },
  ],
  rolePermissions: {
    admin: [
      "inventory:read",
      "inventory:write",
      "movements:read",
      "orders:read",
      "orders:write",
      "admin:users",
    ],
    staff: [
      "inventory:read",
      "movements:read",
      "orders:read",
      "orders:write",
    ],
  },
};

function loadData() {
  try {
    const raw = fs.readFileSync(DATA_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed?.users || !parsed?.rolePermissions) return DEFAULT_DATA;
    return parsed;
  } catch {
    return DEFAULT_DATA;
  }
}

function saveData(data) {
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), "utf8");
}

let DATA = loadData();

function isStringArray(x) {
  return Array.isArray(x) && x.every(v => typeof v === "string");
}

function validateImportData(d) {
  if (!d || typeof d !== "object") return false;
  if (!d.rolePermissions || typeof d.rolePermissions !== "object") return false;
  if (!d.users || !Array.isArray(d.users)) return false;
  const roles = Object.keys(d.rolePermissions);
  if (roles.length === 0) return false;
  for (const r of roles) {
    if (!isStringArray(d.rolePermissions[r])) return false;
  }
  for (const u of d.users) {
    if (!u || typeof u !== "object") return false;
    if (!u.id || !u.username || !u.name || !u.role || !u.passwordHash) return false;
    if (!d.rolePermissions[u.role]) return false;
    if (u.permissionsOverride !== null && u.permissionsOverride !== undefined && !isStringArray(u.permissionsOverride)) return false;
  }
  return true;
}

function effectivePermissions(user) {
  if (Array.isArray(user.permissionsOverride)) return user.permissionsOverride;
  return DATA.rolePermissions?.[user.role] || [];
}

function listAllPermissions() {
  const set = new Set();
  for (const perms of Object.values(DATA.rolePermissions || {})) {
    for (const p of perms) set.add(p);
  }
  return Array.from(set).sort();
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      permissions: effectivePermissions(user),
    },
    JWT_SECRET,
    { expiresIn: "8h" },
  );
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : null;
  if (!token) return res.status(401).json({ error: "UNAUTHORIZED" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/auth/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: "BAD_REQUEST" });

  const user = DATA.users.find(u => u.username === username);
  if (!user) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

  const token = signToken(user);
  return res.json({
    token,
    user: { id: user.id, username: user.username, name: user.name, role: user.role, permissions: effectivePermissions(user) },
  });
});

app.get("/auth/me", authMiddleware, (req, res) => {
  return res.json({ user: req.user });
});

app.get("/admin/users", authMiddleware, (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });
  return res.json({
    users: DATA.users.map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      role: u.role,
      permissionsOverride: u.permissionsOverride,
      effectivePermissions: effectivePermissions(u),
    })),
    roles: Object.keys(DATA.rolePermissions),
    rolePermissions: DATA.rolePermissions,
    allPermissions: listAllPermissions(),
  });
});

app.get("/admin/rbac/export", authMiddleware, (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });
  // 包含 passwordHash（匯入才能還原），請妥善保存檔案
  return res.json(DATA);
});

app.post("/admin/rbac/import", authMiddleware, (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });
  const next = req.body;
  if (!validateImportData(next)) return res.status(400).json({ error: "INVALID_RBAC_DATA" });
  DATA = next;
  saveData(DATA);
  return res.json({ ok: true });
});

app.patch("/admin/users/:id", authMiddleware, (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });

  const id = req.params.id;
  const user = DATA.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: "NOT_FOUND" });

  const { role, permissionsOverride } = req.body || {};

  if (role != null) {
    if (!DATA.rolePermissions?.[role]) return res.status(400).json({ error: "INVALID_ROLE" });
    user.role = role;
  }

  if (permissionsOverride === null) {
    user.permissionsOverride = null;
  } else if (permissionsOverride != null) {
    if (!Array.isArray(permissionsOverride)) return res.status(400).json({ error: "INVALID_PERMISSIONS" });
    const allowed = new Set(listAllPermissions());
    for (const p of permissionsOverride) {
      if (!allowed.has(p)) return res.status(400).json({ error: "INVALID_PERMISSIONS" });
    }
    user.permissionsOverride = permissionsOverride;
  }

  saveData(DATA);
  return res.json({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      permissionsOverride: user.permissionsOverride,
      effectivePermissions: effectivePermissions(user),
    },
  });
});

app.post("/admin/users", authMiddleware, async (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });

  const { username, name, role, password } = req.body || {};
  if (!username || !name || !role || !password) return res.status(400).json({ error: "BAD_REQUEST" });
  if (!DATA.rolePermissions?.[role]) return res.status(400).json({ error: "INVALID_ROLE" });
  const uname = String(username).trim();
  if (!uname) return res.status(400).json({ error: "BAD_REQUEST" });
  if (DATA.users.some(u => u.username === uname)) return res.status(409).json({ error: "USERNAME_EXISTS" });

  const id = `u-${Date.now().toString().slice(-8)}`;
  const passwordHash = bcrypt.hashSync(String(password), 10);
  const user = { id, username: uname, name: String(name), role, passwordHash, permissionsOverride: null };
  DATA.users.push(user);
  saveData(DATA);
  return res.json({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      permissionsOverride: user.permissionsOverride,
      effectivePermissions: effectivePermissions(user),
    },
  });
});

app.post("/admin/users/:id/password", authMiddleware, async (req, res) => {
  const perms = req.user?.permissions || [];
  if (!perms.includes("admin:users")) return res.status(403).json({ error: "FORBIDDEN" });

  const id = req.params.id;
  const user = DATA.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: "NOT_FOUND" });

  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: "BAD_REQUEST" });
  user.passwordHash = bcrypt.hashSync(String(password), 10);
  saveData(DATA);
  return res.json({ ok: true });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${PORT}`);
});

