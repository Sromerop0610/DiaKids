import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";
import GlucoseForm from "./GlucoseForm.jsx";

export default function ChildProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [code, setCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState("");
  const linkErrorRef = useRef(null);
  const loadErrorRef = useRef(null);

  useEffect(() => {
    if (linkError) {
      linkErrorRef.current?.focus();
    }
  }, [linkError]);

  useEffect(() => {
    if (!loading && loadError) {
      loadErrorRef.current?.focus();
    }
  }, [loading, loadError]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError("");

    apiFetch("/api/profiles/me")
      .then((data) => {
        if (active) {
          setProfile(data.profile ?? null);
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        if (error.status === 404) {
          setProfile(null);
          return;
        }

        setLoadError(error.message || "No se pudo consultar tu perfil");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleLink(event) {
    event.preventDefault();
    const trimmedCode = code.trim();

    if (trimmedCode.length === 0) {
      setLinkError("Escribe el código que te ha dado tu tutor.");
      return;
    }

    setLinking(true);
    setLinkError("");

    try {
      const data = await apiFetch("/api/profiles/link", {
        method: "POST",
        body: JSON.stringify({ code: trimmedCode }),
      });

      if (!data?.profile) {
        throw new Error("La API devolvió una respuesta incompleta");
      }

      setProfile(data.profile);
      setCode("");
    } catch (error) {
      if (
        error.status === 409 &&
        error.code === "CHILD_ALREADY_HAS_PROFILE"
      ) {
        setReloadKey((key) => key + 1);
        return;
      }

      setLinkError(error.message || "No se pudo vincular el perfil");
    } finally {
      setLinking(false);
    }
  }

  return (
    <section
      className="auth-card profile-card"
      aria-labelledby="child-profile-title"
    >
      <p className="eyebrow">Mi perfil</p>
      <h2 id="child-profile-title" className="auth-title">
        {profile ? `Hola, ${profile.nickname}` : "Vincula tu perfil"}
      </h2>

      {loading && <p role="status">Cargando tu perfil…</p>}

      {!loading && loadError && (
        <div
          className="auth-message auth-message--error"
          role="alert"
          ref={loadErrorRef}
          tabIndex={-1}
        >
          <p>{loadError}</p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !loadError && profile && (
        <>
          <p className="auth-subtitle">
            Tu perfil está vinculado a tu cuenta. Tu tutor podrá acompañarte
            desde su cuenta.
          </p>
          <p className="profile-badge">Vinculado</p>
          <GlucoseForm />
        </>
      )}

      {!loading && !loadError && !profile && (
        <>
          <p className="auth-subtitle">
            Pide a tu tutor el código de vinculación y escríbelo aquí.
          </p>
          <form className="auth-form" onSubmit={handleLink} noValidate>
            <div className="auth-field">
              <label className="auth-label" htmlFor="link-code">
                Código de vinculación
              </label>
              <input
                id="link-code"
                name="linkCode"
                className="auth-input"
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="one-time-code"
                autoCapitalize="characters"
                spellCheck={false}
                inputMode="text"
                maxLength={12}
                placeholder="ABCD2345"
                aria-invalid={Boolean(linkError)}
                aria-describedby={
                  linkError ? "link-code-hint link-code-error" : "link-code-hint"
                }
                required
              />
              <p className="auth-hint" id="link-code-hint">
                Escríbelo tal como te lo dio tu tutor. Puedes usar minúsculas,
                espacios o guiones.
              </p>
              {linkError && (
                <p
                  className="auth-message auth-message--error"
                  id="link-code-error"
                  role="alert"
                  ref={linkErrorRef}
                  tabIndex={-1}
                >
                  {linkError}
                </p>
              )}
            </div>
            <div className="auth-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={linking}
              >
                {linking ? "Vinculando…" : "Vincular perfil"}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
