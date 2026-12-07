import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Team() {
  const [team, setTeam] = useState([]);
  useEffect(() => { api("/api/specialists").then(setTeam).catch(() => {}); }, []);
  return (
    <section id="team"><h2>Команда</h2><p className="sub">Специалисты, которые приедут к вам.</p>
      <div className="team">{team.map((p) => (
        <div className="person" key={p.id}><i>{p.name[0]}</i><b>{p.name}</b><span>{p.role}</span></div>))}</div></section>
  );
}
