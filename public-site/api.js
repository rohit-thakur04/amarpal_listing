/* =====================================================================
   API CONFIG: the ONLY place to change when the API moves.
   Put your Render (or Railway) API address below, without a trailing "/".
   On your own computer (localhost) the local API is used automatically.
   ===================================================================== */
const API_BASE_URL = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:4000"
  : "https://amarpal-api.onrender.com";

/* ---------- fetch helpers ---------- */
(function () {
  // Free hosting can take ~50 s to wake up, so be patient and retry once.
  async function request(path, { method = "GET", body, timeout = 45000, retries = 1, keepalive = false } = {}) {
    for (let attempt = 0; ; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeout);
      try {
        const res = await fetch(API_BASE_URL + "/api" + path, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
          signal: ctrl.signal,
          keepalive,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          const err = new Error((data && data.message) || "Request failed");
          err.status = res.status;
          throw err;
        }
        return data;
      } catch (err) {
        if (attempt >= retries || (err.status && err.status < 500)) throw err;
        await new Promise((r) => setTimeout(r, 1500));
      } finally {
        clearTimeout(timer);
      }
    }
  }

  window.SiteAPI = {
    baseUrl: API_BASE_URL,
    getProjects: (status) => request("/projects" + (status ? "?status=" + encodeURIComponent(status) : "")),
    getFeatured: () => request("/projects/featured"),
    getProject: (slug) => request("/projects/" + encodeURIComponent(slug)),
    getSettings: () => request("/settings"),
    sendEnquiry: (data) => request("/enquiries", { method: "POST", body: data, retries: 0, timeout: 20000, keepalive: true }),
  };
})();
