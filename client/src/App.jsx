import { useEffect, useState } from "react";

const messages = {
  loading: "Comprobando la conexión…",
  connected: "La API responde y MongoDB también.",
  databaseDown: "La API responde, pero MongoDB no está disponible.",
  apiDown: "No se ha podido consultar la API.",
};

async function checkApi() {
  const response = await fetch("/api/health");
  let health;

  try {
    health = await response.json();
  } catch {
    throw new Error("La API devolvió una respuesta no válida");
  }

  if (
    response.status === 503 &&
    !response.ok &&
    health.status === "error" &&
    health.db === "down"
  ) {
    return "databaseDown";
  }

  if (
    response.status !== 200 ||
    !response.ok ||
    health.status !== "ok" ||
    health.db !== "up"
  ) {
    throw new Error("La API devolvió un error");
  }

  return "connected";
}

export default function App() {
  const [connection, setConnection] = useState("loading");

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

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="DiaKids, inicio">
          <span className="brand-mark" aria-hidden="true">D</span>
          <span>DiaKids</span>
        </a>
        <span className="topbar-note">Un espacio para cuidarte</span>
      </header>

      <section className="welcome-card" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <p className="eyebrow">Hola, qué bueno verte</p>
          <h1 id="welcome-title">Tu cuidado, paso a paso.</h1>
          <p className="intro">
            Un lugar sencillo para acompañarte en tu día. Estamos preparando
            nuevas herramientas para ti y tu familia.
          </p>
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

      <footer className="footer">
        <span>Hecho con cariño por el equipo DiaKids</span>
        <span aria-hidden="true">✦</span>
      </footer>
    </main>
  );
}
