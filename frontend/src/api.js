// Общие функции для запросов к FastAPI
export async function api(url, opt = {}) {
  let r;
  try { r = await fetch(url, opt); } catch { throw new Error("Нет связи с сервером. Запущен ли uvicorn?"); }
  let d = null;
  try { d = await r.json(); } catch {}
  if (!r.ok) throw new Error((d && typeof d.detail === "string" && d.detail) || "Проверьте введённые данные");
  return d;
}
export const post = (url, body, headers = {}) =>
  api(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
export const fmtDate = (d) => new Date(d + "T00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long", weekday: "short" });
export const isoDay = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
