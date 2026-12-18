import { useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";
import {
  PORTIONS_MAX,
  PORTIONS_MIN,
  buildMealPayload,
  calculateLineCarbs,
  calculateTotalCarbs,
  formatCarbs,
  formatPortions,
  groupFoodsByCategory,
  parsePortions,
  roundCarbs,
} from "./mealForm.js";

const PORTIONS_ERROR =
  "Indica entre 0,25 y 20 porciones, con un máximo de 2 decimales.";

export default function MealsPanel({ user }) {
  const isChild = user?.role === "nino";
  const isTutor = user?.role === "tutor";
  const [profile, setProfile] = useState(null);
  const [childrenProfiles, setChildrenProfiles] = useState([]);
  const [selectedChildProfileId, setSelectedChildProfileId] = useState("");
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState("");
  const [contextReloadKey, setContextReloadKey] = useState(0);
  const [foods, setFoods] = useState([]);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [foodsError, setFoodsError] = useState("");
  const [foodsReloadKey, setFoodsReloadKey] = useState(0);
  const [selectedItems, setSelectedItems] = useState([]);
  const [itemErrors, setItemErrors] = useState({});
  const [confirmError, setConfirmError] = useState("");
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const contextErrorRef = useRef(null);
  const foodsErrorRef = useRef(null);
  const confirmErrorRef = useRef(null);
  const successRef = useRef(null);
  const itemInputRefs = useRef(new Map());

  useEffect(() => {
    if (!isChild && !isTutor) {
      return undefined;
    }

    let active = true;

    setContextLoading(true);
    setContextError("");

    const request = isChild
      ? apiFetch("/api/profiles/me")
          .then((data) => ({ profile: data?.profile ?? null }))
          .catch((error) => {
            if (error.status === 404) {
              return { profile: null };
            }

            throw error;
          })
      : apiFetch("/api/profiles/children").then((data) => ({
          profiles: Array.isArray(data?.profiles) ? data.profiles : [],
        }));

    request
      .then((result) => {
        if (!active) {
          return;
        }

        if (isChild) {
          setProfile(result.profile);
          return;
        }

        setChildrenProfiles(result.profiles);
        setSelectedChildProfileId((current) => {
          if (
            current &&
            result.profiles.some((profileItem) => profileItem.id === current)
          ) {
            return current;
          }

          return result.profiles.length === 1 ? result.profiles[0].id : "";
        });
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        setContextError(
          error.message ||
            (isChild
              ? "No se pudo consultar tu perfil"
              : "No se pudieron cargar los perfiles infantiles"),
        );
      })
      .finally(() => {
        if (active) {
          setContextLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isChild, isTutor, contextReloadKey]);

  useEffect(() => {
    if (!isChild && !isTutor) {
      return undefined;
    }

    let active = true;

    setFoodsLoading(true);
    setFoodsError("");

    apiFetch("/api/foods")
      .then((data) => {
        if (active) {
          setFoods(Array.isArray(data?.foods) ? data.foods : []);
        }
      })
      .catch((error) => {
        if (active) {
          setFoodsError(error.message || "No se pudieron cargar los alimentos");
        }
      })
      .finally(() => {
        if (active) {
          setFoodsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isChild, isTutor, foodsReloadKey]);

  useEffect(() => {
    if (!contextLoading && contextError) {
      contextErrorRef.current?.focus();
    }
  }, [contextLoading, contextError]);

  useEffect(() => {
    if (!foodsLoading && foodsError) {
      foodsErrorRef.current?.focus();
    }
  }, [foodsLoading, foodsError]);

  useEffect(() => {
    if (confirmError && Object.keys(itemErrors).length === 0) {
      confirmErrorRef.current?.focus();
    }
  }, [confirmError, itemErrors]);

  useEffect(() => {
    if (success) {
      successRef.current?.focus();
    }
  }, [success]);

  useEffect(() => {
    const firstInvalidId = Object.keys(itemErrors)[0];

    if (firstInvalidId) {
      itemInputRefs.current.get(firstInvalidId)?.focus();
    }
  }, [itemErrors]);

  function clearItemError(foodId) {
    setItemErrors((current) => {
      if (!(foodId in current)) {
        return current;
      }

      const next = { ...current };
      delete next[foodId];
      return next;
    });
  }

  function handleChildChange(event) {
    const nextChildProfileId = event.target.value;

    if (nextChildProfileId === selectedChildProfileId) {
      return;
    }

    setSelectedChildProfileId(nextChildProfileId);
    setSelectedItems([]);
    setItemErrors({});
    setConfirmError("");
    setSuccess(null);
  }

  function handleAdd(food) {
    setSelectedItems((items) => {
      if (items.some((item) => item.food.id === food.id)) {
        return items;
      }

      return [...items, { food, portionsInput: "1" }];
    });
    setSuccess(null);
    setConfirmError("");
    clearItemError(food.id);
  }

  function handleRemove(foodId) {
    setSelectedItems((items) =>
      items.filter((item) => item.food.id !== foodId),
    );
    setSuccess(null);
    setConfirmError("");
    clearItemError(foodId);
  }

  function handlePortionChange(foodId, value) {
    setSelectedItems((items) =>
      items.map((item) =>
        item.food.id === foodId ? { ...item, portionsInput: value } : item,
      ),
    );
    setSuccess(null);
    setConfirmError("");
    clearItemError(foodId);
  }

  function adjustPortions(foodId, delta) {
    setSelectedItems((items) =>
      items.map((item) => {
        if (item.food.id !== foodId) {
          return item;
        }

        const parsed = parsePortions(item.portionsInput);
        const base = parsed === null ? 1 : parsed;
        const next = roundCarbs(
          Math.min(PORTIONS_MAX, Math.max(PORTIONS_MIN, base + delta)),
        );

        return { ...item, portionsInput: formatPortions(next) };
      }),
    );
    setSuccess(null);
    setConfirmError("");
    clearItemError(foodId);
  }

  async function handleConfirm(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setSuccess(null);

    if (isTutor && selectedChildProfileId.length === 0) {
      setConfirmError("Elige primero a qué menor quieres registrar la comida.");
      return;
    }

    if (selectedItems.length === 0) {
      setConfirmError("Añade al menos un alimento antes de confirmar la comida.");
      return;
    }

    const errors = {};
    const preparedItems = [];

    for (const item of selectedItems) {
      const portions = parsePortions(item.portionsInput);

      if (portions === null) {
        errors[item.food.id] = PORTIONS_ERROR;
      } else {
        preparedItems.push({ food: item.food, portions });
      }
    }

    if (Object.keys(errors).length > 0) {
      setItemErrors(errors);
      setConfirmError("Revisa las porciones marcadas antes de confirmar.");
      return;
    }

    setItemErrors({});
    setConfirmError("");
    setSubmitting(true);

    try {
      const payload = buildMealPayload({
        selectedItems: preparedItems,
        eatenAt: new Date().toISOString(),
        childProfileId: isTutor ? selectedChildProfileId : undefined,
      });
      const data = await apiFetch("/api/meals", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!data?.meal) {
        throw new Error("La API devolvió una respuesta incompleta");
      }

      setSuccess(data.meal);
      setSelectedItems([]);
    } catch (error) {
      setConfirmError(
        error.message || "No se pudo guardar la comida. Inténtalo de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!isChild && !isTutor) {
    return null;
  }

  const contextReady = isChild
    ? !contextLoading && !contextError && Boolean(profile)
    : !contextLoading && !contextError && childrenProfiles.length > 0;
  const selectedIds = new Set(selectedItems.map((item) => item.food.id));
  const groups = groupFoodsByCategory(foods);
  const parsedItems = selectedItems.map((item) => ({
    ...item,
    portions: parsePortions(item.portionsInput),
  }));
  const hasInvalidPortions = parsedItems.some(
    (item) => item.portions === null,
  );
  const totalCarbs =
    !hasInvalidPortions && parsedItems.length > 0
      ? calculateTotalCarbs(parsedItems)
      : null;

  return (
    <section className="auth-card meal-card" aria-labelledby="meals-title">
      <p className="eyebrow">Comidas</p>
      <h2 id="meals-title" className="auth-title">
        Registrar una comida
      </h2>
      <p className="auth-subtitle">
        Elige los alimentos, ajusta las porciones y revisa el resumen antes de
        confirmar.
      </p>

      {isChild && (
        <>
          {contextLoading && <p role="status">Cargando tu perfil…</p>}

          {!contextLoading && contextError && (
            <div
              className="auth-message auth-message--error"
              role="alert"
              ref={contextErrorRef}
              tabIndex={-1}
            >
              <p>{contextError}</p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setContextReloadKey((key) => key + 1)}
              >
                Reintentar
              </button>
            </div>
          )}

          {!contextLoading && !contextError && !profile && (
            <div className="profile-empty meal-profile-empty">
              <p>
                Para registrar una comida necesitas vincular tu perfil con el
                código de tu tutor.
              </p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setContextReloadKey((key) => key + 1)}
              >
                Ya está vinculado, actualizar
              </button>
            </div>
          )}
        </>
      )}

      {isTutor && (
        <div className="meal-child-picker">
          {contextLoading && (
            <p role="status">Cargando perfiles infantiles…</p>
          )}

          {!contextLoading && contextError && (
            <div
              className="auth-message auth-message--error"
              role="alert"
              ref={contextErrorRef}
              tabIndex={-1}
            >
              <p>{contextError}</p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setContextReloadKey((key) => key + 1)}
              >
                Reintentar
              </button>
            </div>
          )}

          {!contextLoading &&
            !contextError &&
            childrenProfiles.length === 0 && (
              <div className="profile-empty meal-profile-empty">
                <p>
                  Todavía no tienes ningún menor vinculado. Crea un perfil y
                  compártelo con el niño o la niña para poder registrar
                  comidas.
                </p>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setContextReloadKey((key) => key + 1)}
                >
                  Actualizar
                </button>
              </div>
            )}

          {!contextLoading &&
            !contextError &&
            childrenProfiles.length > 0 && (
              <div className="auth-field meal-child-field">
                <label className="auth-label" htmlFor="meal-child-profile">
                  ¿Para quién es la comida?
                </label>
                <select
                  id="meal-child-profile"
                  name="meal-child-profile"
                  className="auth-input meal-child-select"
                  value={selectedChildProfileId}
                  onChange={handleChildChange}
                  disabled={submitting}
                >
                  <option value="">Elige a quién registrar la comida</option>
                  {childrenProfiles.map((childProfile) => (
                    <option key={childProfile.id} value={childProfile.id}>
                      {childProfile.nickname}
                    </option>
                  ))}
                </select>
                <p className="auth-hint">
                  Si cambias de menor se vaciará la selección.
                </p>
              </div>
            )}
        </div>
      )}

      {contextReady && foodsLoading && <p role="status">Cargando alimentos…</p>}

      {contextReady && !foodsLoading && foodsError && (
        <div
          className="auth-message auth-message--error"
          role="alert"
          ref={foodsErrorRef}
          tabIndex={-1}
        >
          <p>{foodsError}</p>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setFoodsReloadKey((key) => key + 1)}
          >
            Reintentar
          </button>
        </div>
      )}

      {contextReady &&
        !foodsLoading &&
        !foodsError &&
        foods.length === 0 && (
          <div className="profile-empty meal-empty-catalog">
            <p>
              No hay alimentos disponibles en el catálogo. Vuelve a intentarlo
              en unos momentos.
            </p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setFoodsReloadKey((key) => key + 1)}
            >
              Reintentar
            </button>
          </div>
        )}

      {contextReady &&
        !foodsLoading &&
        !foodsError &&
        foods.length > 0 && (
          <>
            {success && (
              <div
                className="auth-message auth-message--success meal-success"
                role="status"
                aria-live="polite"
                ref={successRef}
                tabIndex={-1}
              >
                <p>
                  Comida guardada: {formatCarbs(success.totalCarbs)} g de
                  hidratos.
                </p>
              </div>
            )}

            <div className="meal-layout">
              <div className="meal-catalog">
                {groups.map((group) => (
                  <section
                    key={group.id}
                    className="meal-category"
                    aria-labelledby={`meal-category-${group.id}`}
                  >
                    <h3
                      id={`meal-category-${group.id}`}
                      className="meal-category__title"
                    >
                      {group.label}
                    </h3>
                    <ul
                      className="meal-foods"
                      aria-labelledby={`meal-category-${group.id}`}
                    >
                      {group.foods.map((food) => {
                        const isSelected = selectedIds.has(food.id);

                        return (
                          <li key={food.id} className="meal-food">
                            <div className="meal-food__info">
                              <p className="meal-food__name">{food.name}</p>
                              <p className="meal-food__portion">
                                {food.portionLabel}
                              </p>
                              <p className="meal-food__carbs">
                                {formatCarbs(food.carbsPerPortion)} g de
                                hidratos por porción
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn btn--ghost meal-food__add"
                              onClick={() => handleAdd(food)}
                              disabled={isSelected || submitting}
                              aria-label={
                                isSelected
                                  ? `${food.name} añadido`
                                  : `Añadir ${food.name}`
                              }
                            >
                              {isSelected ? "Añadido" : "Añadir"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>

              <form
                className="meal-summary"
                aria-labelledby="meal-summary-title"
                onSubmit={handleConfirm}
                noValidate
              >
                <h3 id="meal-summary-title" className="meal-category__title">
                  Resumen
                </h3>
                <p id="meal-portions-hint" className="auth-hint">
                  Escribe entre 0,25 y 20 porciones (máximo 2 decimales).
                </p>

                {parsedItems.length === 0 ? (
                  <p className="profile-empty">
                    Todavía no has añadido alimentos.
                  </p>
                ) : (
                  <ul className="meal-selected">
                    {parsedItems.map((item) => {
                      const error = itemErrors[item.food.id];
                      const lineCarbs =
                        item.portions === null
                          ? null
                          : calculateLineCarbs(item.food, item.portions);
                      const errorId = `portions-${item.food.id}-error`;
                      const inputId = `portions-${item.food.id}`;

                      return (
                        <li key={item.food.id} className="meal-selected-item">
                          <div className="meal-selected-item__head">
                            <p className="meal-selected-item__name">
                              {item.food.name}
                            </p>
                            <button
                              type="button"
                              className="btn btn--ghost meal-remove"
                              onClick={() => handleRemove(item.food.id)}
                              disabled={submitting}
                              aria-label={`Quitar ${item.food.name}`}
                            >
                              Quitar
                            </button>
                          </div>

                          <label className="auth-label" htmlFor={inputId}>
                            Porciones de {item.food.name}
                          </label>
                          <div className="meal-portions">
                            <button
                              type="button"
                              className="btn btn--ghost meal-step"
                              onClick={() =>
                                adjustPortions(item.food.id, -0.25)
                              }
                              disabled={submitting}
                              aria-label={`Quitar 0,25 porciones de ${item.food.name}`}
                            >
                              −
                            </button>
                            <input
                              id={inputId}
                              name={inputId}
                              ref={(node) => {
                                if (node) {
                                  itemInputRefs.current.set(
                                    item.food.id,
                                    node,
                                  );
                                } else {
                                  itemInputRefs.current.delete(item.food.id);
                                }
                              }}
                              className="auth-input meal-portions__input"
                              type="text"
                              inputMode="decimal"
                              value={item.portionsInput}
                              onChange={(event) =>
                                handlePortionChange(
                                  item.food.id,
                                  event.target.value,
                                )
                              }
                              autoComplete="off"
                              spellCheck={false}
                              disabled={submitting}
                              aria-invalid={Boolean(error)}
                              aria-describedby={
                                error
                                  ? `meal-portions-hint ${errorId}`
                                  : "meal-portions-hint"
                              }
                            />
                            <button
                              type="button"
                              className="btn btn--ghost meal-step"
                              onClick={() =>
                                adjustPortions(item.food.id, 0.25)
                              }
                              disabled={submitting}
                              aria-label={`Añadir 0,25 porciones de ${item.food.name}`}
                            >
                              +
                            </button>
                          </div>

                          <p className="meal-selected-item__carbs">
                            {lineCarbs === null
                              ? "Revisa las porciones"
                              : `${formatCarbs(lineCarbs)} g de hidratos`}
                          </p>
                          {error && (
                            <p
                              className="auth-field-error"
                              id={errorId}
                              role="alert"
                            >
                              {error}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <p className="meal-total" aria-live="polite">
                  {hasInvalidPortions ? (
                    "Total: revisa las porciones"
                  ) : (
                    <>
                      Total:{" "}
                      <strong>
                        {formatCarbs(totalCarbs ?? 0)} g de hidratos
                      </strong>
                    </>
                  )}
                </p>

                {confirmError && (
                  <div
                    className="auth-message auth-message--error meal-confirm-error"
                    role="alert"
                    ref={confirmErrorRef}
                    tabIndex={-1}
                  >
                    <p>{confirmError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn--primary meal-confirm"
                  disabled={submitting}
                >
                  {submitting ? "Guardando…" : "Confirmar comida"}
                </button>
              </form>
            </div>
          </>
        )}
    </section>
  );
}
