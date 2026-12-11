import ProfilesPanel from "./ProfilesPanel.jsx";

export default function Dashboard({ user, onLogout }) {
  const name = user?.displayName || user?.username || "Usuario";
  const roleLabel = user?.role === "tutor" ? "Tutor/a" : user?.role === "nino" ? "Niño/a" : user?.role || "";

  return (
    <div className="dashboard">
      <section className="auth-card" aria-labelledby="dash-title">
        <p className="eyebrow">Sesión iniciada</p>
        <h2 id="dash-title" className="auth-title">Hola, {name}</h2>
        <p className="auth-subtitle">Rol: {roleLabel}</p>
        <div className="auth-actions">
          <button type="button" className="btn btn--primary" onClick={onLogout}>
            Cerrar sesión
          </button>
        </div>
      </section>

      <ProfilesPanel user={user} />
    </div>
  );
}
