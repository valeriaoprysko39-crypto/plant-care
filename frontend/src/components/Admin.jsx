import { useState } from "react";
import { api, post } from "../api.js";

export default function Admin() {
  const [token, setToken] = useState("");
  const [ok, setOk] = useState(false);
  const [rows, setRows] = useState([]);
  const [team, setTeam] = useState([]);
  const [slot, setSlot] = useState({ specialist_id: 1, date: "", time: "10:00" });
  const [msg, setMsg] = useState("");
  const H = { "X-Admin-Token": token };

  const load = async () => setRows(await api("/api/admin/bookings", { headers: H }));
  const login = async () => {
    try { await load(); setTeam(await api("/api/specialists")); setOk(true); setMsg(""); } catch (e) { setMsg(e.message); }
  };
  const add = async () => {
    try { const r = await post("/api/admin/slots", { ...slot, specialist_id: +slot.specialist_id }, H); setMsg(r.message); }
    catch (e) { setMsg(e.message); }
  };
  const cancel = async (id) => {
    try { await post(`/api/admin/bookings/${id}/cancel`, {}, H); load(); } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="wrap">
      <header><a className="logo" href="#">Зелёный уход</a><nav><a href="#">На сайт</a></nav></header>
      <section><h2>Рабочее место администратора</h2>
        {!ok ? (
          <div className="card"><label htmlFor="token">Пароль администратора</label>
            <div className="row" style={{ gridTemplateColumns: "1fr auto", margin: 0 }}>
              <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Учебный пароль: admin123" />
              <button className="btn" onClick={login}>Войти</button></div>
            {msg && <p className="msg err" role="alert">{msg}</p>}</div>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 20 }}><h3 style={{ marginBottom: 14 }}>Добавить время</h3>
              <div className="row" style={{ gridTemplateColumns: "repeat(3,1fr) auto", alignItems: "end", margin: 0 }}>
                <div><label htmlFor="sp">Специалист</label>
                  <select id="sp" value={slot.specialist_id} onChange={(e) => setSlot({ ...slot, specialist_id: e.target.value })}>
                    {team.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label htmlFor="sd">Дата</label><input id="sd" type="date" value={slot.date} onChange={(e) => setSlot({ ...slot, date: e.target.value })} /></div>
                <div><label htmlFor="st">Время</label><input id="st" type="time" value={slot.time} onChange={(e) => setSlot({ ...slot, time: e.target.value })} /></div>
                <button className="btn" onClick={add}>Добавить</button></div>
              {msg && <p className="msg" role="alert">{msg}</p>}</div>
            <div className="card"><h3 style={{ marginBottom: 14 }}>Все записи</h3>
              <div className="scroll"><table><thead><tr><th>№</th><th>Клиент</th><th>Телефон</th><th>Услуга</th><th>Когда</th><th>Специалист</th><th>Адрес</th><th>Статус</th><th></th></tr></thead>
                <tbody>{rows.map((b) => (
                  <tr key={b.id}><td>{b.id}</td><td>{b.client}</td><td>{b.phone}</td><td>{b.service}</td><td>{b.date} {b.time}</td><td>{b.specialist}</td><td>{b.address}</td>
                    <td>{b.status === "active" ? "Активна" : "Отменена"}</td>
                    <td>{b.status === "active" && <button className="btn ghost" onClick={() => cancel(b.id)}>Отменить</button>}</td></tr>))}</tbody></table></div>
              {!rows.length && <p className="empty">Записей пока нет. Они появятся, когда клиенты запишутся на сайте.</p>}</div>
          </>
        )}</section></div>
  );
}
