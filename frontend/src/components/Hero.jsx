import { useEffect, useState } from "react";
import { api, fmtDate, isoDay } from "../api.js";

export default function Hero() {
  const [next, setNext] = useState("загружаем…");
  // Ищем ближайшее свободное окно на ближайшие 7 дней
  useEffect(() => {
    (async () => {
      try {
        for (let i = 1; i <= 7; i++) {
          const free = (await api("/api/slots?date=" + isoDay(i))).find((s) => !s.is_booked);
          if (free) return setNext(`${fmtDate(free.date)}, ${free.time} · ${free.specialist}`);
        }
        setNext("скоро появятся новые");
      } catch { setNext("запустите сервер"); }
    })();
  }, []);
  return (
    <div className="top"><div className="wrap">
      <header>
        <a className="logo" href="#">Зелёный уход</a>
        <nav><a href="#team">Команда</a><a href="#faq">Вопросы</a><a href="#my">Мои записи</a><a href="#admin">Админ</a>
          <a className="nav-cta" href="#booking">Записаться</a></nav>
      </header>
      <div className="hero">
        <div>
          <h1>Ваши растения в руках тех, кто в них разбирается</h1>
          <p>Флористы и агрономы приедут домой или в офис: польют, пересадят, вылечат. Выберите услугу и время за одну минуту.</p>
          <a className="btn cta" href="#booking">Записаться на уход</a>
        </div>
        <div className="art">
          <div className="arch">
            <svg viewBox="0 0 300 340" aria-hidden="true">
              <path d="M150 330V150" stroke="#0e2619" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M150 160C60 150 20 80 40 20c80 0 125 55 110 140Z" fill="#0e2619" />
              <path d="M150 200C240 190 285 120 265 60c-80 0-125 55-115 140Z" fill="#1f4d34" />
              <path d="M150 260C100 255 70 215 80 175c50 0 80 30 70 85Z" fill="#f4cfc6" />
              <path d="M90 320h120l-14-58H104Z" fill="#0e2619" />
            </svg>
          </div>
          <div className="float f1">Ближайшее окно<small>{next}</small></div>
          <div className="float f2">Выезд на дом<small>в день записи или позже</small></div>
        </div>
      </div>
    </div></div>
  );
}
