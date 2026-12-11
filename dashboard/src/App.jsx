import React, { useEffect, useState } from "react";
import { Intro, Algorithmes, Predire, Ameliorer, Pratique, Conclusion } from "./etapes.jsx";

const ETAPES = [
  ["Le projet", Intro],
  ["1 · Algorithmes", Algorithmes],
  ["2 · Prédire", Predire],
  ["3 · Améliorer", Ameliorer],
  ["4 · En pratique", Pratique],
  ["Conclusion", Conclusion],
];

export default function App() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [etape, setEtape] = useState(0);

  useEffect(() => {
    fetch("./dashboard_data.json")
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((x) => {
        if (!x.test?.r_suiv) throw new Error("ancien format");
        setD(x);
      })
      .catch(() => setErreur("Impossible de lire results/dashboard_data.json (ou fichier trop ancien) : exécute d’abord le notebook 05 jusqu’au bout."));
  }, []);

  const aller = (n) => {
    setEtape(Math.max(0, Math.min(ETAPES.length - 1, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const touche = (e) => {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") aller(etape + 1);
      if (e.key === "ArrowLeft") aller(etape - 1);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [etape]);

  if (erreur) return <div className="vide">{erreur}</div>;
  if (!d) return <div className="vide">Chargement des résultats…</div>;
  const Page = ETAPES[etape][1];

  return (
    <div className="page">
      <nav className="parcours">
        <div className="progression"><div style={{ width: `${(100 * etape) / (ETAPES.length - 1)}%` }} /></div>
        <div className="etapes">
          {ETAPES.map(([nom], i) => (
            <button key={nom} type="button" className={(i === etape ? "actif " : "") + (i < etape ? "fait" : "")} onClick={() => aller(i)}>
              <span className="pastille">{i < etape ? "✓" : i}</span>{nom}
            </button>
          ))}
        </div>
      </nav>
      <main key={etape} className="fondu">
        <Page d={d} aller={aller} />
      </main>
      <div className="navigation">
        <button type="button" disabled={etape === 0} onClick={() => aller(etape - 1)}>← {etape > 0 ? ETAPES[etape - 1][0] : ""}</button>
        <span>{etape + 1} / {ETAPES.length} · flèches ← → du clavier</span>
        <button type="button" className="suivant" disabled={etape === ETAPES.length - 1} onClick={() => aller(etape + 1)}>
          {etape < ETAPES.length - 1 ? ETAPES[etape + 1][0] : ""} →
        </button>
      </div>
      <footer>Tous les chiffres viennent du notebook <code>05_hmm_lstm.ipynb</code> (fichier <code>results/dashboard_data.json</code>) · le test 2024-2026 n’a jamais servi à apprendre ni à choisir les réglages.</footer>
    </div>
  );
}
