import { useState } from "react";
import { api, post, fmtDate } from "../api.js";

export default function MyBookings() {
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");

  const find = async () => {
    setMsg("");
    try {
      const r = await api("/api/bookings?phone=" + encodeURIComponent(phone));
      setRows(r);
      if (!r.length) setMsg("Записей по этому номеру пока нет. Оформите первую выше.");
    } catch (e) { setRows([]); setMsg(e.message); }
  };
  const cancel = async (id) => {
    try { await post(`/api/bookings/${id}/cancel`, { phone }); find(); } catch (e) { setMsg(e.message); }
  };

  return (
    <section id="my"><h2>Мои записи</h2>
      <p className="sub">Введите телефон, указанный при записи. Здесь же можно отменить визит.</p>
      <div className="card">
        <div className="row" style={{ gridTemplateColumns: "1fr auto", alignItems: "end", margin: 0 }}>
          <div><label htmlFor="mphone">Телефон</label><input id="mphone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 900 123-45-67" /></div>
          <button className="btn" onClick={find}>Найти</button>
        </div>
        {msg && <p className="msg err" role="alert">{msg}</p>}
        <div className="list">{rows.map((b) => (
          <div key={b.id} className={"item" + (b.status === "cancelled" ? " off" : "")}>
            <div><b>{b.service}</b><br />{fmtDate(b.date)}, {b.time} · {b.specialist}<br />
              <span className="tag">{b.status === "cancelled" ? "Отменена" : "Активна"}</span></div>
            {b.status === "active" && <button className="btn ghost" onClick={() => cancel(b.id)}>Отменить</button>}
          </div>))}</div>
      </div></section>
  );
}
