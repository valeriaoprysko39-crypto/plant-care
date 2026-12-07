import { useEffect, useState } from "react";
import { api, post, isoDay } from "../api.js";

export default function Booking() {
  const [services, setServices] = useState([]);
  const [team, setTeam] = useState([]);
  const [service, setService] = useState(null);
  const [slot, setSlot] = useState(null);
  const [date, setDate] = useState(isoDay(1));
  const [spec, setSpec] = useState("");
  const [slots, setSlots] = useState(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    Promise.all([api("/api/services"), api("/api/specialists")])
      .then(([a, b]) => { setServices(a); setTeam(b); }).catch((e) => setMsg(e.message));
  }, []);

  const loadSlots = () => {
    setSlot(null);
    if (!date) return setSlots([]);
    api(`/api/slots?date=${date}${spec ? `&specialist_id=${spec}` : ""}`)
      .then(setSlots).catch((e) => { setSlots([]); setMsg(e.message); });
  };
  useEffect(loadSlots, [date, spec]);

  const submit = async () => {
    if (!service) return setMsg("Выберите услугу.");
    if (!slot) return setMsg("Выберите время.");
    try {
      const r = await post("/api/bookings", { ...form, service_id: service, slot_id: slot });
      setDone(r.id);
    } catch (e) { setMsg(e.message); loadSlots(); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (done) return (
    <section id="booking"><div className="card"><div className="ok">
      <h3>Вы записаны</h3>
      <p>Номер записи: <b>{done}</b>. Специалист приедет в выбранное время. Отменить визит можно в разделе «Мои записи».</p>
      <a className="btn" href="#my">Мои записи</a></div></div></section>
  );

  return (
    <section id="booking"><h2>Онлайн-запись</h2>
      <p className="sub">Выберите услугу, дату и время. Занятые окна отмечены зачёркнутым.</p>
      <div className="card">
        <h3 style={{ marginBottom: 14 }}>1. Услуга</h3>
        <div className="services">{services.map((s) => (
          <button key={s.id} className="svc" aria-pressed={service === s.id} onClick={() => setService(s.id)}>
            <b>{s.title}</b><small>{s.description}</small><span className="price">{s.price} ₽ · {s.duration} мин</span></button>))}</div>
        <h3 style={{ marginBottom: 14 }}>2. Дата и время</h3>
        <div className="row">
          <div><label htmlFor="date">Дата</label><input id="date" type="date" min={isoDay(1)} value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><label htmlFor="spec">Специалист</label>
            <select id="spec" value={spec} onChange={(e) => setSpec(e.target.value)}>
              <option value="">Любой</option>{team.map((p) => <option key={p.id} value={p.id}>{p.name}, {p.role}</option>)}</select></div>
        </div>
        <div className="slots" aria-live="polite">
          {slots && !slots.length && <p className="empty">На эту дату окон нет. Выберите другой день или специалиста.</p>}
          {(slots || []).map((s) => (
            <button key={s.id} className="slot" disabled={s.is_booked} aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>
              {s.time}<small>{s.specialist}</small></button>))}
        </div>
        <h3 style={{ marginBottom: 14 }}>3. Ваши данные</h3>
        <div className="row">
          <div><label htmlFor="name">Имя</label><input id="name" value={form.name} onChange={set("name")} placeholder="Мария" /></div>
          <div><label htmlFor="phone">Телефон</label><input id="phone" type="tel" value={form.phone} onChange={set("phone")} placeholder="+7 900 123-45-67" /></div>
        </div>
        <div style={{ marginBottom: 20 }}><label htmlFor="address">Адрес визита</label>
          <input id="address" value={form.address} onChange={set("address")} placeholder="Улица, дом, квартира" /></div>
        <button className="btn" onClick={submit}>Записаться</button>
        {msg && <p className="msg err" role="alert">{msg}</p>}
      </div></section>
  );
}
