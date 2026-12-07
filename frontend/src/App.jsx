import { useEffect, useState } from "react";
import Hero from "./components/Hero.jsx";
import Booking from "./components/Booking.jsx";
import MyBookings from "./components/MyBookings.jsx";
import Team from "./components/Team.jsx";
import Admin from "./components/Admin.jsx";
import { Steps, Faq, Footer } from "./components/Sections.jsx";

export default function App() {
  // Простая маршрутизация по хэшу: #admin открывает рабочее место администратора
  const [admin, setAdmin] = useState(location.hash === "#admin");
  useEffect(() => {
    const f = () => setAdmin(location.hash === "#admin");
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  if (admin) return <Admin />;
  return (
    <>
      <Hero />
      <div className="wrap"><main><Steps /><Booking /><MyBookings /><Team /><Faq /></main></div>
      <Footer />
    </>
  );
}
