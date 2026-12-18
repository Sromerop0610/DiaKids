import { useEffect, useId, useRef, useState } from "react";
import { apiFetch } from "./api.js";

// La unidad acordada para el proyecto es mg/dL (la habitual en España).
const units = [
  { value: "mg/dL", label: "mg/dL (miligramos por decilitro)" },
];

const defaultUnit = units[0].value;

function currentLocalDateTime() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);

  return local.toISOString().slice(0, 16);
}

function parseValue(rawValue) {
  const trimmed = rawValue.trim();

  if (trimmed === "") {
    return { error: "Escribe el valor de la glucosa." };
  }

  const value = Number(trimmed);

  if (!Number.isFinite(value) || value <= 0) {
    return { error: "El valor debe ser un número mayor que cero." };
  }

  return { value };
}

function describeError(error) {
  if (error?.status === 404 && error?.code === "PROFILE_NOT_FOUND") {
    return "El perfil no está disponible o no tienes permiso para registrar lecturas en él.";
  }

  if (error?.status === 403) {
    return "No tienes permiso para guardar lecturas de glucosa.";
  }

  if (error?.status === 400 && error?.code === "INVALID_GLUCOSE_RECORD") {
    return (
      error.message || "Revisa el valor, la unidad y la fecha de la lectura."
    );
  }

  if (error?.status === 0) {
    return "No se ha podido conectar con la API. Inténtalo de nuevo.";
  }

  return error?.message || "No se pudo guardar la lectura.";
}

export default function GlucoseForm({ profiles }) {
  const allowsProfileChoice = Array.isArray(profiles);
  const titleId = useId();
  const profileFieldId = useId();
  const valueId = useId();
  const valueHintId = useId();
  const unitId = useId();
  const measuredAtId = useId();
  const measuredAtHintId = useId();
  const errorRef = useRef(null);

  const [selectedProfileId, setSelectedProfileId] = useState(
    allowsProfileChoice ? (profiles[0]?.id ?? "") : "",
  );
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState(defaultUnit);
  const [measuredAt, setMeasuredAt] = useState(currentLocalDateTime);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  const profileId =
    allowsProfileChoice &&
    !profiles.some((profile) => profile.id === selectedProfileId)
      ? (profiles[0]?.id ?? "")
      : selectedProfileId;

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) {
      return;
    }

    const parsedValue = parseValue(value);

    if (parsedValue.error) {
      setError(parsedValue.error);
      setSuccess("");
      return;
    }

    if (!units.some((option) => option.value === unit)) {
      setError("Elige una unidad válida.");
      setSuccess("");
      return;
    }

    if (!measuredAt) {
      setError("Indica la fecha y la hora de la lectura.");
      setSuccess("");
      return;
    }

    const measuredDate = new Date(measuredAt);

    if (Number.isNaN(measuredDate.getTime())) {
      setError("La fecha y la hora no son válidas.");
      setSuccess("");
      return;
    }

    if (allowsProfileChoice && !profileId) {
      setError("Elige el perfil del niño o la niña.");
      setSuccess("");
      return;
    }

    const body = {
      value: parsedValue.value,
      unit,
      measuredAt: measuredDate.toISOString(),
    };

    if (allowsProfileChoice) {
      body.childProfileId = profileId;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await apiFetch("/api/glucose", {
        method: "POST",
        body: JSON.stringify(body),
      });

      if (!data?.record) {
        throw new Error("La API devolvió una respuesta incompleta");
      }

      setSuccess(
        `Lectura de ${data.record.value} ${data.record.unit} guardada correctamente.`,
      );
      setValue("");
      setUnit(defaultUnit);
      setMeasuredAt(currentLocalDateTime());
    } catch (requestError) {
      setError(describeError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="profile-section" aria-labelledby={titleId}>
      <div className="profile-section-heading">
        <h3 className="profile-section-title" id={titleId}>
          Registrar una lectura de glucosa
        </h3>
      </div>
      <p className="auth-subtitle">
        Apunta lo que marca el glucómetro para llevar un seguimiento.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {allowsProfileChoice && (
          <>
            <label className="auth-label" htmlFor={profileFieldId}>
              Perfil
            </label>
            <select
              id={profileFieldId}
              name="childProfileId"
              className="auth-input"
              value={profileId}
              onChange={(event) => setSelectedProfileId(event.target.value)}
              required
            >
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.nickname}
                </option>
              ))}
            </select>
          </>
        )}

        <label className="auth-label" htmlFor={valueId}>
          Valor
        </label>
        <input
          id={valueId}
          name="value"
          className="auth-input"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-describedby={valueHintId}
          placeholder="Por ejemplo, 120"
          required
        />
        <p className="auth-hint" id={valueHintId}>
          Escribe solo el número, sin la unidad.
        </p>

        <label className="auth-label" htmlFor={unitId}>
          Unidad
        </label>
        <select
          id={unitId}
          name="unit"
          className="auth-input"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          required
        >
          {units.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label className="auth-label" htmlFor={measuredAtId}>
          Fecha y hora de la lectura
        </label>
        <input
          id={measuredAtId}
          name="measuredAt"
          className="auth-input"
          type="datetime-local"
          value={measuredAt}
          onChange={(event) => setMeasuredAt(event.target.value)}
          aria-describedby={measuredAtHintId}
          required
        />
        <p className="auth-hint" id={measuredAtHintId}>
          Se guardará con la zona horaria de este dispositivo.
        </p>

        {error && (
          <p
            className="auth-message auth-message--error"
            role="alert"
            ref={errorRef}
            tabIndex={-1}
          >
            {error}
          </p>
        )}

        {success && (
          <p
            className="auth-message auth-message--success"
            role="status"
            aria-live="polite"
          >
            {success}
          </p>
        )}

        <div className="auth-actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar lectura"}
          </button>
        </div>
      </form>
    </section>
  );
}
