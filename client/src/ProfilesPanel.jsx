import ChildProfile from "./ChildProfile.jsx";
import TutorProfiles from "./TutorProfiles.jsx";

const MAX_ROLE_LENGTH = 40;

function readableRole(role) {
  if (typeof role !== "string") {
    return null;
  }

  const trimmed = role.trim();

  if (trimmed.length === 0) {
    return null;
  }

  return trimmed.slice(0, MAX_ROLE_LENGTH);
}

export default function ProfilesPanel({ user, onLogout }) {
  if (user?.role === "tutor") {
    return <TutorProfiles />;
  }

  if (user?.role === "nino") {
    return <ChildProfile />;
  }

  const role = readableRole(user?.role);

  return (
    <section
      className="auth-card profile-card"
      aria-labelledby="unknown-role-title"
    >
      <p className="eyebrow">Perfiles</p>
      <h2 id="unknown-role-title" className="auth-title">
        No podemos mostrar tus perfiles
      </h2>
      {role ? (
        <p className="auth-subtitle">
          Tu cuenta tiene un rol que esta versión no reconoce:{" "}
          <code className="role-code">{role}</code>. Cierra sesión y avisa al
          equipo de DiaKids para que lo revise.
        </p>
      ) : (
        <p className="auth-subtitle">
          Tu cuenta no tiene un rol reconocible. Cierra sesión y avisa al equipo
          de DiaKids para que lo revise.
        </p>
      )}
      {onLogout && (
        <div className="auth-actions">
          <button type="button" className="btn btn--ghost" onClick={onLogout}>
            Cerrar sesión y salir
          </button>
        </div>
      )}
    </section>
  );
}
