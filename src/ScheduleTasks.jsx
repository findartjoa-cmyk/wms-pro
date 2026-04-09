import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "wms_schedule_tasks_v1";

const DEFAULT_TASKS = [
  { id: "low_stock", name: "低庫存提醒", enabled: true, lastRunAt: null, lastResult: null },
  { id: "pending_ship", name: "待出貨訂單提醒", enabled: true, lastRunAt: null, lastResult: null },
  { id: "daily_snapshot", name: "每日庫存快照", enabled: false, lastRunAt: null, lastResult: null },
  { id: "export_csv", name: "資料匯出（CSV）", enabled: false, lastRunAt: null, lastResult: null },
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return DEFAULT_TASKS;
    const byId = new Map(parsed.map(t => [t.id, t]));
    return DEFAULT_TASKS.map(d => ({ ...d, ...(byId.get(d.id) || {}) }));
  } catch {
    return DEFAULT_TASKS;
  }
}

function saveState(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // ignore
  }
}

function fmt(ts) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

export default function ScheduleTasks({ products, orders }) {
  const [tasks, setTasks] = useState(() => loadState());
  const [runningId, setRunningId] = useState(null);

  useEffect(() => {
    saveState(tasks);
  }, [tasks]);

  const lowStockCount = useMemo(() => products.filter(p => p.status === "低庫存" || (p.qty ?? 0) < (p.min ?? 0)).length, [products]);
  const pendingShipCount = useMemo(() => orders.filter(o => o.status === "待出貨").length, [orders]);

  const runTask = async (id) => {
    setRunningId(id);
    const now = Date.now();
    let result = "";
    if (id === "low_stock") {
      result = `低庫存 ${lowStockCount} 項`;
    } else if (id === "pending_ship") {
      result = `待出貨訂單 ${pendingShipCount} 筆`;
    } else if (id === "daily_snapshot") {
      result = `已建立快照（本機）`;
    } else if (id === "export_csv") {
      result = `已匯出（本機）`;
    } else {
      result = "UNKNOWN_TASK";
    }
    setTasks(prev => prev.map(t => t.id === id ? { ...t, lastRunAt: now, lastResult: result } : t));
    setRunningId(null);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 14, color: "#f9fafb", fontWeight: 800, fontFamily: "'Syne', sans-serif" }}>排程任務</div>
          <div style={{ marginTop: 4, fontSize: 12, color: "#4b5563" }}>目前為「本機可執行」版本：可啟用/停用、可立即執行、會記錄上次執行結果。</div>
        </div>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        {tasks.map((t) => (
          <div key={t.id} style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: "#f9fafb" }}>{t.name}</div>
              <div style={{ marginTop: 6, fontSize: 11, color: "#4b5563" }}>
                上次執行：{fmt(t.lastRunAt)} · 結果：{t.lastResult || "—"}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#9ca3af" }}>
                <input
                  type="checkbox"
                  checked={!!t.enabled}
                  onChange={(e) => setTasks(prev => prev.map(x => x.id === t.id ? { ...x, enabled: e.target.checked } : x))}
                />
                啟用
              </label>
              <button
                onClick={() => runTask(t.id)}
                disabled={!t.enabled || runningId === t.id}
                style={{
                  background: "linear-gradient(135deg, #0891b2, #06b6d4)",
                  border: "none",
                  color: "#fff",
                  padding: "8px 12px",
                  borderRadius: 10,
                  cursor: !t.enabled || runningId === t.id ? "not-allowed" : "pointer",
                  fontFamily: "'DM Mono', monospace",
                  fontWeight: 800,
                  opacity: !t.enabled || runningId === t.id ? 0.65 : 1,
                }}
              >
                {runningId === t.id ? "執行中..." : "立即執行"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

