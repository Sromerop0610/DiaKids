export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("diakids_token");
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const msg = data?.message || "Error en la petición";
    throw new Error(msg);
  }
  return data;
}
