import { useMemo, useState } from "react";
import { apiLogin } from "./auth.js";

function Field({ label, ...props }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12, color: "#9ca3af", marginBottom: 6, fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em" }}>
        {label}
      </label>
      <input
        {...props}
        style={{
          width: "100%",
          background: "#0d1117",
          border: "1px solid #1f2937",
          borderRadius: 10,
          color: "#f9fafb",
          padding: "10px 12px",
          fontSize: 14,
          outline: "none",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

export default function Login({ onLoggedIn }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin1234");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const canSubmit = useMemo(() => username.trim() && password, [username, password]);

  const submit = async (e) => {
    e.preventDefault();
    if (!canSubmit || loading) return;
    setErr("");
    setLoading(true);
    try {
      const data = await apiLogin({ username: username.trim(), password });
      onLoggedIn?.(data);
    } catch (ex) {
      setErr(ex?.message || "LOGIN_FAILED");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        body { background: #030712; }
      `}</style>
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{
          width: "min(420px, 96vw)",
          background: "#070d14",
          border: "1px solid #111827",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 25px 60px rgba(0,0,0,0.55)",
        }}>
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 14, color: "#22d3ee", fontFamily: "'DM Mono', monospace" }}>WMS Pro</div>
            <h1 style={{ margin: "6px 0 0", fontSize: 22, color: "#f9fafb", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em" }}>
              登入
            </h1>
            <div style={{ marginTop: 6, fontSize: 12, color: "#4b5563" }}>
              使用 JWT 驗證（本機 API）
            </div>
          </div>

          <form onSubmit={submit}>
            <Field label="帳號" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            <Field label="密碼" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />

            {err && (
              <div style={{ margin: "4px 0 12px", fontSize: 12, color: "#f87171" }}>
                {err}
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit || loading}
              style={{
                width: "100%",
                background: "linear-gradient(135deg, #0891b2, #06b6d4)",
                border: "none",
                color: "#fff",
                padding: "10px 12px",
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 700,
                cursor: !canSubmit || loading ? "not-allowed" : "pointer",
                fontFamily: "'DM Mono', monospace",
                opacity: !canSubmit || loading ? 0.65 : 1,
              }}
            >
              {loading ? "登入中..." : "登入"}
            </button>
          </form>

          <div style={{ marginTop: 14, fontSize: 12, color: "#6b7280", lineHeight: 1.6 }}>
            預設帳密：
            <div style={{ marginTop: 6, color: "#d1d5db" }}>admin / admin1234（管理員）</div>
            <div style={{ marginTop: 4, color: "#d1d5db" }}>staff / staff1234（倉管）</div>
          </div>
        </div>
      </div>
    </>
  );
}

