import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";

const USERNAME_MIN_LENGTH = 3;
const PASSWORD_MIN_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mismo contrato que authController.register: nino/tutor.
const ROLE_OPTIONS = [
  { value: "nino", label: "Niño/a" },
  { value: "tutor", label: "Tutor/a" },
];

const FIELD_ORDER = ["username", "displayName", "email", "password"];

function validateRegistration({ role, username, displayName, email, password }) {
  const errors = {};
  const normalizedUsername = username.trim();
  const normalizedDisplayName = displayName.trim();
  const normalizedEmail = email.trim();

  if (normalizedUsername.length === 0) {
    errors.username = "Escribe tu usuario.";
  } else if (normalizedUsername.length < USERNAME_MIN_LENGTH) {
    errors.username = `El usuario debe tener al menos ${USERNAME_MIN_LENGTH} caracteres.`;
  }

  if (normalizedDisplayName.length === 0) {
    errors.displayName = "Escribe cómo quieres que te llamemos.";
  }

  if (role === "tutor") {
    if (normalizedEmail.length === 0) {
      errors.email = "Escribe tu correo.";
    } else if (!EMAIL_PATTERN.test(normalizedEmail)) {
      errors.email = "El correo no tiene un formato válido.";
    }
  }

  if (password.length === 0) {
    errors.password = "Escribe tu contraseña.";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }

  return errors;
}

function fieldForServerMessage(message) {
  const text = String(message || "").toLowerCase();

  if (text.includes("usuario")) {
    return "username";
  }
  if (text.includes("correo")) {
    return "email";
  }
  if (text.includes("contraseña")) {
    return "password";
  }
  if (text.includes("nombre")) {
    return "displayName";
  }

  return null;
}

export default function RegisterForm({ onBack, onRegistered }) {
  const [role, setRole] = useState("nino");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const usernameRef = useRef(null);
  const displayNameRef = useRef(null);
  const emailRef = useRef(null);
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

    const refs = {
      username: usernameRef,
      displayName: displayNameRef,
      email: emailRef,
      password: passwordRef,
    };
    const firstInvalidField = FIELD_ORDER.find(
      (field) => fieldErrors[field] && refs[field].current,
    );

    if (firstInvalidField) {
      refs[firstInvalidField].current?.focus();
    }
  }, [fieldErrors]);

  function clearGeneralError() {
    if (error) {
      setError("");
      setCanRetry(false);
    }
  }

  function updateField(field, setter) {
    return (event) => {
      setter(event.target.value);
      if (fieldErrors[field]) {
        setFieldErrors((current) => ({ ...current, [field]: undefined }));
      }
      clearGeneralError();
    };
  }

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    if (fieldErrors.email) {
      setFieldErrors((current) => ({ ...current, email: undefined }));
    }
    clearGeneralError();
  }

  async function register() {
    setLoading(true);

    try {
      const body = {
        role,
        username: username.trim(),
        displayName: displayName.trim(),
      };

      if (role === "tutor") {
        body.email = email.trim().toLowerCase();
      }

      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ ...body, password }),
      });
      onRegistered("Registro completado. Ya puedes iniciar sesión.");
    } catch (err) {
      if (err.status === 0) {
        setError("No se ha podido conectar con la API");
        setCanRetry(true);
      } else if (err.status >= 500) {
        setError(err.message);
        setCanRetry(true);
      } else {        const field = fieldForServerMessage(err.message);

        if (field) {
          setFieldErrors({ [field]: err.message });
          shouldFocusFieldRef.current = true;
        } else {
          setError(err.message || "No se pudo crear la cuenta");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  function submit() {
    if (loading) {
      return;
    }

    const errors = validateRegistration({
      role,
      username,
      displayName,
      email,
      password,
    });
    setFieldErrors(errors);
    setError("");
    setCanRetry(false);

    if (Object.keys(errors).length > 0) {
      shouldFocusFieldRef.current = true;
      return;
    }

    register();
  }

  function handleSubmit(event) {
    event.preventDefault();
    submit();
  }

  const passwordDescribedBy = [
    "register-password-hint",
    fieldErrors.password ? "register-password-error" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <p className="eyebrow">Crear cuenta</p>
      <h1 id="register-title" className="auth-title" tabIndex={-1}>
        Regístrate
      </h1>
      <form
        onSubmit={handleSubmit}
        className="auth-form"
        noValidate
        aria-busy={loading}
      >
        <fieldset className="auth-fieldset">
          <legend className="auth-label">Rol</legend>
          <div className="role-group">
            {ROLE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`role-option${
                  role === option.value ? " role-option--selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => handleRoleChange(option.value)}
                  className="role-option__input"
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <p className="auth-hint">
            El correo electrónico solo se pide a los tutores.
          </p>
        </fieldset>

        <div className="auth-field">
          <label className="auth-label" htmlFor="register-username">
            Usuario
          </label>
          <input
            id="register-username"
            name="username"
            ref={usernameRef}
            className="auth-input"
            type="text"
            value={username}
            onChange={updateField("username", setUsername)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={
              fieldErrors.username ? "register-username-error" : undefined
            }
            required
          />
          {fieldErrors.username && (
            <p className="auth-field-error" id="register-username-error">
              {fieldErrors.username}
            </p>
          )}
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="register-display-name">
            ¿Cómo prefiere que le llamemos?
          </label>
          <input
            id="register-display-name"
            name="displayName"
            ref={displayNameRef}
            className="auth-input"
            type="text"
            value={displayName}
            onChange={updateField("displayName", setDisplayName)}
            autoComplete="name"
            aria-invalid={Boolean(fieldErrors.displayName)}
            aria-describedby={
              fieldErrors.displayName ? "register-display-name-error" : undefined
            }
            required
          />
          {fieldErrors.displayName && (
            <p className="auth-field-error" id="register-display-name-error">
              {fieldErrors.displayName}
            </p>
          )}
        </div>

        {role === "tutor" && (
          <div className="auth-field">
            <label className="auth-label" htmlFor="register-email">
              Correo electrónico
            </label>
            <input
              id="register-email"
              name="email"
              ref={emailRef}
              className="auth-input"
              type="email"
              inputMode="email"
              value={email}
              onChange={updateField("email", setEmail)}
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? "register-email-error" : undefined
              }
              required
            />
            {fieldErrors.email && (
              <p className="auth-field-error" id="register-email-error">
                {fieldErrors.email}
              </p>
            )}
          </div>
        )}

        <div className="auth-field">
          <label className="auth-label" htmlFor="register-password">
            Contraseña
          </label>
          <div className="auth-input-group">
            <input
              id="register-password"
              name="password"
              ref={passwordRef}
              className="auth-input auth-input--action"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={updateField("password", setPassword)}
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={passwordDescribedBy}
              required
            />
            <button
              type="button"
              className="auth-input-action"
              onClick={() => setShowPassword((current) => !current)}
              aria-pressed={showPassword}
              aria-controls="register-password"
              aria-label={
                showPassword ? "Ocultar los caracteres" : "Mostrar los caracteres"
              }
            >
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          <p className="auth-hint" id="register-password-hint">
            Mínimo {PASSWORD_MIN_LENGTH} caracteres.
          </p>
          {fieldErrors.password && (
            <p className="auth-field-error" id="register-password-error">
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
            {loading ? "Registrando…" : "Registrarse"}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Volver
          </button>
        </div>
      </form>
    </section>
  );
}
