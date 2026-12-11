import { useState } from "react";
import { apiFetch } from "./api.js";

export default function RegisterForm({ onBack, onRegistered }) {
  const [role, setRole] = useState("nino");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = { role, username, password, displayName };
      if (role === "tutor") body.email = email;
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(body),
      });
      onRegistered("Registro completado. Ya puedes iniciar sesión.");
    } catch (err) {
      setError(err.message || "No se pudo registrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <p className="eyebrow">Crear cuenta</p>
      <h2 id="register-title" className="auth-title">Regístrate</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <label className="auth-label">
          Rol
          <select className="auth-input" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="nino">Niño/a</option>
            <option value="tutor">Tutor/a</option>
          </select>
        </label>
        <label className="auth-label">
          Usuario
          <input className="auth-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label className="auth-label">
          ¿Cómo prefiere que le llamemos?
          <input className="auth-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
        </label>
        {role === "tutor" && (
          <label className="auth-label">
            Correo electrónico
            <input className="auth-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
        )}
        <label className="auth-label">
          Contraseña
          <input className="auth-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
        <div className="auth-actions">
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? "Registrando..." : "Registrarse"}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Volver
          </button>
        </div>
      </form>
    </section>
  );
}
