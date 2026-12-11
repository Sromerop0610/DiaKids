import { useState } from "react";
import { apiFetch } from "./api.js";

export default function LoginForm({ onBack, onLoggedIn, message }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      localStorage.setItem("diakids_token", data.token);
      onLoggedIn(data.user);
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <p className="eyebrow">Acceso</p>
      <h2 id="login-title" className="auth-title">Iniciar sesión</h2>
      {message?.text && (
        <p
          className={`auth-message auth-message--${
            message.type === "error" ? "error" : "success"
          }`}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
      <form onSubmit={handleSubmit} className="auth-form">
        <label className="auth-label">
          Usuario
          <input className="auth-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label className="auth-label">
          Contraseña
          <input className="auth-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
        <div className="auth-actions">
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Volver
          </button>
        </div>
      </form>
    </section>
  );
}
