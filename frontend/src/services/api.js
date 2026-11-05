
const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  // VITE_ variables are baked in at build time; set it before `vite build`.
  throw new Error(
    "VITE_API_URL is not set. Example: https://your-api.example.com/api"
  );
}

export async function apiRequest(path, options = {}) {
  const { token, headers, ...rest } = options;

  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}
