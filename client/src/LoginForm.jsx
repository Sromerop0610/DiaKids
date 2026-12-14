import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";

const USERNAME_MIN_LENGTH = 3;
const PASSWORD_MIN_LENGTH = 6;

function validateLogin(username, password) {
  const errors = {};
  const normalizedUsername = username.trim();

  if (normalizedUsername.length === 0) {
    errors.username = "Escribe tu usuario.";
  } else if (normalizedUsername.length < USERNAME_MIN_LENGTH) {
    errors.username = `El usuario debe tener al menos ${USERNAME_MIN_LENGTH} caracteres.`;
  }

  if (password.length === 0) {
    errors.password = "Escribe tu contraseña.";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }

  return { errors, normalizedUsername };
}

export default function LoginForm({ onBack, onLoggedIn, message }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const errorRef = useRef(null);
  const shouldFocusFieldRef = useRef(false);

  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  useEffect(() => {
    if (!shouldFocusFieldRef.current) {
      return;
    }

    shouldFocusFieldRef.current = false;

    if (fieldErrors.username) {
      usernameRef.current?.focus();
    } else if (fieldErrors.password) {
      passwordRef.current?.focus();
    }
  }, [fieldErrors]);

  function clearGeneralError() {
    if (error) {
      setError("");
      setCanRetry(false);
    }
  }

  function handleUsernameChange(event) {
    setUsername(event.target.value);
    if (fieldErrors.username) {
      setFieldErrors((current) => ({ ...current, username: undefined }));
    }
    clearGeneralError();
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    if (fieldErrors.password) {
      setFieldErrors((current) => ({ ...current, password: undefined }));
    }
    clearGeneralError();
  }

  async function attemptLogin(normalizedUsername) {
    setLoading(true);

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: normalizedUsername, password }),
      });
      localStorage.setItem("diakids_token", data.token);
      onLoggedIn(data.user);
    } catch (err) {
      if (err.status === 401) {
        setError("Usuario o contraseña incorrectos.");
      } else {
        setError(err.message || "No se pudo iniciar sesión");
      }
      setCanRetry(err.status === 0 || err.status >= 500);
    } finally {
      setLoading(false);
    }
  }

  function submit() {
    if (loading) {
      return;
    }

    const { errors, normalizedUsername } = validateLogin(username, password);
    setFieldErrors(errors);
    setError("");
    setCanRetry(false);

    if (Object.keys(errors).length > 0) {
      shouldFocusFieldRef.current = true;
      return;
    }

    attemptLogin(normalizedUsername);
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <p className="eyebrow">Acceso</p>
      <h1 id="login-title" className="auth-title" tabIndex={-1}>
        Iniciar sesión
      </h1>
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
      <form
        onSubmit={handleSubmit}
        className="auth-form"
        noValidate
        aria-busy={loading}
      >
        <div className="auth-field">
          <label className="auth-label">
            Usuario
            <input
              id="login-username"
              name="username"
              ref={usernameRef}
              className="auth-input"
              type="text"
              value={username}
              onChange={handleUsernameChange}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={
                fieldErrors.username ? "login-username-error" : undefined
              }
              required
            />
          </label>
          {fieldErrors.username && (
            <p className="auth-field-error" id="login-username-error">
              {fieldErrors.username}
            </p>
          )}
        </div>

        <div className="auth-field">
          <label className="auth-label">
            Contraseña
            <input
              id="login-password"
              name="password"
              ref={passwordRef}
              className="auth-input"
              type="password"
              value={password}
              onChange={handlePasswordChange}
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
              required
            />
          </label>
          {fieldErrors.password && (
            <p className="auth-field-error" id="login-password-error">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {error && (
          <div
            className="auth-message auth-message--error"
            role="alert"
            ref={errorRef}
            tabIndex={-1}
          >
            <p>{error}</p>
            {canRetry && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={submit}
                disabled={loading}
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        <div className="auth-actions">
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? "Entrando…" : "Entrar"}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Volver
          </button>
        </div>
      </form>
    </section>
  );
}
