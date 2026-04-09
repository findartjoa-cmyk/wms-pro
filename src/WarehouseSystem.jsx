import { useState, useEffect } from "react";
import AdminUsers from "./AdminUsers.jsx";
import ScheduleTasks from "./ScheduleTasks.jsx";

// ─── Mock Data ───────────────────────────────────────────────────────────────
const INITIAL_PRODUCTS = [
  { id: "WH-001", name: "精密軸承 6205", sku: "BRG-6205", category: "機械零件", qty: 1240, min: 200, unit: "個", location: "A-01-03", cost: 45, livePriceMin: 100, livePriceMax: 200, status: "正常" },
  { id: "WH-002", name: "液壓油封 O-Ring", sku: "SEAL-OR-50", category: "密封件", qty: 87, min: 150, unit: "包", location: "B-03-12", cost: 120, livePriceMin: 220, livePriceMax: 300, status: "低庫存" },
  { id: "WH-003", name: "不鏽鋼螺栓 M12", sku: "BOLT-M12-SS", category: "緊固件", qty: 5800, min: 1000, unit: "個", location: "C-02-07", cost: 8, livePriceMin: 20, livePriceMax: 50, status: "正常" },
  { id: "WH-004", name: "工業潤滑脂 5kg", sku: "LUBE-GRS-5K", category: "耗材", qty: 23, min: 30, unit: "桶", location: "D-01-01", cost: 680, livePriceMin: 900, livePriceMax: 1200, status: "低庫存" },
  { id: "WH-005", name: "PLC 控制模組", sku: "PLC-MOD-A3", category: "電控", qty: 0, min: 5, unit: "台", location: "E-04-02", cost: 12500, livePriceMin: 15000, livePriceMax: 18000, status: "缺貨" },
  { id: "WH-006", name: "感應器線束 2m", sku: "SENS-CAB-2M", category: "電控", qty: 340, min: 50, unit: "條", location: "E-01-08", cost: 95, livePriceMin: 150, livePriceMax: 220, status: "正常" },
  { id: "WH-007", name: "過濾網 200mesh", sku: "FILT-200M", category: "耗材", qty: 56, min: 100, unit: "片", location: "B-02-04", cost: 35, livePriceMin: 80, livePriceMax: 120, status: "低庫存" },
  { id: "WH-008", name: "氣壓缸 50×200", sku: "CYL-50-200", category: "氣動件", qty: 18, min: 10, unit: "支", location: "F-03-06", cost: 2800, livePriceMin: 3200, livePriceMax: 3800, status: "正常" },
];

const DEFAULT_CATEGORIES = ["機械零件", "密封件", "緊固件", "耗材", "電控", "氣動件"];

const MOVEMENTS = [
  { id: 1, type: "入庫", product: "精密軸承 6205", qty: 500, time: "10:32", user: "陳大明", ref: "PO-2024-0891" },
  { id: 2, type: "出庫", product: "不鏽鋼螺栓 M12", qty: 200, time: "09:15", user: "林小芳", ref: "SO-2024-1234" },
  { id: 3, type: "調撥", product: "感應器線束 2m", qty: 50, time: "08:50", user: "系統", ref: "TF-2024-0045" },
  { id: 4, type: "盤點", product: "工業潤滑脂 5kg", qty: -2, time: "08:00", user: "王志強", ref: "INV-2024-012" },
];

const STORAGE_KEYS = {
  products: "wms_products_v1",
  movements: "wms_movements_v1",
  categories: "wms_categories_v1",
  orders: "wms_orders_v1",
};

function formatDateTime(ts) {
  try {
    const d = new Date(ts);
    return d.toLocaleString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function getOrderTypeLabel(t) {
  if (t === "live") return "直播";
  if (t === "group") return "團購";
  if (t === "ecom") return "電商";
  return t || "—";
}

function getMovementTypeLabel(t) {
  const map = {
    "入庫": "入庫",
    "出庫": "出庫",
    "調撥": "調撥",
    "盤點": "盤點",
    "新增品項": "新增品項",
    "修改品項": "修改品項",
    "建立訂單": "建立訂單",
    "訂單出庫": "訂單出庫",
    "訂單退庫": "訂單退庫",
    "取消訂單": "取消訂單",
  };
  return map[t] || t || "—";
}

function movementBadgeStyle(t) {
  const map = {
    "入庫": { fg: "#4ade80", bg: "#052e16", bd: "#166534" },
    "出庫": { fg: "#f87171", bg: "#450a0a", bd: "#991b1b" },
    "調撥": { fg: "#22d3ee", bg: "#0c4a6e", bd: "#0891b2" },
    "盤點": { fg: "#fb923c", bg: "#451a03", bd: "#9a3412" },
    "新增品項": { fg: "#22d3ee", bg: "#0c4a6e", bd: "#0891b2" },
    "修改品項": { fg: "#a78bfa", bg: "#2e1065", bd: "#6d28d9" },
    "建立訂單": { fg: "#fbbf24", bg: "#451a03", bd: "#9a3412" },
    "訂單出庫": { fg: "#f87171", bg: "#450a0a", bd: "#991b1b" },
    "訂單退庫": { fg: "#4ade80", bg: "#052e16", bd: "#166534" },
    "取消訂單": { fg: "#f87171", bg: "#450a0a", bd: "#991b1b" },
  };
  return map[t] || { fg: "#9ca3af", bg: "#111827", bd: "#1f2937" };
}

function getMovementSourceLabel(s) {
  if (s === "訂單") return "訂單";
  if (s === "倉庫") return "倉庫";
  return s || "—";
}

// ─── Icons (SVG inline) ───────────────────────────────────────────────────────
const Icon = ({ name, size = 16 }) => {
  const icons = {
    warehouse: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
    package: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>,
    alert: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>,
    trend: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>,
    search: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
    filter: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>,
    box: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="21 8 21 21 3 21 3 8" /><rect x="1" y="3" width="22" height="5" /><line x1="10" y1="12" x2="14" y2="12" /></svg>,
    chart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>,
    clock: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>,
    close: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>,
    menu: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>,
    location: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>,
  };
  return icons[name] || null;
};

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
      animation: "fadeIn 0.2s ease",
    }}>
      <div style={{
        background: "#111827", border: "1px solid #1f2937", borderRadius: 16,
        width: "min(520px, 95vw)", padding: 28, boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
        animation: "slideUp 0.25s cubic-bezier(0.16,1,0.3,1)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#f9fafb", fontFamily: "'DM Mono', monospace" }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6b7280", cursor: "pointer", padding: 4, display: "flex" }}>
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div style={{
      position: "fixed", bottom: 28, right: 28, zIndex: 2000,
      background: type === "success" ? "#065f46" : "#7f1d1d",
      border: `1px solid ${type === "success" ? "#10b981" : "#ef4444"}`,
      color: "#fff", padding: "12px 20px", borderRadius: 10, fontSize: 14,
      display: "flex", alignItems: "center", gap: 10,
      animation: "slideUp 0.3s cubic-bezier(0.16,1,0.3,1)",
      boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
    }}>
      <Icon name={type === "success" ? "check" : "alert"} size={15} />
      {message}
    </div>
  );
}

