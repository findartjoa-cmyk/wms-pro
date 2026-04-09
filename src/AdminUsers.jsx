import { useEffect, useMemo, useRef, useState } from "react";
import { apiAdminUsers, apiCreateAdminUser, apiExportRbac, apiImportRbac, apiResetAdminUserPassword, apiUpdateAdminUser } from "./auth.js";

function Checkbox({ checked, onChange, label, disabled }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: disabled ? "#4b5563" : "#9ca3af" }}>
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} />
      {label}
    </label>
  );
}

export default function AdminUsers({ token }) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState("");
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ username: "", name: "", role: "staff", password: "" });
  const [resetPw, setResetPw] = useState({ open: false, password: "" });
  const fileRef = useRef(null);

  const selected = useMemo(() => data?.users?.find(u => u.id === selectedId) || null, [data, selectedId]);

  const reload = async () => {
    setErr("");
    setLoading(true);
    try {
      const d = await apiAdminUsers(token);
      setData(d);
      setSelectedId(prev => prev || (d.users?.[0]?.id ?? ""));
    } catch (ex) {
      setErr(ex?.message || "LOAD_FAILED");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const setRole = async (role) => {
    if (!selected) return;
    setSaving(true);
    setErr("");
    try {
      const res = await apiUpdateAdminUser(token, selected.id, { role });
      setData(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === selected.id ? res.user : u),
      }));
    } catch (ex) {
      setErr(ex?.message || "SAVE_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const togglePerm = async (perm) => {
    if (!selected) return;
    const base = selected.permissionsOverride === null ? selected.effectivePermissions : (selected.permissionsOverride || []);
    const next = base.includes(perm) ? base.filter(p => p !== perm) : [...base, perm];
    setSaving(true);
    setErr("");
    try {
      const res = await apiUpdateAdminUser(token, selected.id, { permissionsOverride: next });
      setData(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === selected.id ? res.user : u),
      }));
    } catch (ex) {
      setErr(ex?.message || "SAVE_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const resetOverride = async () => {
    if (!selected) return;
    setSaving(true);
    setErr("");
    try {
      const res = await apiUpdateAdminUser(token, selected.id, { permissionsOverride: null });
      setData(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === selected.id ? res.user : u),
      }));
    } catch (ex) {
      setErr(ex?.message || "SAVE_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const createUser = async () => {
    setSaving(true);
    setErr("");
    try {
      const body = {
        username: createForm.username.trim(),
        name: createForm.name.trim(),
        role: createForm.role,
        password: createForm.password,
      };
      const res = await apiCreateAdminUser(token, body);
      setData(prev => ({ ...prev, users: [...prev.users, res.user] }));
      setCreateForm({ username: "", name: "", role: "staff", password: "" });
      setCreateOpen(false);
      setSelectedId(res.user.id);
    } catch (ex) {
      setErr(ex?.message || "CREATE_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const doResetPassword = async () => {
    if (!selected) return;
    setSaving(true);
    setErr("");
    try {
      await apiResetAdminUserPassword(token, selected.id, resetPw.password);
      setResetPw({ open: false, password: "" });
    } catch (ex) {
      setErr(ex?.message || "RESET_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const exportRbac = async () => {
    setSaving(true);
    setErr("");
    try {
      const data = await apiExportRbac(token);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rbac-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (ex) {
      setErr(ex?.message || "EXPORT_FAILED");
    } finally {
      setSaving(false);
    }
  };

  const importRbac = async (file) => {
    if (!file) return;
    setSaving(true);
    setErr("");
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      await apiImportRbac(token, json);
      await reload();
    } catch (ex) {
      setErr(ex?.message || "IMPORT_FAILED");
    } finally {
      setSaving(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  if (loading) {
    return <div style={{ color: "#9ca3af" }}>載入中...</div>;
  }
  if (err) {
    return (
      <div style={{ color: "#f87171" }}>
        {err}{" "}
        <button onClick={reload} style={{ marginLeft: 10, cursor: "pointer" }}>
          重試
        </button>
      </div>
    );
  }
  if (!data) return null;

  const effective = selected?.effectivePermissions || [];
  const overrideMode = selected?.permissionsOverride !== null;
  const currentPerms = overrideMode ? (selected.permissionsOverride || []) : effective;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16 }}>
      <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "12px 14px", borderBottom: "1px solid #111827", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: "#9ca3af", fontSize: 13 }}>帳號</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={exportRbac}
              disabled={saving}
              style={{
                background: "none",
                border: "1px solid #374151",
                color: "#9ca3af",
                padding: "6px 10px",
                borderRadius: 10,
                cursor: saving ? "not-allowed" : "pointer",
                fontFamily: "'DM Mono', monospace",
                fontSize: 12,
              }}
            >
              匯出
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={(e) => importRbac(e.target.files?.[0])}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={saving}
              style={{
                background: "none",
                border: "1px solid #374151",
                color: "#9ca3af",
                padding: "6px 10px",
                borderRadius: 10,
                cursor: saving ? "not-allowed" : "pointer",
                fontFamily: "'DM Mono', monospace",
                fontSize: 12,
              }}
            >
              匯入
            </button>

            <button
              onClick={() => setCreateOpen(v => !v)}
              disabled={saving}
              style={{
                background: "none",
                border: "1px solid #374151",
                color: "#9ca3af",
                padding: "6px 10px",
                borderRadius: 10,
                cursor: saving ? "not-allowed" : "pointer",
                fontFamily: "'DM Mono', monospace",
                fontSize: 12,
              }}
            >
              ＋ 新增
            </button>
          </div>
        </div>

        {createOpen && (
          <div style={{ padding: 12, borderBottom: "1px solid #111827" }}>
            <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 10 }}>新增帳號（預設 role 可改）</div>
            <div style={{ display: "grid", gap: 10 }}>
              <input
                value={createForm.username}
                onChange={(e) => setCreateForm(f => ({ ...f, username: e.target.value }))}
                placeholder="帳號（username）"
                style={{ width: "100%", background: "#111827", border: "1px solid #1f2937", borderRadius: 10, color: "#f9fafb", padding: "9px 12px" }}
              />
              <input
                value={createForm.name}
                onChange={(e) => setCreateForm(f => ({ ...f, name: e.target.value }))}
                placeholder="姓名"
                style={{ width: "100%", background: "#111827", border: "1px solid #1f2937", borderRadius: 10, color: "#f9fafb", padding: "9px 12px" }}
              />
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm(f => ({ ...f, role: e.target.value }))}
                style={{ width: "100%", background: "#111827", border: "1px solid #1f2937", borderRadius: 10, color: "#f9fafb", padding: "9px 12px", cursor: "pointer" }}
              >
                {data.roles.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <input
                value={createForm.password}
                onChange={(e) => setCreateForm(f => ({ ...f, password: e.target.value }))}
                placeholder="初始密碼"
                type="password"
                style={{ width: "100%", background: "#111827", border: "1px solid #1f2937", borderRadius: 10, color: "#f9fafb", padding: "9px 12px" }}
              />
              <button
                onClick={createUser}
                disabled={saving || !createForm.username.trim() || !createForm.name.trim() || !createForm.password}
                style={{
                  width: "100%",
                  background: "linear-gradient(135deg, #0891b2, #06b6d4)",
                  border: "none",
                  color: "#fff",
                  padding: "10px 12px",
                  borderRadius: 10,
                  fontFamily: "'DM Mono', monospace",
                  fontWeight: 800,
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                建立帳號
              </button>
            </div>
          </div>
        )}

        {data.users.map((u, idx) => (
          <button
            key={u.id}
            onClick={() => setSelectedId(u.id)}
            style={{
              width: "100%",
              textAlign: "left",
              padding: "12px 14px",
              border: "none",
              borderTop: idx > 0 ? "1px solid #111827" : "none",
              background: selectedId === u.id ? "rgba(6,182,212,0.12)" : "transparent",
              color: selectedId === u.id ? "#22d3ee" : "#9ca3af",
              cursor: "pointer",
              fontFamily: "'DM Mono', monospace",
            }}
          >
            <div style={{ fontSize: 13, color: "#f9fafb" }}>{u.username}</div>
            <div style={{ marginTop: 4, fontSize: 11, color: "#4b5563" }}>{u.name} · {u.role}</div>
          </button>
        ))}
      </div>

      <div style={{ background: "#0d1117", border: "1px solid #1f2937", borderRadius: 12, padding: 16 }}>
        {!selected ? (
          <div style={{ color: "#6b7280" }}>請先選擇帳號</div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <div>
                <div style={{ fontSize: 14, color: "#f9fafb", fontWeight: 800, fontFamily: "'Syne', sans-serif" }}>
                  {selected.username}（{selected.name}）
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#4b5563" }}>
                  變更權限後，該帳號需要重新登入才會生效。
                </div>
              </div>
              <div style={{ minWidth: 200 }}>
                <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 6, letterSpacing: "0.08em" }}>ROLE</div>
                <select
                  value={selected.role}
                  disabled={saving}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    width: "100%",
                    background: "#111827",
                    border: "1px solid #1f2937",
                    borderRadius: 10,
                    color: "#f9fafb",
                    padding: "9px 12px",
                    fontFamily: "'DM Mono', monospace",
                    cursor: saving ? "not-allowed" : "pointer",
                  }}
                >
                  {data.roles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #111827" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ fontSize: 12, color: "#9ca3af", letterSpacing: "0.08em" }}>PASSWORD</div>
                <button
                  onClick={() => setResetPw({ open: true, password: "" })}
                  disabled={saving}
                  style={{
                    background: "none",
                    border: "1px solid #374151",
                    color: "#9ca3af",
                    padding: "6px 10px",
                    borderRadius: 10,
                    cursor: saving ? "not-allowed" : "pointer",
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 12,
                  }}
                >
                  重設密碼
                </button>
              </div>

              {resetPw.open && (
                <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }}>
                  <input
                    value={resetPw.password}
                    onChange={(e) => setResetPw(v => ({ ...v, password: e.target.value }))}
                    placeholder="輸入新密碼"
                    type="password"
                    style={{ flex: 1, background: "#111827", border: "1px solid #1f2937", borderRadius: 10, color: "#f9fafb", padding: "9px 12px" }}
                  />
                  <button
                    onClick={doResetPassword}
                    disabled={saving || !resetPw.password}
                    style={{
                      background: "linear-gradient(135deg, #0891b2, #06b6d4)",
                      border: "none",
                      color: "#fff",
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: saving ? "not-allowed" : "pointer",
                      fontFamily: "'DM Mono', monospace",
                      fontWeight: 800,
                    }}
                  >
                    送出
                  </button>
                  <button
                    onClick={() => setResetPw({ open: false, password: "" })}
                    disabled={saving}
                    style={{
                      background: "none",
                      border: "1px solid #374151",
                      color: "#9ca3af",
                      padding: "10px 12px",
                      borderRadius: 10,
                      cursor: saving ? "not-allowed" : "pointer",
                      fontFamily: "'DM Mono', monospace",
                      fontWeight: 800,
                    }}
                  >
                    取消
                  </button>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 12, color: "#9ca3af", letterSpacing: "0.08em" }}>PERMISSIONS</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#4b5563" }}>
                    {overrideMode ? "自訂權限（override）" : "使用角色預設"}
                  </span>
                  <button
                    onClick={resetOverride}
                    disabled={saving || !overrideMode}
                    style={{
                      background: "none",
                      border: "1px solid #374151",
                      color: overrideMode ? "#9ca3af" : "#4b5563",
                      padding: "6px 10px",
                      borderRadius: 10,
                      cursor: saving || !overrideMode ? "not-allowed" : "pointer",
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 12,
                    }}
                  >
                    取消自訂
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                {data.allPermissions.map((p) => (
                  <Checkbox
                    key={p}
                    label={p}
                    checked={currentPerms.includes(p)}
                    disabled={saving}
                    onChange={() => togglePerm(p)}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

