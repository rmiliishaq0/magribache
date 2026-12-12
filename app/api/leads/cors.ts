const localOrigins = new Set([
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://192.168.1.2:5500",
]);

export function getCorsHeaders(req: Request, scope: "website" | "crm") {
  const headers = new Headers({ Vary: "Origin" });
  const origin = req.headers.get("origin");
  if (!origin) return headers;

  const allowed = scope === "website"
    ? origin === process.env.LANDING_PAGE_ORIGIN ||
      (process.env.NODE_ENV === "development" && localOrigins.has(origin))
    : localOrigins.has(origin);

  if (allowed) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers",
      scope === "website" ? "Content-Type" : "Content-Type, Authorization"
    );
  }
  return headers;
}
