import MealsPanel from "./MealsPanel.jsx";
import ProfilesPanel from "./ProfilesPanel.jsx";

export default function Dashboard({ user, onLogout }) {
  const name = user?.displayName || user?.username || "Usuario";
  const roleLabel =
    user?.role === "tutor"
      ? "Tutor/a"
      : user?.role === "nino"
        ? "Niño/a"
        : "No reconocido";

  return (
    <div className="dashboard">
      <section className="auth-card" aria-labelledby="dash-title">
        <p className="eyebrow">Sesión iniciada</p>
        <h1 id="dash-title" className="auth-title" tabIndex={-1}>
          Hola, {name}
        </h1>
        <p className="auth-subtitle">Rol: {roleLabel}</p>
        <div className="auth-actions">
          <button type="button" className="btn btn--primary" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      </section>

      <ProfilesPanel user={user} onLogout={onLogout} />

      {(user?.role === "nino" || user?.role === "tutor") && (
        <MealsPanel user={user} />
      )}
    </div>
  );
}
