import React, { useEffect, useMemo, useRef, useState } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { NOMS, COUL, fr, moisAnnee, reperes } from "./lib.js";

// Nombre qui « compte » jusqu'à sa valeur quand il apparaît
export function useCompteur(cible, duree = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let debut = null, id;
    const pas = (t) => {
      if (debut === null) debut = t;
      const p = Math.min(1, (t - debut) / duree);
      setV(cible * (1 - (1 - p) ** 3));
      if (p < 1) id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [cible, duree]);
  return v;
}

export function Kpi({ valeur, format = (x) => fr(x, 1), titre, detail, onClick }) {
  const v = useCompteur(valeur);
  return (
    <button className={"kpi" + (onClick ? " cliquable" : "")} onClick={onClick} type="button">
      <div className="kpi-valeur">{format(v)}</div>
      <div className="kpi-titre">{titre}</div>
      {detail && <div className="kpi-detail">{detail}</div>}
    </button>
  );
}

export function Question({ numero, titre, children }) {
  return (
    <div className="question">
      <span className="numero">{numero}</span>
      <div>
        <p className="surtitre">La question</p>
        <h2>{titre}</h2>
        {children && <p className="intro">{children}</p>}
      </div>
    </div>
  );
}

export function Interpretation({ titre = "Ce qu’on en conclut", children }) {
  return (
    <div className="interp">
      <div className="interp-titre">💡 {titre}</div>
      <div>{children}</div>
    </div>
  );
}

export function Carte({ titre, sous, children, large, accent }) {
  return (
    <section className={"carte" + (large ? " large" : "") + (accent ? " accent" : "")}>
      {titre && <h3>{titre}</h3>}
      {sous && <p className="sous">{sous}</p>}
      {children}
    </section>
  );
}

export function Puces({ options, valeur, onChange, couleurs }) {
  return (
    <div className="puces">
      {options.map((o, i) => {
        const [id, nom] = Array.isArray(o) ? o : [o, o];
        const actif = Array.isArray(valeur) ? valeur.includes(id) : valeur === id;
        return (
          <button key={id} type="button" className={"puce" + (actif ? " actif" : "")}
            style={actif && couleurs ? { background: couleurs[i], borderColor: couleurs[i] } : null}
            onClick={() => onChange(id)}>{nom}</button>
        );
      })}
    </div>
  );
}

export function Curseur({ label, valeur, min, max, pas = 1, onChange, format = (x) => x }) {
  return (
    <label className="curseur">
      <span>{label} <b>{format(valeur)}</b></span>
      <input type="range" min={min} max={max} step={pas} value={valeur} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

export function Tableau({ lignes, decimales = 2, mettre = () => false, colonnes }) {
  if (!lignes?.length) return null;
  const cols = colonnes || Object.keys(lignes[0]);
  return (
    <div className="tableau">
      <table>
        <thead><tr>{cols.map((c) => <th key={c}>{c === "index" ? "" : c}</th>)}</tr></thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i} className={mettre(l) ? "fort" : ""}>
              {cols.map((c) => <td key={c}>{typeof l[c] === "boolean" ? (l[c] ? "✓ oui" : "non") : l[c] == null ? "–" : fr(l[c], decimales)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Prix colorié par régime ; marque optionnelle (index) et événements
export function PrixRegimes({ dates, close, regimes, hauteur = 300, marque, onPoint }) {
  const series = useMemo(
    () => NOMS.map((_, j) => dates.map((d, i) => (regimes[i] === j ? { t: i, prix: close[i], date: d } : null)).filter(Boolean)),
    [dates, close, regimes]
  );
  const ticks = useMemo(() => reperes(dates), [dates]);
  return (
    <ResponsiveContainer width="100%" height={hauteur}>
      <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}
        onClick={(e) => onPoint && e?.activePayload?.[0] && onPoint(e.activePayload[0].payload.t)}>
        <CartesianGrid stroke="#E6E2D8" />
        <XAxis dataKey="t" type="number" domain={[0, dates.length - 1]} ticks={ticks} tickFormatter={(i) => moisAnnee(dates[i])} />
        <YAxis dataKey="prix" type="number" scale="log" domain={["auto", "auto"]} tickFormatter={(v) => fr(v / 1000, 0) + " k$"} width={60} />
        <Tooltip cursor={false} content={({ payload }) => payload?.length
          ? <div className="infobulle">{payload[0].payload.date}<br />{fr(payload[0].payload.prix, 0)} $</div> : null} />
        <Legend />
        {marque != null && <ReferenceLine x={marque} stroke="#14213D" strokeWidth={2} strokeDasharray="4 3" />}
        {series.map((s, j) => (
          <Scatter key={j} name={NOMS[j]} data={s} fill={COUL[j]} isAnimationActive={false} legendType="circle"
            shape={(p) => <circle cx={p.cx} cy={p.cy} r={1.7} fill={COUL[j]} style={{ cursor: onPoint ? "pointer" : "default" }} />} />
        ))}
      </ScatterChart>
    </ResponsiveContainer>
  );
}

// Barres de probabilité (0 à 1) des 3 régimes
export function BarresProba({ p, titre }) {
  return (
    <div className="barres">
      {titre && <div className="barres-titre">{titre}</div>}
      {NOMS.map((n, j) => (
        <div className="barre" key={n}>
          <span className="barre-nom">{n}</span>
          <div className="barre-fond"><div className="barre-plein" style={{ width: `${100 * p[j]}%`, background: COUL[j] }} /></div>
          <span className="barre-val">{fr(100 * p[j], 1)} %</span>
        </div>
      ))}
    </div>
  );
}

// Révèle un bloc quand il entre à l'écran
export function Apparait({ children, delai = 0 }) {
  const ref = useRef(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setVu(true), { threshold: 0.1 });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} className={"apparait" + (vu ? " vu" : "")} style={{ transitionDelay: `${delai}ms` }}>{children}</div>;
}
