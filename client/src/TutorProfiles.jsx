import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";
import GlucoseForm from "./GlucoseForm.jsx";

function formatExpiry(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function TutorProfiles() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [nickname, setNickname] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [pending, setPending] = useState(null);
  const createErrorRef = useRef(null);
  const loadErrorRef = useRef(null);

  useEffect(() => {
    if (createError) {
      createErrorRef.current?.focus();
    }
  }, [createError]);

  useEffect(() => {
    if (!loading && loadError) {
      loadErrorRef.current?.focus();
    }
  }, [loading, loadError]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setLoadError("");

    apiFetch("/api/profiles/children")
      .then((data) => {
        if (!active) {
          return;
        }

        const loadedProfiles = Array.isArray(data.profiles)
          ? data.profiles
          : [];
        setProfiles(loadedProfiles);
        setPending((current) => {
          if (
            current &&
            loadedProfiles.some((profile) => profile.id === current.profile.id)
          ) {
            return null;
          }

          return current;
        });
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error.message || "No se pudieron cargar los perfiles infantiles",
          );
        }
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

  async function handleCreate(event) {
    event.preventDefault();
    const trimmedNickname = nickname.trim();

    if (trimmedNickname.length === 0) {
      setCreateError("Escribe un apodo para el perfil.");
      return;
    }

    setCreating(true);
    setCreateError("");

    try {
      const data = await apiFetch("/api/profiles/children", {
        method: "POST",
        body: JSON.stringify({ nickname: trimmedNickname }),
      });

      if (!data?.profile || !data?.invitation?.code) {
        throw new Error("La API devolvió una respuesta incompleta");
      }

      setPending({
        profile: data.profile,
        code: data.invitation.code,
        expiresAt: data.invitation.expiresAt,
      });
      setNickname("");
    } catch (error) {
      setCreateError(error.message || "No se pudo crear el perfil");
    } finally {
      setCreating(false);
    }
  }

  const expiryLabel = pending ? formatExpiry(pending.expiresAt) : null;

  return (
    <section
      className="auth-card profile-card"
      aria-labelledby="tutor-profiles-title"
    >
      <p className="eyebrow">Perfiles infantiles</p>
      <h2 id="tutor-profiles-title" className="auth-title">
        Tus niños y niñas
      </h2>
      <p className="auth-subtitle">
        Crea un perfil y comparte el código con el niño o la niña para
        vincularlo a su cuenta.
      </p>

      <form className="auth-form" onSubmit={handleCreate} noValidate>
        <div className="auth-field">
          <label className="auth-label" htmlFor="child-nickname">
            Apodo del perfil
          </label>
          <input
            id="child-nickname"
            name="nickname"
            className="auth-input"
            type="text"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder="Por ejemplo, Lucía…"
            aria-invalid={Boolean(createError)}
            aria-describedby={
              createError ? "child-nickname-error" : undefined
            }
            required
          />
          {createError && (
            <p
              className="auth-message auth-message--error"
              id="child-nickname-error"
              role="alert"
              ref={createErrorRef}
              tabIndex={-1}
            >
              {createError}
            </p>
          )}
        </div>
        <div className="auth-actions">
          <button type="submit" className="btn btn--primary" disabled={creating}>
            {creating ? "Creando…" : "Crear perfil"}
          </button>
        </div>
      </form>

      {pending && (
        <div className="profile-code" role="status" aria-live="polite">
          <p className="profile-code__label">
            Código para {pending.profile.nickname}
          </p>
          <code className="profile-code__value" translate="no">
            {pending.code}
          </code>
          <p className="profile-code__hint">
            Guárdalo: no se volverá a mostrar.
            {expiryLabel ? ` Caduca a las ${expiryLabel}.` : ""}
          </p>
        </div>
      )}

      <div className="profile-section">
        <div className="profile-section-heading">
          <h3 className="profile-section-title" id="linked-profiles-title">
            Perfiles vinculados
          </h3>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
          >
            {loading ? "Actualizando…" : "Actualizar"}
          </button>
        </div>

        {loading && <p role="status">Cargando perfiles…</p>}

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

        {!loading && !loadError && profiles.length === 0 && (
          <p className="profile-empty">
            Todavía no hay perfiles vinculados. Crea uno y comparte el código
            con el niño o la niña.
          </p>
        )}

        {!loading && !loadError && profiles.length > 0 && (
          <ul className="profile-list" aria-labelledby="linked-profiles-title">
            {profiles.map((profile) => (
              <li key={profile.id} className="profile-item">
                <p className="profile-item__name">{profile.nickname}</p>
                <p className="profile-item__status">Vinculado</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!loading && !loadError && profiles.length > 0 && (
        <GlucoseForm profiles={profiles} />
      )}
    </section>
  );
}
