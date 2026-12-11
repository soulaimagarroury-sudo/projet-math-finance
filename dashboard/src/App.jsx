import React, { useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, ReferenceLine,
} from "recharts";

const NOMS = ["Calme", "Intermédiaire", "Agité"];
const COUL = ["#2E9E6A", "#2E6FD8", "#D9534F"];
const fr = (x, d = 2) =>
  typeof x !== "number" ? String(x)
    : x !== 0 && Math.abs(x) < 1e-3 ? x.toExponential(1).replace(".", ",")
    : x.toLocaleString("fr-FR", { maximumFractionDigits: d });
const annee = (s) => s.slice(0, 7);

/* ---------- petits composants ---------- */
function Kpi({ valeur, titre, detail }) {
  return (
    <div className="kpi">
      <div className="kpi-valeur">{valeur}</div>
      <div className="kpi-titre">{titre}</div>
      {detail && <div className="kpi-detail">{detail}</div>}
    </div>
  );
}

function Clair({ children }) {
  return <p className="clair"><b>En clair :</b> {children}</p>;
}

function Carte({ titre, children, large }) {
  return (
    <section className={"carte" + (large ? " large" : "")}>
      {titre && <h3>{titre}</h3>}
      {children}
    </section>
  );
}

function Tableau({ lignes, decimales = 2, mettre = () => false }) {
  if (!lignes?.length) return null;
  const cols = Object.keys(lignes[0]);
  return (
    <div className="tableau">
      <table>
        <thead>
          <tr>{cols.map((c) => <th key={c}>{c === "index" ? "" : c}</th>)}</tr>
        </thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i} className={mettre(l) ? "fort" : ""}>
              {cols.map((c) => (
                <td key={c}>{typeof l[c] === "boolean" ? (l[c] ? "oui" : "non") : l[c] === null ? "–" : fr(l[c], decimales)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Matrice({ titre, m }) {
  return (
    <div className="matrice">
      <h4>{titre}</h4>
      <table>
        <thead><tr><th>de \ vers</th>{NOMS.map((n) => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>
          {m.map((ligne, i) => (
            <tr key={i}>
              <th>{NOMS[i]}</th>
              {ligne.map((v, j) => (
                <td key={j} style={{ background: `rgba(46,111,216,${Math.min(1, v) * 0.55})`, color: v > 0.6 ? "#fff" : "#14213D" }}>
                  {fr(v, 3)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* Prix colorié par régime (un nuage de points par régime) */
function PrixRegimes({ dates, close, regimes, hauteur = 300 }) {
  const series = useMemo(
    () => NOMS.map((_, j) => dates.map((d, i) => (regimes[i] === j ? { t: i, prix: close[i], date: d } : null)).filter(Boolean)),
    [dates, close, regimes]
  );
  const ticks = useMemo(() => dates.map((d, i) => [d, i]).filter(([d], i) => i === 0 || d.slice(0, 7) !== dates[i - 1].slice(0, 7)).filter((_, n) => n % 4 === 0).map(([, i]) => i), [dates]);
  return (
    <ResponsiveContainer width="100%" height={hauteur}>
      <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
        <CartesianGrid stroke="#E6E2D8" />
        <XAxis dataKey="t" type="number" domain={[0, dates.length - 1]} ticks={ticks} tickFormatter={(i) => annee(dates[i])} />
        <YAxis dataKey="prix" type="number" scale="log" domain={["auto", "auto"]} tickFormatter={(v) => fr(v / 1000, 0) + " k$"} width={60} />
        <Tooltip formatter={(v) => fr(v, 0) + " $"} labelFormatter={() => ""} cursor={false}
          content={({ payload }) => payload?.length ? <div className="infobulle">{payload[0].payload.date}<br />{fr(payload[0].payload.prix, 0)} $</div> : null} />
        <Legend />
        {series.map((s, j) => (
          <Scatter key={j} name={NOMS[j]} data={s} fill={COUL[j]} isAnimationActive={false} legendType="circle"
            shape={(p) => <circle cx={p.cx} cy={p.cy} r={1.6} fill={COUL[j]} />} />
        ))}
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/* ---------- les 4 parties ---------- */
function Algorithmes({ d }) {
  const proba = useMemo(() => d.train.date.map((date, i) => ({ date, Calme: d.train.p_calme[i], Intermédiaire: d.train.p_inter[i], Agité: d.train.p_agite[i] })), [d]);
  return (
    <>
      <Clair>nous avons codé nous-mêmes les 4 algorithmes du HMM sur les vraies données du Bitcoin ; chacun donne exactement le même résultat que la bibliothèque hmmlearn.</Clair>
      <div className="grille">
        <Carte titre="Vérification : notre code contre hmmlearn" large>
          <Tableau lignes={d.algorithmes} decimales={4} />
          <div className="questions">
            <div><b>Baum-Welch</b> · Quels paramètres expliquent le mieux les données ? <span>apprendre</span></div>
            <div><b>Forward</b> · Dans quel régime suis-je maintenant ? <span>le passé → prédire</span></div>
            <div><b>Backward</b> · La suite est-elle probable ? <span>le futur → aider Baum-Welch</span></div>
            <div><b>Viterbi</b> · Quelle est la meilleure histoire complète ? <span>relire le passé</span></div>
          </div>
        </Carte>
        <Carte titre="Forward : probabilité de chaque régime (train 2017-2024)" large>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={proba} stackOffset="expand" margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <XAxis dataKey="date" tickFormatter={annee} minTickGap={60} />
              <YAxis tickFormatter={(v) => fr(100 * v, 0) + " %"} />
              <Tooltip formatter={(v) => fr(100 * v, 1) + " %"} />
              <Legend />
              {NOMS.map((n, j) => <Area key={n} type="stepAfter" dataKey={n} stackId="1" stroke="none" fill={COUL[j]} fillOpacity={0.85} isAnimationActive={false} />)}
            </AreaChart>
          </ResponsiveContainer>
        </Carte>
        <Carte titre="Viterbi : la meilleure suite de régimes (train)" large>
          <PrixRegimes dates={d.train.date} close={d.train.close} regimes={d.train.viterbi} />
        </Carte>
      </div>
    </>
  );
}

function Predire({ d }) {
  const t = d.test;
  const vol = useMemo(() => t.date.map((date, i) => ({ date, réelle: t.vol_reelle[i], Ridge: t.vol_ridge[i], LSTM: t.vol_lstm[i] })).slice(-360), [t]);
  return (
    <>
      <Clair>sur une période jamais vue (2024-2026), on prévoit si demain sera calme ou agité, mais pas si le prix va monter ; on compare toujours à une règle très simple.</Clair>
      <div className="grille">
        <Carte titre="Régime prédit sur le test (filtre Forward, sans regarder le futur)" large>
          <PrixRegimes dates={t.date} close={t.close} regimes={t.regime} />
        </Carte>
        <Carte titre="Prédiction de Y sur le test">
          <Tableau lignes={d.prediction} decimales={3} mettre={(l) => l.index === "Lasso" || l.index === "LSTM"} />
        </Carte>
        <Carte titre="Volatilité du lendemain (%) : 120 derniers jours">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={vol} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E6E2D8" />
              <XAxis dataKey="date" tickFormatter={(s) => s.slice(5, 10)} minTickGap={50} />
              <YAxis />
              <Tooltip formatter={(v) => fr(v, 2) + " %"} />
              <Legend />
              <Line dataKey="réelle" stroke="#B8B2A4" dot={false} strokeWidth={1} isAnimationActive={false} />
              <Line dataKey="Ridge" stroke="#2E6FD8" dot={false} strokeWidth={1.5} isAnimationActive={false} />
              <Line dataKey="LSTM" stroke="#D9534F" dot={false} strokeWidth={1.5} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </Carte>
        <Carte titre="Accuracy, toujours comparée à une règle naïve" large>
          <Tableau lignes={d.accuracy} decimales={1} mettre={(l) => l["gain sur la règle naïve (points)"] > 2} />
          <p className="note">Une règle naïve = une méthode très simple (par exemple répondre toujours « hausse »). Un modèle n’est utile que s’il fait mieux qu’elle.</p>
        </Carte>
      </div>
    </>
  );
}

function Ameliorer({ d }) {
  const barres = d.bilan.filter((l) => l.index !== "Moyenne du train").map((l) => ({ modele: l.index, gain: l["gain (%)"] }));
  return (
    <>
      <Clair>avec de meilleures variables et une mise à jour chaque mois, un modèle simple (Ridge) se trompe 18,7 % de moins ; il bat le LSTM et GARCH, le modèle classique de la finance.</Clair>
      <div className="grille">
        <Carte titre="Erreur en moins sur la volatilité de demain (%), test 2024-2026" large>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={barres} layout="vertical" margin={{ top: 10, right: 40, left: 150, bottom: 0 }}>
              <CartesianGrid stroke="#E6E2D8" horizontal={false} />
              <XAxis type="number" />
              <YAxis type="category" dataKey="modele" width={150} />
              <Tooltip formatter={(v) => fr(v, 1) + " %"} />
              <ReferenceLine x={0} stroke="#14213D" />
              <Bar dataKey="gain" isAnimationActive={false}>
                {barres.map((b, i) => <Cell key={i} fill={b.gain < 0 ? "#D9534F" : i === 0 ? "#F2A541" : "#2E6FD8"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Carte>
        <Carte titre="GARCH(1, 1) codé à la main">
          <div className="chiffres">
            <Kpi valeur={fr(d.garch.alpha, 3)} titre="α : effet d’un choc récent" />
            <Kpi valeur={fr(d.garch.beta, 3)} titre="β : mémoire de la volatilité" />
            <Kpi valeur={fr(d.garch.alpha + d.garch.beta, 3)} titre="α + β : très longue mémoire" />
          </div>
        </Carte>
        <Carte titre="Les 3 régimes du HMM final (train)">
          <Tableau lignes={d.regimes} decimales={2} />
        </Carte>
        <Carte titre="Toutes les prévisions de la volatilité" large>
          <Tableau lignes={d.bilan} decimales={3} mettre={(l) => l.index === "Ridge walk-forward"} />
        </Carte>
      </div>
    </>
  );
}

function Pratique({ d }) {
  const t = d.test;
  const valeur = useMemo(() => t.date.map((date, i) => {
    const o = { date };
    Object.keys(t.valeur).forEach((n) => (o[n] = t.valeur[n][i]));
    return o;
  }), [t]);
  const couleurs = ["#8A8A8A", "#2E9E6A", "#2E6FD8"];
  return (
    <>
      <Clair>une volatilité qui oublie vite le passé fait arriver le régime agité au début des chutes (4 jours au lieu de 15) ; mais investir selon le régime ne gagne pas plus que garder ses Bitcoin.</Clair>
      <div className="grille">
        <Carte titre="Corriger le retard du régime agité" large>
          <div className="chiffres">
            <Kpi valeur={`${d.resume.retard_avant} j → ${d.resume.retard_apres} j`} titre="retard du régime agité" detail={`volatilité rapide, demi-vie ${fr(d.demi_vie, 0)} bougies`} />
          </div>
          <Tableau lignes={d.retard} decimales={3} />
          <h4>Régime prédit avec la volatilité rapide (test)</h4>
          <PrixRegimes dates={t.date} close={t.close} regimes={t.regime_rapide} hauteur={280} />
        </Carte>
        <Carte titre="Valeur de 1 € investi (test 2024-2026, frais inclus)" large>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={valeur} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E6E2D8" />
              <XAxis dataKey="date" tickFormatter={annee} minTickGap={60} />
              <YAxis tickFormatter={(v) => fr(v, 1) + " €"} />
              <Tooltip formatter={(v) => fr(v, 2) + " €"} />
              <Legend />
              {Object.keys(t.valeur).map((n, j) => <Line key={n} dataKey={n} stroke={couleurs[j]} dot={false} strokeWidth={1.6} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
          <Tableau lignes={d.backtest} decimales={2} mettre={(l) => l.index === "Acheter et garder"} />
        </Carte>
      </div>
    </>
  );
}

function Parametres({ d }) {
  const p = d.parametres;
  return (
    <>
      <Clair>le LSTM donne le point de départ (π, A) ; Baum-Welch le corrige. On voit que les régimes deviennent beaucoup plus stables (diagonale proche de 1).</Clair>
      <div className="grille">
        <Carte titre="Distribution initiale π">
          <Tableau lignes={NOMS.map((n, i) => ({ régime: n, "π départ (LSTM)": p.pi_lstm[i], "π après Baum-Welch": p.pi_final[i] }))} decimales={3} />
        </Carte>
        <Carte titre="Matrices de transition A">
          <div className="deux">
            <Matrice titre="Départ donné par le LSTM" m={p.A_lstm} />
            <Matrice titre="Après Baum-Welch" m={p.A_final} />
          </div>
        </Carte>
      </div>
    </>
  );
}

const ONGLETS = [
  ["Algorithmes", "1 · Algorithmes", Algorithmes],
  ["Predire", "2 · Prédire", Predire],
  ["Ameliorer", "3 · Améliorer", Ameliorer],
  ["Pratique", "4 · En pratique", Pratique],
  ["Parametres", "Paramètres du HMM", Parametres],
];

export default function App() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [onglet, setOnglet] = useState("Algorithmes");
  useEffect(() => {
    fetch("./dashboard_data.json")
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(setD)
      .catch(() => setErreur("Impossible de lire results/dashboard_data.json : exécute d’abord le notebook 05."));
  }, []);
  if (erreur) return <div className="vide">{erreur}</div>;
  if (!d) return <div className="vide">Chargement des résultats…</div>;
  const Page = ONGLETS.find((o) => o[0] === onglet)[2];
  const r = d.resume;
  return (
    <div className="page">
      <header>
        <div>
          <p className="surtitre">Projet HMM · BTCUSDT · bougies de 8 h</p>
          <h1>Régimes du Bitcoin : ce que nous avons fait cette semaine</h1>
          <p className="soustitre">Tous les chiffres viennent du notebook <code>05_hmm_lstm.ipynb</code>.</p>
        </div>
      </header>
      <div className="kpis">
        <Kpi valeur={fr(r.logL_final, 2)} titre="log-vraisemblance" detail="identique à hmmlearn" />
        <Kpi valeur={r.iterations_bw} titre="itérations de Baum-Welch" detail="notre code = hmmlearn" />
        <Kpi valeur={"−" + fr(r.gain_volatilite_meilleur, 1) + " %"} titre="d’erreur sur la volatilité" detail="meilleur modèle : Ridge" />
        <Kpi valeur={`${r.retard_avant} → ${r.retard_apres} j`} titre="retard du régime agité" detail="volatilité rapide" />
        <Kpi valeur={fr(r.accuracy_sens_prix, 1) + " %"} titre="sens du prix deviné" detail={`toujours « hausse » : ${fr(r.toujours_hausse, 1)} %`} />
      </div>
      <nav>
        {ONGLETS.map(([id, nom]) => (
          <button key={id} className={onglet === id ? "actif" : ""} onClick={() => setOnglet(id)}>{nom}</button>
        ))}
      </nav>
      <main><Page d={d} /></main>
      <footer>Test 2024-2026 jamais utilisé pour apprendre ni pour choisir les réglages · chaque cellule du notebook est suivie d’une interprétation.</footer>
    </div>
  );
}
