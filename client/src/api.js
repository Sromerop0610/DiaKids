export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("diakids_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;

  try {
    res = await fetch(path, { ...options, headers });
  } catch {
    const error = new Error("No se ha podido conectar con la API");
    error.status = 0;
    throw error;
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (res.status === 401 && token) {
    localStorage.removeItem("diakids_token");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("diakids:unauthorized"));
    }
  }

  if (!res.ok) {
    const isServerError = res.status >= 500;
    const error = new Error(
      isServerError
        ? "No se ha podido completar la operación. Inténtalo de nuevo."
        : data?.message || "Error en la petición",
    );
    error.status = res.status;
    if (typeof data?.code === "string") {
      error.code = data.code;
    }
    throw error;
  }
  return data;
}
