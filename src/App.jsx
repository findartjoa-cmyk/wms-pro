import { useEffect, useState } from "react";
import WarehouseSystem from "./WarehouseSystem.jsx";
import Login from "./Login.jsx";
import { apiMe, clearToken, getToken, setToken } from "./auth.js";

export default function App() {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const t = getToken();
      if (!t) {
        if (!cancelled) {
          setTokenState(null);
          setChecking(false);
        }
        return;
      }
      try {
        const me = await apiMe(t);
        if (!cancelled) {
          setTokenState(t);
          setUser(me.user || null);
          setChecking(false);
        }
      } catch {
        clearToken();
        if (!cancelled) {
          setTokenState(null);
          setUser(null);
          setChecking(false);
        }
      }
    };
    run();
    return () => { cancelled = true; };
  }, []);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#030712", color: "#9ca3af", fontFamily: "monospace" }}>
        驗證登入中...
      </div>
    );
  }

  if (!token) {
    return (
      <Login
        onLoggedIn={(data) => {
          setToken(data.token);
          setTokenState(data.token);
          setUser(data.user || null);
        }}
      />
    );
  }

  return (
    <WarehouseSystem
      auth={{
        token,
        user,
        logout: () => {
          clearToken();
          setTokenState(null);
          setUser(null);
        },
      }}
    />
  );
}
