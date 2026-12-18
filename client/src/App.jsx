import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";
import RegisterForm from "./RegisterForm.jsx";
import LoginForm from "./LoginForm.jsx";
import Dashboard from "./Dashboard.jsx";

const messages = {
  loading: "Comprobando la conexión…",
  connected: "La API responde y MongoDB también",
  databaseDown: "La API responde, pero MongoDB no está disponible",
  apiDown: "No se ha podido consultar la API",
};

const titles = {
  home: "DiaKids · Tu espacio de cuidado",
  login: "Iniciar sesión · DiaKids",
  register: "Crear cuenta · DiaKids",
  dashboard: "Mi espacio · DiaKids",
};

async function checkApi() {
  const response = await fetch("/api/health");
  let health;

  try {
    health = await response.json();
  } catch {
    throw new Error("La API devolvió una respuesta no válida");
  }

  if (response.status === 503 && health.db === "down") {
    return "databaseDown";
  }

  if (!response.ok || health.status !== "ok" || health.db !== "up") {
    throw new Error("La API devolvió un error");
  }

  return "connected";
}

export default function App() {
  const [connection, setConnection] = useState("loading");
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [view, setView] = useState("home");
  const [loginMessage, setLoginMessage] = useState(null);
  const mainRef = useRef(null);
  const previousViewRef = useRef(null);

  useEffect(() => {
    let active = true;

    checkApi()
      .then((result) => {
        if (active) setConnection(result);
      })
      .catch(() => {
        if (active) setConnection("apiDown");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setView("login");
      setLoginMessage({
        text: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
        type: "error",
      });
    }

    window.addEventListener("diakids:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("diakids:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("diakids_token");
    if (!token) {
      setAuthLoading(false);
      return;
    }
    apiFetch("/api/auth/me")
      .then((data) => {
        if (active) {
          setUser(data.user);
          setView("dashboard");
        }
      })
      .catch(() => {
        localStorage.removeItem("diakids_token");
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    document.title = titles[view] || titles.home;

    const previousView = previousViewRef.current;
    previousViewRef.current = view;

    if (previousView === null || previousView === view) {
      return;
    }

    mainRef.current?.querySelector("h1")?.focus();
  }, [view, authLoading]);

  function handleLoggedIn(userData) {
    setUser(userData);
    setLoginMessage(null);
    setView("dashboard");
  }

  function handleLogout() {
    localStorage.removeItem("diakids_token");
    setUser(null);
    setLoginMessage(null);
    setView("home");
  }

  function handleRegistered(message) {
    setLoginMessage({ text: message, type: "success" });
    setView("login");
  }

  if (authLoading) {
    return (
      <main className="page-shell" ref={mainRef}>
        <header className="topbar">
          <a className="brand" href="/" aria-label="DiaKids, inicio">
            <span className="brand-mark" aria-hidden="true">D</span>
            <span>DiaKids</span>
          </a>
        </header>
        <section className="welcome-card" aria-labelledby="loading-title">
          <div className="welcome-copy">
            <h1 id="loading-title" tabIndex={-1}>Cargando tu sesión</h1>
            <p className="intro" role="status" aria-live="polite">
              Comprobando la conexión y tu sesión…
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell" ref={mainRef}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="DiaKids, inicio" onClick={(e) => { e.preventDefault(); setView(user ? "dashboard" : "home"); }}>
          <span className="brand-mark" aria-hidden="true">D</span>
          <span>DiaKids</span>
        </a>
        <span className="topbar-note">Un espacio para cuidarte</span>
      </header>

      {view === "dashboard" && user && (
        <Dashboard user={user} onLogout={handleLogout} />
      )}

      {view === "login" && (
        <LoginForm
          onBack={() => { setView("home"); setLoginMessage(null); }}
          onLoggedIn={handleLoggedIn}
          message={loginMessage}
        />
      )}

      {view === "register" && (
        <RegisterForm
          onBack={() => setView("home")}
          onRegistered={handleRegistered}
        />
      )}

      {view === "home" && !user && (
        <section className="welcome-card" aria-labelledby="welcome-title">
          <div className="welcome-copy">
            <p className="eyebrow">Hola, qué bueno verte</p>
            <h1 id="welcome-title" tabIndex={-1}>Tu cuidado, paso a paso.</h1>
            <p className="intro">
              Un lugar sencillo para acompañarte en tu día. Estamos preparando
              nuevas herramientas para ti y tu familia.
            </p>
            <div className="auth-actions" style={{ marginBottom: "16px" }}>
              <button type="button" className="btn btn--primary" onClick={() => setView("login")}>
                Iniciar sesión
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setView("register")}>
                Registrarse
              </button>
            </div>
            <div
              className={`connection connection--${connection}`}
              role="status"
              aria-live="polite"
            >
              <span className="connection-dot" aria-hidden="true" />
              <span>{messages[connection]}</span>
            </div>
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="sun" />
            <div className="cloud cloud--one" />
            <div className="cloud cloud--two" />
            <div className="heart">♥</div>
            <div className="hill hill--back" />
            <div className="hill hill--front" />
            <div className="flower flower--one">✿</div>
            <div className="flower flower--two">✿</div>
          </div>
        </section>
      )}

      <footer className="footer">
        <span>Hecho con cariño por el equipo DiaKids</span>
        <span aria-hidden="true">✦</span>
      </footer>
    </main>
  );
}