function FormField({ label, ...props }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 12, color: "#9ca3af", marginBottom: 6, fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }}>{label}</label>
      <input
        {...props}
        value={props.value ?? ""}
        style={{
          width: "100%", background: "#1f2937", border: "1px solid #374151", borderRadius: 8,
          color: "#f9fafb", padding: "9px 12px", fontSize: 14, outline: "none", boxSizing: "border-box",
          fontFamily: "'DM Mono', monospace", transition: "border-color 0.15s",
          ...(props.style || {}),
        }}
        onFocus={e => { e.target.style.borderColor = "#22d3ee"; }}
        onBlur={e => { e.target.style.borderColor = "#374151"; }}
      />
    </div>
  );
}

function SelectField({ label, options, value, onChange }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 12, color: "#9ca3af", marginBottom: 6, fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        width: "100%", background: "#1f2937", border: "1px solid #374151", borderRadius: 8,
        color: "#f9fafb", padding: "9px 12px", fontSize: 14, outline: "none",
        fontFamily: "'DM Mono', monospace", cursor: "pointer",
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function WarehouseSystem({ auth }) {
  const [products, setProducts] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.products);
      return raw ? JSON.parse(raw) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("全部");
  const [activeTab, setActiveTab] = useState("inventory");
  const [modal, setModal] = useState(null); // null | "add" | "edit" | "inout" | "category"
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({});
  const [categories, setCategories] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.categories);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_CATEGORIES;
    } catch {
      return DEFAULT_CATEGORIES;
    }
  });
  const [newCategory, setNewCategory] = useState("");
  const [movementType, setMovementType] = useState("入庫");
  const [movementQty, setMovementQty] = useState("");
  const [movements, setMovements] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.movements);
      return raw ? JSON.parse(raw) : MOVEMENTS;
    } catch {
      return MOVEMENTS;
    }
  });
  const [orders, setOrders] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.orders);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [orderModal, setOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({ customer: "", orderType: "live", lines: [{ query: "", sku: "", qty: "" }] });
  const [orderSkuOpenIdx, setOrderSkuOpenIdx] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const perms = auth?.user?.permissions || [];
  const can = (p) => perms.includes(p);

  const now = new Date();
  const timeStr = now.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" });
  const dateStr = now.toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric" });

  // Stats
  const total = products.length;
  const lowStock = products.filter(p => p.status === "低庫存").length;
  const outStock = products.filter(p => p.status === "缺貨").length;
  const totalValue = products.reduce((s, p) => s + p.qty * p.cost, 0);

  const filtered = products.filter(p =>
    (category === "全部" || p.category === category) &&
    (p.name.includes(search) || p.sku.includes(search)),
  );

  const showToast = (msg, type = "success") => setToast({ msg, type });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products)); } catch { /* ignore */ }
  }, [products]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.movements, JSON.stringify(movements)); } catch { /* ignore */ }
  }, [movements]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories)); } catch { /* ignore */ }
  }, [categories]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)); } catch { /* ignore */ }
  }, [orders]);

  const openAdd = () => {
    if (!can("inventory:write")) {
      showToast("你沒有權限新增品項", "error");
      return;
    }
    setForm({
      id: `WH-${String(products.length + 1).padStart(3, "0")}`,
      name: "",
      sku: "",
      category: categories[0] || "",
      qty: "",
      min: "",
      unit: "個",
      location: "",
      cost: "",
      livePriceMin: "",
      livePriceMax: "",
    });
    setModal("add");
  };

  const openEdit = (p) => {
    if (!can("inventory:write")) {
      showToast("你沒有權限編輯品項", "error");
      return;
    }
    setSelected(p);
    setForm({
      ...p,
      qty: String(p.qty ?? ""),
      min: String(p.min ?? ""),
      cost: String(p.cost ?? ""),
      livePriceMin: p.livePriceMin == null ? "" : String(p.livePriceMin),
      livePriceMax: p.livePriceMax == null ? "" : String(p.livePriceMax),
    });
    setModal("edit");
  };

  const openInOut = (p) => { setSelected(p); setMovementType("入庫"); setMovementQty(""); setModal("inout"); };

  const handleAdd = () => {
    if (!can("inventory:write")) {
      showToast("你沒有權限新增品項", "error");
      return;
    }
    const qty = Number(form.qty);
    const min = Number(form.min);
    let status = "正常";
    if (qty === 0) status = "缺貨";
    else if (qty < min) status = "低庫存";
    const nextProduct = {
      ...form,
      qty,
      min,
      cost: Number(form.cost),
      livePriceMin: form.livePriceMin === "" ? null : Number(form.livePriceMin),
      livePriceMax: form.livePriceMax === "" ? null : Number(form.livePriceMax),
      status,
    };
    setProducts(prev => [...prev, nextProduct]);
    setMovements(prev => [{
      id: Date.now(),
      type: "新增品項",
      source: "倉庫",
      product: nextProduct.name,
      qty: nextProduct.qty,
      sku: nextProduct.sku,
      unit: nextProduct.unit,
      ts: Date.now(),
      time: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
      user: "操作員",
      ref: `ADD-${Date.now().toString().slice(-6)}`,
    }, ...prev]);
    setModal(null);
    showToast(`已新增 ${form.name}`);
  };

  const handleEdit = () => {
    if (!can("inventory:write")) {
      showToast("你沒有權限編輯品項", "error");
      return;
    }
    const qty = Number(form.qty);
    const min = Number(form.min);
    let status = "正常";
    if (qty === 0) status = "缺貨";
    else if (qty < min) status = "低庫存";
    const before = products.find(p => p.id === form.id);
    setProducts(prev => prev.map(p => p.id === form.id ? {
      ...form,
      qty,
      min,
      cost: Number(form.cost),
      livePriceMin: form.livePriceMin === "" ? null : Number(form.livePriceMin),
      livePriceMax: form.livePriceMax === "" ? null : Number(form.livePriceMax),
      status,
    } : p));
    if (before) {
      setMovements(prev => [{
        id: Date.now(),
        type: "修改品項",
        source: "倉庫",
        product: form.name,
        qty: qty - (before.qty ?? 0),
        sku: form.sku,
        unit: form.unit,
        ts: Date.now(),
        time: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
        user: "操作員",
        ref: `EDIT-${Date.now().toString().slice(-6)}`,
      }, ...prev]);
    }
    setModal(null);
    showToast(`已更新 ${form.name}`);
  };

  const handleDelete = (id) => {
    if (!can("inventory:write")) {
      showToast("你沒有權限刪除品項", "error");
      return;
    }
    const p = products.find(p => p.id === id);
    setProducts(prev => prev.filter(p => p.id !== id));
    showToast(`已刪除 ${p?.name ?? id}`, "error");
  };

  const handleMovement = () => {
    if (!can("inventory:write")) {
      showToast("你沒有權限操作出入庫", "error");
      return;
    }
    const qty = Number(movementQty);
    if (!qty || qty <= 0) return;
    if (movementType === "出庫" && qty > (selected?.qty ?? 0)) {
      showToast(`出庫數量不可大於目前庫存（目前 ${selected?.qty ?? 0}）`, "error");
      return;
    }
    const ts = Date.now();
    setProducts(prev => prev.map(p => {
      if (p.id !== selected.id) return p;
      const newQty = movementType === "入庫" ? p.qty + qty : Math.max(0, p.qty - qty);
      let status = "正常";
      if (newQty === 0) status = "缺貨";
      else if (newQty < p.min) status = "低庫存";
      return { ...p, qty: newQty, status };
    }));
    setMovements(prev => [{
      id: ts,
      type: movementType,
      source: "倉庫",
      product: selected.name,
      qty: movementType === "出庫" ? -qty : qty,
      sku: selected.sku,
      unit: selected.unit,
      ts,
      time: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
      user: "操作員", ref: `MV-${Date.now().toString().slice(-6)}`,
    }, ...prev]);
    setModal(null);
    showToast(`${movementType} ${qty} ${selected.unit} — ${selected.name}`);
  };

  const openCreateOrder = () => {
    if (!can("orders:write")) {
      showToast("你沒有權限建立訂單", "error");
      return;
    }
    setOrderForm({ customer: "", orderType: "live", lines: [{ query: "", sku: "", qty: "" }] });
    setOrderModal(true);
  };

  const createOrder = () => {
    if (!can("orders:write")) {
      showToast("你沒有權限建立訂單", "error");
      return;
    }
    const customer = orderForm.customer.trim();
    const orderType = orderForm.orderType;
    const lines = orderForm.lines
      .map(l => ({ sku: String(l.sku || "").trim(), qty: Number(l.qty) }))
      .filter(l => l.sku && l.qty > 0);

    if (!customer) {
      showToast("請輸入客戶名稱", "error");
      return;
    }
    if (lines.length === 0) {
      showToast("請至少新增一筆商品與數量", "error");
      return;
    }

    const bySku = new Map(products.map(p => [p.sku, p]));
    for (const l of lines) {
      const p = bySku.get(l.sku);
      if (!p) {
        showToast(`找不到 SKU：${l.sku}`, "error");
        return;
      }
      if (l.qty > (p.qty ?? 0)) {
        showToast(`庫存不足：${p.name}（可用 ${(p.qty ?? 0)}）`, "error");
        return;
      }
    }

    const id = `SO-${Date.now().toString().slice(-8)}`;
    const ts = Date.now();
    const order = {
      id,
      customer,
      orderType,
      status: "待出貨",
      createdAt: ts,
      lines: lines.map(l => ({
        sku: l.sku,
        qty: l.qty,
        name: bySku.get(l.sku)?.name || l.sku,
        unit: bySku.get(l.sku)?.unit || "",
      })),
    };

    setMovements(prev => ([
      {
        id: ts,
        type: "建立訂單",
        source: "訂單",
        orderId: id,
        orderType,
        customer,
        product: `訂單 ${id}`,
        qty: 0,
        ts,
        user: "操作員",
        ref: id,
      },
      ...prev,
    ]));
    setOrders(prev => [order, ...prev]);
    setOrderModal(false);
    showToast(`已建立訂單 ${id}（待出貨）`);
  };

  const shipOrder = (orderId) => {
    if (!can("orders:write")) {
      showToast("你沒有權限出貨", "error");
      return;
    }
    const o = orders.find(x => x.id === orderId);
    if (!o || o.status !== "待出貨") return;

    const bySku = new Map(products.map(p => [p.sku, p]));
    for (const l of o.lines) {
      const p = bySku.get(l.sku);
      if (!p) {
        showToast(`找不到 SKU：${l.sku}`, "error");
        return;
      }
      if (l.qty > (p.qty ?? 0)) {
        showToast(`庫存不足：${p.name}（可用 ${(p.qty ?? 0)}）`, "error");
        return;
      }
    }

    const ts = Date.now();
    setProducts(prev => prev.map(p => {
      const hit = o.lines.find(l => l.sku === p.sku);
      if (!hit) return p;
      const newQty = Math.max(0, (p.qty ?? 0) - hit.qty);
      let status = "正常";
      if (newQty === 0) status = "缺貨";
      else if (newQty < (p.min ?? 0)) status = "低庫存";
      return { ...p, qty: newQty, status };
    }));
    const outMoves = o.lines.map((l) => ({
      id: ts + Math.floor(Math.random() * 1000),
      type: "訂單出庫",
      source: "訂單",
      orderId: o.id,
      orderType: o.orderType,
      customer: o.customer,
      sku: l.sku,
      product: l.name,
      qty: -l.qty,
      unit: l.unit,
      ts,
      user: "操作員",
      ref: o.id,
    }));
    setMovements(prev => ([...outMoves, ...prev]));
    setOrders(prev => prev.map(x => x.id === orderId ? { ...x, status: "已出貨", shippedAt: ts } : x));
    showToast(`已出貨訂單 ${o.id}`);
  };

  const cancelOrder = (orderId) => {
    if (!can("orders:write")) {
      showToast("你沒有權限取消訂單", "error");
      return;
    }
    const o = orders.find(x => x.id === orderId);
    if (!o || (o.status !== "待出貨" && o.status !== "已出貨")) return;
    const ts = Date.now();

    // 如果已出貨，取消時要退庫
    if (o.status === "已出貨") {
      setProducts(prev => prev.map(p => {
        const hit = o.lines.find(l => l.sku === p.sku);
        if (!hit) return p;
        const newQty = (p.qty ?? 0) + hit.qty;
        let status = "正常";
        if (newQty === 0) status = "缺貨";
        else if (newQty < (p.min ?? 0)) status = "低庫存";
        return { ...p, qty: newQty, status };
      }));

      const backMoves = o.lines.map((l) => ({
        id: ts + Math.floor(Math.random() * 1000),
        type: "訂單退庫",
        source: "訂單",
        orderId: o.id,
        orderType: o.orderType,
        customer: o.customer,
        sku: l.sku,
        product: l.name,
        qty: l.qty,
        unit: l.unit,
        ts,
        user: "操作員",
        ref: o.id,
      }));
      setMovements(prev => ([...backMoves, ...prev]));
    }

    setOrders(prev => prev.map(x => x.id === orderId ? { ...x, status: "已取消", cancelledAt: ts } : x));
    setMovements(prev => ([
      {
        id: ts,
        type: "取消訂單",
        source: "訂單",
        orderId: o.id,
        orderType: o.orderType,
        customer: o.customer,
        product: `訂單 ${o.id}`,
        qty: 0,
        ts,
        user: "操作員",
        ref: o.id,
      },
      ...prev,
    ]));
    showToast(`已取消訂單 ${o.id}`, "error");
  };

  const statusStyle = (s) => ({
    "正常": { bg: "#052e16", color: "#4ade80", border: "#166534" },
    "低庫存": { bg: "#451a03", color: "#fb923c", border: "#9a3412" },
    "缺貨": { bg: "#450a0a", color: "#f87171", border: "#991b1b" },
  }[s] || {});

  const TABS = [
    { id: "inventory", label: "庫存清單", icon: "package" },
    { id: "movements", label: "庫存記錄修改", icon: "clock" },
    { id: "analytics", label: "庫存分析", icon: "chart" },
  ];

  const SIDEBAR_ITEMS = [
    { id: "inventory", label: "倉儲管理", icon: "warehouse" },
    { id: "orders", label: "訂單處理", icon: "box" },
    { id: "admin", label: "權限管理", icon: "filter" },
    { id: "schedule", label: "排程任務", icon: "clock" },
    { id: "reports", label: "報表分析", icon: "trend" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #030712; }
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes pulse { 0%,100% { opacity: 1 } 50% { opacity: 0.4 } }
        ::-webkit-scrollbar { width: 10px; height: 10px; }
        ::-webkit-scrollbar-track { background: #111827; }
        ::-webkit-scrollbar-thumb { background: #374151; border-radius: 10px; border: 2px solid #111827; }
        ::-webkit-scrollbar-thumb:hover { background: #4b5563; }
        ::-webkit-scrollbar-corner { background: #111827; }
        * { scrollbar-width: auto; scrollbar-color: #374151 #111827; }
        .row-hover:hover { background: rgba(34,211,238,0.04) !important; }
        .btn-primary { background: linear-gradient(135deg, #0891b2, #06b6d4); border: none; color: #fff; padding: 9px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.15s; font-family: 'DM Mono', monospace; }
        .btn-primary:hover { filter: brightness(1.15); transform: translateY(-1px); }
        .btn-ghost { background: none; border: 1px solid #374151; color: #9ca3af; padding: 7px 14px; border-radius: 8px; font-size: 12px; cursor: pointer; transition: all 0.15s; font-family: 'DM Mono', monospace; }
        .btn-ghost:hover { border-color: #6b7280; color: #d1d5db; }
        .btn-danger { background: none; border: 1px solid #7f1d1d; color: #f87171; padding: 7px 14px; border-radius: 8px; font-size: 12px; cursor: pointer; transition: all 0.15s; font-family: 'DM Mono', monospace; }
        .btn-danger:hover { background: #450a0a; }
        .sidebar-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 8px; cursor: pointer; color: #6b7280; font-size: 13px; transition: all 0.15s; font-family: 'DM Mono', monospace; border: none; background: none; width: 100%; text-align: left; }
        .sidebar-item.active { background: rgba(6,182,212,0.12); color: #22d3ee; }
        .sidebar-item:hover:not(.active) { background: rgba(255,255,255,0.04); color: #9ca3af; }
        .tab { background: none; border: none; padding: 8px 16px; font-size: 13px; cursor: pointer; border-bottom: 2px solid transparent; color: #6b7280; transition: all 0.2s; font-family: 'DM Mono', monospace; display: flex; align-items: center; gap: 6px; }
        .tab.active { color: #22d3ee; border-bottom-color: #22d3ee; }
        .tab:hover:not(.active) { color: #9ca3af; }
        .stat-card { background: #0d1117; border: 1px solid #1f2937; border-radius: 12px; padding: 20px; transition: border-color 0.2s; }
        .stat-card:hover { border-color: #374151; }
        input::placeholder { color: #4b5563; }
      `}</style>

      <div style={{ display: "flex", height: "100vh", background: "#030712", fontFamily: "'DM Mono', monospace", overflow: "hidden" }}>

        {/* ─── Sidebar ─── */}
        <div style={{
          width: sidebarOpen ? 220 : 64, background: "#070d14", borderRight: "1px solid #111827",
          display: "flex", flexDirection: "column", transition: "width 0.25s cubic-bezier(0.4,0,0.2,1)", overflow: "hidden", flexShrink: 0,
        }}>
          {/* Logo */}
          <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid #111827" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 32, height: 32, background: "linear-gradient(135deg,#0891b2,#06b6d4)",
                borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Icon name="warehouse" size={16} />
              </div>
              {sidebarOpen && (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#f9fafb", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em" }}>WMS Pro</div>
                  <div style={{ fontSize: 10, color: "#4b5563" }}>倉儲管理系統</div>
                </div>
              )}
            </div>
          </div>

          {/* Nav */}
          <nav style={{ padding: "12px 10px", flex: 1 }}>
            {SIDEBAR_ITEMS
              .filter(item => item.id !== "admin" || can("admin:users"))
              .map(item => (
              <button key={item.id} className={`sidebar-item ${activeTab === item.id || (item.id === "inventory" && ["inventory", "movements", "analytics"].includes(activeTab)) ? "active" : ""}`}
                onClick={() => {
                  if (item.id === "inventory") return setActiveTab("inventory");
                  if (item.id === "orders") return setActiveTab("orders");
                  if (item.id === "admin") return setActiveTab("admin");
                  if (item.id === "schedule") return setActiveTab("schedule");
                  return showToast(`${item.label} 模組開發中`, "error");
                }}
              >
                <Icon name={item.icon} size={16} />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            ))}
          </nav>

          {/* Collapse btn */}
          <div style={{ padding: "12px 10px", borderTop: "1px solid #111827" }}>
            <button className="sidebar-item" onClick={() => setSidebarOpen(v => !v)}>
              <Icon name="menu" size={16} />
              {sidebarOpen && <span>收合選單</span>}
            </button>
          </div>
        </div>

        {/* ─── Main ─── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Top Bar */}
          <div style={{
            background: "#070d14", borderBottom: "1px solid #111827",
            padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: "#f9fafb", fontFamily: "'Syne', sans-serif" }}>倉儲管理</h1>
              <div style={{ width: 1, height: 16, background: "#1f2937" }} />
              <span style={{ fontSize: 12, color: "#4b5563" }}>{dateStr}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22d3ee", animation: "pulse 2s infinite" }} />
                <span style={{ fontSize: 11, color: "#4b5563" }}>系統正常</span>
              </div>
              <div style={{ fontSize: 13, color: "#6b7280", fontFamily: "'DM Mono', monospace" }}>{timeStr}</div>
              {auth?.logout && (
                <button
                  className="btn-ghost"
                  onClick={auth.logout}
                  style={{ padding: "7px 12px", fontSize: 12 }}
                >
                  登出
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: "auto", padding: 24 }}>

            {/* Stats Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              {[
                { label: "總品項", value: total, sub: "種商品", icon: "package", accent: "#22d3ee" },
                { label: "低庫存警示", value: lowStock, sub: "需補貨", icon: "alert", accent: "#fb923c" },
                { label: "缺貨品項", value: outStock, sub: "緊急採購", icon: "alert", accent: "#f87171" },
                { label: "庫存總值", value: `$${(totalValue / 10000).toFixed(1)}萬`, sub: "新台幣", icon: "trend", accent: "#4ade80" },
              ].map((s, i) => (
                <div key={i} className="stat-card" style={{ animation: `slideUp ${0.1 + i * 0.05}s ease both` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 8, letterSpacing: "0.08em" }}>{s.label.toUpperCase()}</div>
                      <div style={{ fontSize: 28, fontWeight: 700, color: s.accent, fontFamily: "'Syne', sans-serif", lineHeight: 1 }}>{s.value}</div>
                      <div style={{ fontSize: 11, color: "#6b7280", marginTop: 6 }}>{s.sub}</div>
                    </div>
                    <div style={{ color: s.accent, opacity: 0.6 }}><Icon name={s.icon} size={20} /></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            {activeTab !== "orders" && activeTab !== "admin" && (
              <div style={{ borderBottom: "1px solid #1f2937", marginBottom: 20, display: "flex" }}>
                {TABS.filter(t => t.id !== "movements" || can("movements:read")).map(t => (
                  <button key={t.id} className={`tab ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
                    <Icon name={t.icon} size={13} /> {t.label}
                  </button>
                ))}
              </div>
            )}

            {/* ─── Inventory Tab ─── */}
            {activeTab === "inventory" && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                {/* Toolbar */}
                <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                  <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                    <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#4b5563" }}>
                      <Icon name="search" size={14} />
                    </span>
                    <input value={search} onChange={e => setSearch(e.target.value)}
                      placeholder="搜尋品名、SKU..." style={{
                        width: "100%", background: "#0d1117", border: "1px solid #1f2937", borderRadius: 8,
                        color: "#f9fafb", padding: "9px 12px 9px 36px", fontSize: 13, outline: "none",
                      }} />
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {["全部", ...categories].map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{
                        background: category === c ? "rgba(6,182,212,0.15)" : "transparent",
                        border: `1px solid ${category === c ? "#0891b2" : "#1f2937"}`,
                        color: category === c ? "#22d3ee" : "#6b7280",
                        padding: "7px 12px", borderRadius: 6, fontSize: 12, cursor: "pointer",
                        fontFamily: "'DM Mono', monospace", transition: "all 0.15s",
                      }}>{c}</button>
                    ))}
                  </div>
                  {can("inventory:write") && (
                    <button className="btn-ghost" onClick={() => { setNewCategory(""); setModal("category"); }}>
                      類別管理
                    </button>
                  )}
                  <button className="btn-primary" onClick={openAdd}>
                    <Icon name="plus" size={14} /> 新增品項
                  </button>
                </div>

                {/* Table */}
                <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, overflowX: "auto" }}>
                  <table style={{ width: "100%", minWidth: 1080, borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#111827" }}>
                        {["品名", "類別", "庫位", "庫存 / 安全量", "成本", "直播價格區間", "庫存值", "狀態", "操作"].map(h => (
                          <th key={h} style={{ padding: "11px 14px", textAlign: "left", fontSize: 10, color: "#4b5563", fontWeight: 600, letterSpacing: "0.1em", whiteSpace: "nowrap" }}>
                            {h.toUpperCase()}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((p) => {
                        const ss = statusStyle(p.status);
                        const pct = Math.min(100, (p.qty / Math.max(p.min * 2, 1)) * 100);
                        return (
                          <tr key={p.id} className="row-hover" style={{ borderTop: "1px solid #111827", transition: "background 0.15s" }}>
                            <td style={{ padding: "12px 14px" }}>
                              <div style={{ fontSize: 13, color: "#f9fafb", fontWeight: 500 }}>{p.name}</div>
                              <div style={{ fontSize: 10, color: "#4b5563", marginTop: 2 }}>{p.sku}</div>
                            </td>
                            <td style={{ padding: "12px 14px" }}>
                              <span style={{ fontSize: 11, color: "#9ca3af", background: "#1f2937", padding: "3px 8px", borderRadius: 4 }}>{p.category}</span>
                            </td>
                            <td style={{ padding: "12px 14px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#6b7280" }}>
                                <Icon name="location" size={11} /> {p.location}
                              </div>
                            </td>
                            <td style={{ padding: "12px 14px", minWidth: 120 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontSize: 14, fontWeight: 700, color: p.qty === 0 ? "#f87171" : "#f9fafb" }}>{p.qty.toLocaleString()}</span>
                                <span style={{ fontSize: 11, color: "#4b5563" }}>/ {p.min} {p.unit}</span>
                              </div>
                              <div style={{ marginTop: 5, height: 3, background: "#1f2937", borderRadius: 2, overflow: "hidden" }}>
                                <div style={{
                                  height: "100%", width: `${pct}%`, borderRadius: 2, transition: "width 0.5s ease",
                                  background: pct > 60 ? "#22d3ee" : pct > 30 ? "#fb923c" : "#f87171",
                                }} />
                              </div>
                            </td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>${p.cost.toLocaleString()}</td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>
                              {p.livePriceMin != null && p.livePriceMax != null ? `$${p.livePriceMin} ~ $${p.livePriceMax}` : "—"}
                            </td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>${(p.qty * p.cost).toLocaleString()}</td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap", minWidth: 90 }}>
                              <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 20, background: ss.bg, color: ss.color, border: `1px solid ${ss.border}` }}>
                                {p.status}
                              </span>
                            </td>
                            <td style={{ padding: "12px 14px" }}>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button className="btn-ghost" onClick={() => openInOut(p)} style={{ fontSize: 11, padding: "5px 10px" }} disabled={!can("inventory:write")}>出入庫</button>
                                <button className="btn-ghost" onClick={() => openEdit(p)} style={{ padding: "5px 8px", color: "#6b7280" }} disabled={!can("inventory:write")}><Icon name="edit" size={12} /></button>
                                <button className="btn-danger" onClick={() => handleDelete(p.id)} style={{ padding: "5px 8px" }} disabled={!can("inventory:write")}><Icon name="trash" size={12} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr><td colSpan={9} style={{ padding: 48, textAlign: "center", color: "#374151", fontSize: 14 }}>查無符合條件的品項</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div style={{ marginTop: 12, fontSize: 11, color: "#4b5563" }}>顯示 {filtered.length} / {products.length} 筆</div>
              </div>
            )}

            {/* ─── Movements Tab ─── */}
            {activeTab === "movements" && can("movements:read") && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, overflowX: "auto" }}>
                  <div style={{ padding: "14px 18px", borderBottom: "1px solid #111827", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 13, color: "#9ca3af" }}>庫存記錄修改</span>
                    <span style={{ fontSize: 11, color: "#4b5563" }}>{movements.length} 筆</span>
                  </div>

                  <table style={{ width: "100%", minWidth: 1120, borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#111827" }}>
                        {["日期時間", "來源", "類型", "客戶", "訂單類別", "訂單編號", "SKU", "品名", "數量", "參考/操作員"].map(h => (
                          <th key={h} style={{ padding: "11px 14px", textAlign: "left", fontSize: 10, color: "#4b5563", fontWeight: 600, letterSpacing: "0.1em", whiteSpace: "nowrap" }}>
                            {h.toUpperCase()}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((m, i) => {
                        const ts = m.ts ?? m.createdAt ?? null;
                        const badge = movementBadgeStyle(m.type);
                        const qty = Number(m.qty ?? 0);
                        return (
                          <tr key={`${m.id}-${i}`} className="row-hover" style={{ borderTop: i > 0 ? "1px solid #111827" : "none" }}>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>{ts ? formatDateTime(ts) : (m.time || "—")}</td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>{getMovementSourceLabel(m.source)}</td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                              <span style={{ fontSize: 11, padding: "4px 10px", borderRadius: 999, background: badge.bg, color: badge.fg, border: `1px solid ${badge.bd}` }}>
                                {getMovementTypeLabel(m.type)}
                              </span>
                            </td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>{m.customer || "—"}</td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>{m.orderType ? getOrderTypeLabel(m.orderType) : "—"}</td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>{m.orderId || "—"}</td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#9ca3af", whiteSpace: "nowrap" }}>{m.sku || "—"}</td>
                            <td style={{ padding: "12px 14px" }}>
                              <div style={{ fontSize: 13, color: "#f9fafb" }}>{m.product || "—"}</div>
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                              <span style={{ fontSize: 13, fontWeight: 800, color: qty > 0 ? "#4ade80" : qty < 0 ? "#f87171" : "#9ca3af" }}>
                                {qty > 0 ? "+" : ""}{qty}{m.unit ? ` ${m.unit}` : ""}
                              </span>
                            </td>
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#4b5563", whiteSpace: "nowrap" }}>
                              {m.ref || "—"} · {m.user || "—"}
                            </td>
                          </tr>
                        );
                      })}
                      {movements.length === 0 && (
                        <tr><td colSpan={10} style={{ padding: 48, textAlign: "center", color: "#374151", fontSize: 14 }}>目前沒有紀錄</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ─── Orders ─── */}
            {activeTab === "orders" && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 14, color: "#f9fafb", fontWeight: 700, fontFamily: "'Syne', sans-serif" }}>訂單處理</div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "#4b5563" }}>建立訂單後為「待出貨」，按「出貨」才會扣庫存；待出貨可取消。</div>
                  </div>
                  <button className="btn-primary" onClick={openCreateOrder} disabled={!can("orders:write")}>
                    <Icon name="plus" size={14} /> 新增訂單
                  </button>
                </div>

                <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ padding: "14px 18px", borderBottom: "1px solid #111827", display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, color: "#9ca3af" }}>訂單列表</span>
                    <span style={{ fontSize: 11, color: "#4b5563" }}>{orders.length} 筆</span>
                  </div>
                  {orders.map((o, idx) => (
                    <div key={o.id} style={{ padding: "14px 18px", borderTop: idx > 0 ? "1px solid #111827" : "none", display: "flex", gap: 16, alignItems: "center" }}>
                      <div style={{ minWidth: 120 }}>
                        <div style={{ fontSize: 12, color: "#9ca3af" }}>{o.id}</div>
                        <div style={{ marginTop: 4, fontSize: 11, color: "#4b5563" }}>{formatDateTime(o.createdAt)}</div>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, color: "#f9fafb" }}>{o.customer}</div>
                        <div style={{ marginTop: 4, fontSize: 11, color: "#6b7280" }}>
                          {o.lines.map((l) => `${l.name} × ${l.qty}${l.unit || ""}`).join("、")}
                        </div>
                        <div style={{ marginTop: 4, fontSize: 11, color: "#4b5563" }}>
                          類別：{getOrderTypeLabel(o.orderType)}
                        </div>
                      </div>
                      <div style={{
                        fontSize: 12,
                        color: o.status === "已取消" ? "#f87171" : o.status === "已出貨" ? "#4ade80" : "#fb923c",
                        background: o.status === "已取消" ? "#450a0a" : o.status === "已出貨" ? "#052e16" : "#451a03",
                        border: `1px solid ${o.status === "已取消" ? "#991b1b" : o.status === "已出貨" ? "#166534" : "#9a3412"}`,
                        padding: "4px 10px",
                        borderRadius: 999,
                        whiteSpace: "nowrap",
                      }}>
                        {o.status}
                      </div>

                      <div style={{ display: "flex", gap: 8 }}>
                        {o.status === "待出貨" && (
                          <button
                            className="btn-primary"
                            onClick={() => shipOrder(o.id)}
                            disabled={!can("orders:write")}
                            style={{ padding: "7px 12px", fontSize: 12 }}
                          >
                            出貨
                          </button>
                        )}
                        <button
                          className="btn-danger"
                          onClick={() => cancelOrder(o.id)}
                          disabled={!can("orders:write") || o.status === "已取消"}
                          style={{ padding: "7px 12px", fontSize: 12 }}
                        >
                          取消訂單
                        </button>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <div style={{ padding: 36, textAlign: "center", color: "#374151" }}>目前沒有訂單</div>
                  )}
                </div>
              </div>
            )}

            {/* ─── Admin ─── */}
            {activeTab === "admin" && can("admin:users") && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 14, color: "#f9fafb", fontWeight: 700, fontFamily: "'Syne', sans-serif" }}>權限管理</div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "#4b5563" }}>可切換帳號角色與勾選可用功能</div>
                  </div>
                </div>

                <div style={{ background: "#070d14", border: "1px solid #111827", borderRadius: 12, padding: 16 }}>
                  <AdminUsers token={auth.token} />
                </div>
              </div>
            )}

            {/* ─── Schedule ─── */}
            {activeTab === "schedule" && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                <div style={{ background: "#070d14", border: "1px solid #111827", borderRadius: 12, padding: 16 }}>
                  <ScheduleTasks products={products} orders={orders} />
                </div>
              </div>
            )}

            {/* ─── Analytics Tab ─── */}
            {activeTab === "analytics" && (
              <div style={{ animation: "fadeIn 0.2s ease" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {/* Category breakdown */}
                  <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, padding: 20 }}>
                    <h3 style={{ fontSize: 13, color: "#9ca3af", marginBottom: 18, letterSpacing: "0.05em" }}>CATEGORY BREAKDOWN</h3>
                    {categories.map(cat => {
                      const catProds = products.filter(p => p.category === cat);
                      const val = catProds.reduce((s, p) => s + p.qty * p.cost, 0);
                      const pct = Math.round((val / totalValue) * 100) || 0;
                      const ACCENT = ["#22d3ee", "#4ade80", "#fb923c", "#a78bfa", "#f87171", "#fbbf24"];
                      const color = ACCENT[categories.indexOf(cat) % ACCENT.length];
                      return (
                        <div key={cat} style={{ marginBottom: 14 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                            <span style={{ fontSize: 12, color: "#9ca3af" }}>{cat}</span>
                            <span style={{ fontSize: 12, color: "#6b7280" }}>${val.toLocaleString()} ({pct}%)</span>
                          </div>
                          <div style={{ height: 4, background: "#1f2937", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 2, transition: "width 1s ease" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Status summary */}
                  <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, padding: 20 }}>
                    <h3 style={{ fontSize: 13, color: "#9ca3af", marginBottom: 18, letterSpacing: "0.05em" }}>STATUS SUMMARY</h3>
                    {[
                      { label: "正常庫存", count: products.filter(p => p.status === "正常").length, color: "#4ade80" },
                      { label: "低庫存", count: lowStock, color: "#fb923c" },
                      { label: "缺貨", count: outStock, color: "#f87171" },
                    ].map(s => (
                      <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: "1px solid #111827" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                          <span style={{ fontSize: 13, color: "#9ca3af" }}>{s.label}</span>
                        </div>
                        <span style={{ fontSize: 22, fontWeight: 700, color: s.color, fontFamily: "'Syne', sans-serif" }}>{s.count}</span>
                      </div>
                    ))}
                    <div style={{ marginTop: 16, padding: 14, background: "#111827", borderRadius: 8 }}>
                      <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 4 }}>TOTAL INVENTORY VALUE</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#22d3ee", fontFamily: "'Syne', sans-serif" }}>
                        ${totalValue.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Modals ─── */}
      {modal === "add" && (
        <Modal title="＋ 新增品項" onClose={() => setModal(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
            <FormField label="品名" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="精密軸承 6205" />
            <FormField label="SKU" value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="BRG-6205" />
            <SelectField label="類別" options={categories} value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} />
            <FormField label="庫位" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="A-01-03" />
            <FormField label="初始庫存" type="number" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: e.target.value }))} />
            <FormField label="安全庫存量" type="number" value={form.min} onChange={e => setForm(f => ({ ...f, min: e.target.value }))} />
            <FormField label="單位" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="個" />
            <FormField label="成本 (NT$)" type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} />
            <FormField label="直播價最低 (NT$)" type="number" value={form.livePriceMin} onChange={e => setForm(f => ({ ...f, livePriceMin: e.target.value }))} />
            <FormField label="直播價最高 (NT$)" type="number" value={form.livePriceMax} onChange={e => setForm(f => ({ ...f, livePriceMax: e.target.value }))} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button className="btn-ghost" onClick={() => setModal(null)}>取消</button>
            <button className="btn-primary" onClick={handleAdd} disabled={!form.name}><Icon name="check" size={14} /> 確認新增</button>
          </div>
        </Modal>
      )}

      {modal === "edit" && selected && (
        <Modal title={`編輯 — ${selected.name}`} onClose={() => setModal(null)}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 16px" }}>
            <FormField label="品名" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            <FormField label="SKU" value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} />
            <SelectField label="類別" options={categories} value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} />
            <FormField label="庫位" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            <FormField label="庫存數量" type="number" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: e.target.value }))} />
            <FormField label="安全庫存量" type="number" value={form.min} onChange={e => setForm(f => ({ ...f, min: e.target.value }))} />
            <FormField label="單位" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} />
            <FormField label="成本 (NT$)" type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} />
            <FormField label="直播價最低 (NT$)" type="number" value={form.livePriceMin} onChange={e => setForm(f => ({ ...f, livePriceMin: e.target.value }))} />
            <FormField label="直播價最高 (NT$)" type="number" value={form.livePriceMax} onChange={e => setForm(f => ({ ...f, livePriceMax: e.target.value }))} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button className="btn-ghost" onClick={() => setModal(null)}>取消</button>
            <button className="btn-primary" onClick={handleEdit}><Icon name="check" size={14} /> 儲存變更</button>
          </div>
        </Modal>
      )}

      {modal === "category" && (
        <Modal title="類別管理" onClose={() => setModal(null)}>
          <div style={{ marginBottom: 10, fontSize: 12, color: "#6b7280" }}>
            你新增的類別會立即出現在「新增品項」的類別下拉選單。
          </div>
          <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="輸入新類別，例如：A類別"
              style={{
                flex: 1,
                background: "#1f2937",
                border: "1px solid #374151",
                borderRadius: 8,
                color: "#f9fafb",
                padding: "9px 12px",
                fontSize: 14,
                outline: "none",
                fontFamily: "'DM Mono', monospace",
              }}
            />
            <button
              className="btn-primary"
              onClick={() => {
                const next = newCategory.trim();
                if (!next) return;
                setCategories(prev => prev.includes(next) ? prev : [...prev, next]);
                setNewCategory("");
                showToast(`已新增類別 ${next}`);
              }}
            >
              <Icon name="plus" size={14} /> 新增
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {categories.map((c) => (
              <span
                key={c}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 10px",
                  borderRadius: 999,
                  border: "1px solid #1f2937",
                  background: "#0d1117",
                  color: "#d1d5db",
                  fontSize: 12,
                }}
              >
                {c}
                <button
                  className="btn-danger"
                  onClick={() => {
                    setCategories(prev => prev.filter(x => x !== c));
                    if (category === c) setCategory("全部");
                    setProducts(prev => prev.map(p => p.category === c ? { ...p, category: "未分類" } : p));
                    showToast(`已刪除類別 ${c}`, "error");
                  }}
                  style={{ padding: "3px 6px" }}
                  title="刪除類別"
                >
                  <Icon name="trash" size={12} />
                </button>
              </span>
            ))}
            {categories.length === 0 && (
              <div style={{ fontSize: 12, color: "#4b5563" }}>尚無類別，請先新增。</div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
            <button className="btn-ghost" onClick={() => setModal(null)}>關閉</button>
          </div>
        </Modal>
      )}

      {modal === "inout" && selected && (
        <Modal title="出 / 入庫操作" onClose={() => setModal(null)}>
          <div style={{ marginBottom: 20, padding: 14, background: "#111827", borderRadius: 10 }}>
            <div style={{ fontSize: 14, color: "#f9fafb", fontWeight: 600 }}>{selected.name}</div>
            <div style={{ fontSize: 11, color: "#4b5563", marginTop: 4 }}>目前庫存：<span style={{ color: "#22d3ee" }}>{selected.qty} {selected.unit}</span> · 庫位：{selected.location}</div>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            {["入庫", "出庫", "調撥"].map(t => (
              <button key={t} onClick={() => setMovementType(t)} style={{
                flex: 1, padding: "10px 0", border: `1px solid ${movementType === t ? "#0891b2" : "#1f2937"}`,
                background: movementType === t ? "rgba(6,182,212,0.12)" : "transparent",
                color: movementType === t ? "#22d3ee" : "#6b7280", borderRadius: 8, cursor: "pointer",
                fontSize: 13, fontFamily: "'DM Mono', monospace", transition: "all 0.15s",
              }}>{t}</button>
            ))}
          </div>
          <FormField label={`${movementType}數量 (${selected.unit})`} type="number" value={movementQty}
            onChange={e => setMovementQty(e.target.value)} placeholder="輸入數量" />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button className="btn-ghost" onClick={() => setModal(null)}>取消</button>
            <button className="btn-primary" onClick={handleMovement} disabled={!movementQty || Number(movementQty) <= 0}>
              <Icon name="check" size={14} /> 確認 {movementType}
            </button>
          </div>
        </Modal>
      )}

      {orderModal && (
        <div
          onMouseDown={(e) => {
            const el = e.target;
            if (el?.closest?.("[data-sku-dropdown]") || el?.closest?.("[data-sku-input]")) return;
            setOrderSkuOpenIdx(null);
          }}
        >
          <Modal title="＋ 新增訂單" onClose={() => setOrderModal(false)}>
          <FormField
            label="客戶"
            value={orderForm.customer}
            onChange={(e) => setOrderForm(f => ({ ...f, customer: e.target.value }))}
            placeholder="例如：王小明"
          />

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, color: "#9ca3af", marginBottom: 6, fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }}>訂單類別</label>
            <select
              value={orderForm.orderType}
              onChange={(e) => setOrderForm(f => ({ ...f, orderType: e.target.value }))}
              style={{
                width: "100%",
                background: "#1f2937",
                border: "1px solid #374151",
                borderRadius: 8,
                color: "#f9fafb",
                padding: "9px 12px",
                fontSize: 14,
                outline: "none",
                fontFamily: "'DM Mono', monospace",
                cursor: "pointer",
              }}
            >
              <option value="live">直播</option>
              <option value="group">團購</option>
              <option value="ecom">電商</option>
            </select>
          </div>

          <div style={{ fontSize: 12, color: "#9ca3af", margin: "8px 0 10px", letterSpacing: "0.05em", fontFamily: "'DM Mono', monospace" }}>
            訂單品項
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {orderForm.lines.map((l, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 120px 44px", gap: 10, alignItems: "end" }}>
                <div style={{ position: "relative" }} data-sku-input>
                  <FormField
                    label="SKU/品名搜尋"
                    value={l.query}
                    onChange={(e) => {
                      const v = e.target.value;
                      setOrderSkuOpenIdx(idx);
                      setOrderForm(f => ({
                        ...f,
                        lines: f.lines.map((x, i) => i === idx ? { ...x, query: v } : x),
                      }));
                    }}
                    onFocus={() => setOrderSkuOpenIdx(idx)}
                    placeholder="輸入 SKU 或品名關鍵字..."
                  />

                  {orderSkuOpenIdx === idx && (
                    <div style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: 66,
                      background: "#0d1117",
                      border: "1px solid #1f2937",
                      borderRadius: 10,
                      maxHeight: 240,
                      overflow: "auto",
                      zIndex: 10,
                      boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
                    }} data-sku-dropdown>
                      {products
                        .filter(p => {
                          const q = (l.query || "").trim().toLowerCase();
                          if (!q) return true;
                          return p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
                        })
                        .slice(0, 10)
                        .map((p, j) => (
                          <button
                            key={p.sku}
                            onClick={() => {
                              setOrderForm(f => ({
                                ...f,
                                lines: f.lines.map((x, i) => i === idx ? { ...x, sku: p.sku, query: `${p.sku} — ${p.name}` } : x),
                              }));
                              setOrderSkuOpenIdx(null);
                            }}
                            style={{
                              width: "100%",
                              textAlign: "left",
                              padding: "10px 12px",
                              border: "none",
                              borderTop: j > 0 ? "1px solid #111827" : "none",
                              background: "transparent",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ fontSize: 12, color: "#f9fafb" }}>{p.sku} — {p.name}</div>
                            <div style={{ marginTop: 3, fontSize: 11, color: "#4b5563" }}>庫存 {p.qty} · 庫位 {p.location}</div>
                          </button>
                        ))}
                      {products.length === 0 && (
                        <div style={{ padding: 12, color: "#4b5563", fontSize: 12 }}>尚無商品</div>
                      )}
                    </div>
                  )}
                </div>
                <FormField
                  label="數量"
                  type="number"
                  value={l.qty}
                  onChange={(e) => {
                    const v = e.target.value;
                    setOrderForm(f => ({
                      ...f,
                      lines: f.lines.map((x, i) => i === idx ? { ...x, qty: v } : x),
                    }));
                  }}
                />
                <button
                  className="btn-danger"
                  onClick={() => setOrderForm(f => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }))}
                  style={{ padding: "7px 10px" }}
                  disabled={orderForm.lines.length <= 1}
                  title="刪除這列"
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <button
              className="btn-ghost"
              onClick={() => setOrderForm(f => ({ ...f, lines: [...f.lines, { sku: "", qty: "" }] }))}
            >
              ＋ 新增一列
            </button>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-ghost" onClick={() => setOrderModal(false)}>取消</button>
              <button className="btn-primary" onClick={createOrder}>
                <Icon name="check" size={14} /> 確認建立（待出貨）
              </button>
            </div>
          </div>
          </Modal>
        </div>
      )}

      {toast && <Toast message={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
    </>
  );
}

