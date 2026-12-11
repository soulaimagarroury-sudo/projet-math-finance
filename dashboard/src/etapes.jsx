import React, { useMemo, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, ReferenceLine, Brush, LabelList,
} from "recharts";
import { NOMS, COUL, PAR_JOUR, fr, pct, jour, moisAnnee, vecMat, apres, backtest, reperes, EVENEMENTS, indexDate } from "./lib.js";
import { Kpi, Question, Interpretation, Carte, Puces, Curseur, Tableau, PrixRegimes, BarresProba, Apparait } from "./ui.jsx";

/* =========================== 0 · Le projet =========================== */
export function Intro({ d, aller }) {
  const r = d.resume;
  const histoire = [
    [1, "Les algorithmes", "Nous avons codé nous-mêmes les 4 algorithmes du HMM.", "identiques à hmmlearn"],
    [2, "Prédire", "Peut-on deviner demain ? Le risque oui, la direction non.", `sens du prix : ${fr(r.accuracy_sens_prix, 1)} %`],
    [3, "Améliorer", "De meilleures variables font mieux que le LSTM et GARCH.", `−${fr(r.gain_volatilite_meilleur, 1)} % d’erreur`],
    [4, "En pratique", "Le régime agité arrive plus vite, mais ne bat pas le marché.", `retard ${r.retard_avant} → ${r.retard_apres} jours`],
  ];
  return (
    <>
      <div className="heros">
        <p className="surtitre">Projet HMM · Bitcoin · bougies de 8 h · 2017-2026</p>
        <h1>Peut-on deviner « l’humeur » du marché du Bitcoin, et s’en servir ?</h1>
        <p className="intro">Un modèle de Markov caché (HMM) classe chaque moment du marché en 3 humeurs : <b style={{ color: COUL[0] }}>calme</b>, <b style={{ color: COUL[1] }}>intermédiaire</b> ou <b style={{ color: COUL[2] }}>agité</b>. Cette semaine, nous l’avons vérifié, utilisé pour prédire, amélioré, puis testé en pratique.</p>
      </div>
      <div className="kpis">
        <Kpi valeur={r.iterations_bw} format={(x) => fr(Math.round(x), 0)} titre="itérations de Baum-Welch" detail="notre code = hmmlearn" onClick={() => aller(1)} />
        <Kpi valeur={r.gain_volatilite_meilleur} format={(x) => "−" + fr(x, 1) + " %"} titre="d’erreur sur le risque de demain" detail="meilleur modèle" onClick={() => aller(3)} />
        <Kpi valeur={r.retard_apres} format={(x) => fr(Math.round(x), 0) + " j"} titre={`de retard (au lieu de ${r.retard_avant} j)`} detail="régime agité" onClick={() => aller(4)} />
        <Kpi valeur={r.accuracy_sens_prix} format={(x) => fr(x, 1) + " %"} titre="sens du prix deviné" detail={`« toujours hausse » : ${fr(r.toujours_hausse, 1)} %`} onClick={() => aller(2)} />
      </div>
      <div className="histoire">
        {histoire.map(([n, titre, texte, chiffre], i) => (
          <Apparait key={n} delai={i * 120}>
            <button type="button" className="etape-carte" onClick={() => aller(n)}>
              <span className="numero">{n}</span>
              <h3>{titre}</h3>
              <p>{texte}</p>
              <span className="chiffre">{chiffre}</span>
              <span className="voir">Voir →</span>
            </button>
          </Apparait>
        ))}
      </div>
      <Carte titre="Le marché vu par notre HMM (période de test 2024-2026, jamais vue pendant l’apprentissage)" large>
        <PrixRegimes dates={d.test.date} close={d.test.close} regimes={d.test.regime} hauteur={280} />
      </Carte>
    </>
  );
}

/* =========================== 1 · Les algorithmes =========================== */
const ALGOS = {
  "Forward": { q: "Dans quel régime suis-je maintenant ?", regarde: "le passé", sert: "prédire en temps réel", simple: "À chaque bougie, il prévoit le régime avec la matrice A, puis corrige avec la nouvelle bougie." },
  "Backward": { q: "Si je suis dans ce régime, la suite est-elle probable ?", regarde: "le futur", sert: "aider Baum-Welch", simple: "Il part de la fin et remonte le temps. Forward × Backward doit valoir 1 à chaque bougie : c’est notre contrôle." },
  "Forward-Backward": { q: "Quel régime, sachant toute la série ?", regarde: "passé + futur", sert: "relire l’histoire", simple: "Il combine Forward et Backward. Il change moins souvent de régime, car il connaît la suite." },
  "Baum-Welch": { q: "Quels paramètres expliquent le mieux les données ?", regarde: "toute la série", sert: "apprendre π, A, μ, Σ", simple: "Il répète : estimer les régimes (étape E), puis recalculer les paramètres (étape M), jusqu’à ce que le score ne monte plus." },
  "Viterbi": { q: "Quelle est la meilleure histoire complète ?", regarde: "toute la série", sert: "raconter le passé", simple: "Au lieu d’additionner tous les chemins, il garde le meilleur, puis remonte depuis la fin." },
};

export function Algorithmes({ d }) {
  const t = d.test;
  const [algo, setAlgo] = useState("Forward");
  const [idx, setIdx] = useState(() => indexDate(t.date, "2024-08-05"));
  const a = d.algorithmes.find((x) => x.algorithme === algo);
  const info = ALGOS[algo];
  const p = [t.p_calme[idx], t.p_inter[idx], t.p_agite[idx]];
  const suivant = vecMat(p, d.parametres.A_final);
  const reg = p.indexOf(Math.max(...p));
  const regSuiv = suivant.indexOf(Math.max(...suivant));
  return (
    <>
      <Question numero="1" titre="Nos algorithmes du HMM sont-ils justes ?">
        Un HMM repose sur 4 algorithmes. Plutôt que de faire confiance à une bibliothèque, nous les avons codés nous-mêmes, puis comparés à hmmlearn.
      </Question>
      <div className="algos">
        {d.algorithmes.map((x) => (
          <button key={x.algorithme} type="button" className={"algo" + (algo === x.algorithme ? " actif" : "")} onClick={() => setAlgo(x.algorithme)}>
            <span className="ok">✓</span>
            <b>{x.algorithme}</b>
            <span className="algo-q">{ALGOS[x.algorithme].q}</span>
          </button>
        ))}
      </div>
      <div className="grille">
        <Carte titre={algo} sous={info.simple}>
          <div className="faits">
            <div><span>Il regarde</span><b>{info.regarde}</b></div>
            <div><span>Il sert à</span><b>{info.sert}</b></div>
          </div>
          <div className="comparaison">
            <div><span>Notre code</span><b>{typeof a["notre code"] === "boolean" ? "✓ oui" : fr(a["notre code"], 4)}</b></div>
            <div className="egal">=</div>
            <div><span>hmmlearn</span><b>{typeof a.hmmlearn === "boolean" ? "✓ oui" : fr(a.hmmlearn, 4)}</b></div>
          </div>
          <p className="note">{a.mesure}</p>
        </Carte>
        <Carte titre="Forward en direct" sous="Choisis un jour du test : voici ce que le modèle pensait ce jour-là, sans connaître la suite.">
          <div className="puces">
            {EVENEMENTS.map((e) => (
              <button key={e.date} type="button" className={"puce" + (t.date[idx].startsWith(e.date) ? " actif" : "")} onClick={() => setIdx(indexDate(t.date, e.date))}>{e.nom}</button>
            ))}
          </div>
          <Curseur label="Jour :" valeur={idx} min={0} max={t.date.length - 1} onChange={setIdx} format={(i) => jour(t.date[i]) + " · " + t.date[i].slice(11)} />
          <div className="deux">
            <BarresProba p={p} titre="Régime maintenant" />
            <BarresProba p={suivant} titre="Prévision pour la bougie suivante" />
          </div>
        </Carte>
        <Carte large titre="Le prix pendant le test, colorié par le régime (clique sur un point pour choisir le jour)">
          <PrixRegimes dates={t.date} close={t.close} regimes={t.regime} marque={idx} onPoint={setIdx} hauteur={260} />
        </Carte>
      </div>
      <Interpretation titre="Ce que dit le modèle ce jour-là">
        Le <b>{jour(t.date[idx])}</b>, le prix est à <b>{fr(t.close[idx], 0)} $</b>. Forward est sûr à <b>{pct(p[reg])}</b> que le marché est <b style={{ color: COUL[reg] }}>{NOMS[reg].toLowerCase()}</b>.
        Pour la bougie suivante, il prévoit <b style={{ color: COUL[regSuiv] }}>{NOMS[regSuiv].toLowerCase()}</b> à {pct(suivant[regSuiv])} : les régimes durent longtemps, donc le plus probable est presque toujours de rester dans le même.
        {" "}Les 5 algorithmes donnent <b>exactement</b> les mêmes chiffres que hmmlearn : notre code est juste.
      </Interpretation>
    </>
  );
}

/* =========================== 2 · Prédire =========================== */
const EXPLI_TACHE = {
  "Le prix monte à la bougie suivante": "Aucun modèle ne fait mieux que répondre toujours « hausse ». Le sens du prix à 8 heures est imprévisible.",
  "Volatilité de demain haute": "Petit vrai gain : la volatilité d’hier aide un peu à deviner celle de demain.",
  "Grand mouvement (> 3 %) dans les 24 h": "88 % semble excellent, mais répondre toujours « non » fait autant : les grands mouvements sont rares.",
  "Volatilité des 7 prochains jours haute": "Le meilleur gain réel (+5 points) : la volatilité de la semaine est plus prévisible que celle d’un seul jour.",
  "Volatilité des 30 prochains jours haute": "Pas de vrai gain : sur 2024-2026, le marché reste calme, donc « comme maintenant » suffit.",
  "Prochain régime du HMM (3 classes)": "98,9 %, mais répéter le régime actuel fait pareil : les régimes durent des semaines.",
};

export function Predire({ d }) {
  const t = d.test;
  const [mode, setMode] = useState("risque");
  const [lignes, setLignes] = useState(["réelle", "Ridge"]);
  const taches = [...new Set(d.accuracy.map((x) => x.tâche))];
  const [tache, setTache] = useState("Volatilité des 7 prochains jours haute");
  const vol = useMemo(() => t.date.map((date, i) => ({ date, réelle: t.vol_reelle[i], Ridge: t.vol_ridge[i], LSTM: t.vol_lstm[i] })), [t]);
  const basculer = (n) => setLignes((l) => (l.includes(n) ? l.filter((x) => x !== n) : [...l, n]));
  const sens = d.accuracy.filter((x) => x.tâche === "Le prix monte à la bougie suivante");
  const barresSens = [{ nom: "Toujours « hausse »", v: sens[0]["accuracy règle naïve (%)"] }, ...sens.map((x) => ({ nom: x.modèle, v: x["accuracy modèle (%)"] }))];
  const gains = d.prediction.map((x) => ({ nom: x.modèle ?? x.index, gain: x["gain log_vol (%)"] })).filter((x) => x.nom !== "Moyenne du train");
  const lt = d.accuracy.filter((x) => x.tâche === tache);
  const barresT = [{ nom: "Règle naïve", v: lt[0]["accuracy règle naïve (%)"] }, ...lt.map((x) => ({ nom: x.modèle, v: x["accuracy modèle (%)"] }))];
  const meilleur = Math.max(...lt.map((x) => x["gain sur la règle naïve (points)"]));
  return (
    <>
      <Question numero="2" titre="Peut-on prédire ce qui va se passer demain ?">
        Les modèles apprennent sur 2017-2024, puis prédisent 2024-2026 : une période qu’ils n’ont jamais vue. On compare toujours à une méthode très simple.
      </Question>
      <Puces options={[["sens", "Le sens du prix (monte ou baisse ?)"], ["risque", "Le risque (va-t-il beaucoup bouger ?)"]]} valeur={mode} onChange={setMode} />
      {mode === "sens" ? (
        <div className="grille">
          <Carte titre="Bonnes réponses sur le sens du prix (%)" sous="La ligne à 50 % est le hasard pur.">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barresSens} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E6E2D8" vertical={false} />
                <XAxis dataKey="nom" /><YAxis domain={[40, 56]} />
                <ReferenceLine y={50} stroke="#14213D" strokeDasharray="4 3" label={{ value: "hasard", position: "insideTopRight" }} />
                <Bar dataKey="v" isAnimationActive>
                  {barresSens.map((b, i) => <Cell key={i} fill={i === 0 ? "#B8B2A4" : "#2E6FD8"} />)}
                  <LabelList dataKey="v" position="top" formatter={(v) => fr(v, 1) + " %"} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Carte>
          <Carte titre="Pourquoi c’est normal">
            <p>Si le prix du Bitcoin était prévisible, tout le monde achèterait avant la hausse… et la hausse disparaîtrait. C’est l’idée d’un <b>marché efficient</b>.</p>
            <p>Un modèle qui afficherait 70 % ou 90 % sur le sens du prix utiliserait presque sûrement le futur par erreur.</p>
          </Carte>
        </div>
      ) : (
        <div className="grille">
          <Carte large titre="Volatilité du lendemain (%) : la réalité et les prévisions" sous="Coche les courbes et fais glisser la zone grise en bas pour choisir la période.">
            <Puces options={["réelle", "Ridge", "LSTM"]} valeur={lignes} onChange={basculer} couleurs={["#8A8A8A", "#2E6FD8", "#D9534F"]} />
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={vol} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E6E2D8" />
                <XAxis dataKey="date" tickFormatter={(s) => jour(s).replace(/^\d+ /, "")} minTickGap={80} /><YAxis tickFormatter={(v) => fr(v, 1)} />
                <Tooltip formatter={(v) => fr(v, 2) + " %"} labelFormatter={jour} />
                {lignes.includes("réelle") && <Line dataKey="réelle" stroke="#B8B2A4" dot={false} strokeWidth={1} isAnimationActive={false} />}
                {lignes.includes("Ridge") && <Line dataKey="Ridge" stroke="#2E6FD8" dot={false} strokeWidth={1.6} isAnimationActive={false} />}
                {lignes.includes("LSTM") && <Line dataKey="LSTM" stroke="#D9534F" dot={false} strokeWidth={1.6} isAnimationActive={false} />}
                <Brush dataKey="date" height={26} stroke="#2E6FD8" startIndex={vol.length - 360} tickFormatter={moisAnnee} />
              </LineChart>
            </ResponsiveContainer>
          </Carte>
          <Carte titre="Erreur en moins par rapport à « toujours la moyenne »" sous="Plus la barre est longue, mieux le modèle prévoit le risque.">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={gains} layout="vertical" margin={{ top: 0, right: 50, left: 10, bottom: 0 }}>
                <XAxis type="number" /><YAxis type="category" dataKey="nom" width={110} interval={0} tick={{ fontSize: 13, fill: "#3F4A5C" }} />
                <ReferenceLine x={0} stroke="#14213D" />
                <Bar dataKey="gain">
                  {gains.map((g, i) => <Cell key={i} fill={g.gain < 0 ? "#D9534F" : "#2E6FD8"} />)}
                  <LabelList dataKey="gain" position="right" formatter={(v) => fr(v, 1) + " %"} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Carte>
          <Carte titre="Ce qu’on voit">
            <p>Les prévisions suivent le <b>niveau général</b> du risque : elles montent quand le marché s’agite, descendent quand il se calme.</p>
            <p>Mais elles ratent les <b>pics soudains</b> (une annonce, une liquidation) : personne ne peut les voir venir.</p>
          </Carte>
        </div>
      )}
      <Carte large titre="L’accuracy, tâche par tâche" sous="Choisis une tâche : la barre grise est la règle naïve (la méthode la plus simple possible).">
        <Puces options={taches} valeur={tache} onChange={setTache} />
        <div className="deux">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={barresT} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
              <XAxis dataKey="nom" /><YAxis domain={[40, 100]} />
              <Bar dataKey="v">
                {barresT.map((b, i) => <Cell key={i} fill={i === 0 ? "#B8B2A4" : "#F2A541"} />)}
                <LabelList dataKey="v" position="top" formatter={(v) => fr(v, 1) + " %"} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="explication">
            <p className="gros">{meilleur > 0 ? `+${fr(meilleur, 1)} point(s)` : `${fr(meilleur, 1)} point(s)`} <span>par rapport à la règle naïve</span></p>
            <p>{EXPLI_TACHE[tache]}</p>
          </div>
        </div>
      </Carte>
      <Interpretation>
        {mode === "sens"
          ? <>Pour le <b>sens du prix</b>, nos modèles font {fr(barresSens[1].v, 1)} % et {fr(barresSens[2].v, 1)} %, contre {fr(barresSens[0].v, 1)} % en répondant toujours « hausse ». Personne ne peut prévoir la direction du Bitcoin à 8 heures.</>
          : <>Pour le <b>risque</b>, tous les modèles font mieux que la moyenne : jusqu’à {fr(Math.max(...gains.map((g) => g.gain)), 1)} % d’erreur en moins. On sait donc prévoir <b>si demain sera agité</b>, même si on ne sait pas <b>dans quel sens</b> le prix bougera.</>}
      </Interpretation>
    </>
  );
}

/* =========================== 3 · Améliorer =========================== */
const MODELES = {
  "Ridge walk-forward": "16 variables (volatilité sur 1 jour, 1 semaine, 1 mois, plus haut / plus bas, jour de la semaine), ré-appris chaque mois avec le seul passé. Notre meilleur modèle.",
  "Ridge (nouvelles variables)": "Les mêmes 16 variables, mais appris une seule fois sur 2017-2024. Presque aussi bon : ce sont les variables qui comptent.",
  "Lasso": "Un modèle linéaire simple avec 3 variables de volatilité choisies par la feature selection.",
  "LSTM": "Un réseau de neurones qui lit 10 jours. Plus compliqué, mais pas meilleur que les modèles linéaires.",
  "GARCH calibré": "Le modèle classique de la finance : la volatilité de demain dépend du dernier choc et de la volatilité d’hier. Codé à la main.",
  "GARCH brut": "GARCH sans correction : son niveau est trop haut, car la volatilité sur 3 bougies est en moyenne plus faible que prévu.",
  "HMM": "Notre HMM à 3 régimes : il prévoit le risque avec la moyenne de chaque régime. Utile pour comprendre, moins pour prévoir.",
  "HMM 4 variables": "Le HMM avec 4 variables : ses régimes changent presque à chaque bougie, il ne fait pas mieux.",
};

export function Ameliorer({ d }) {
  const [mesure, setMesure] = useState("gain (%)");
  const [modele, setModele] = useState("Ridge walk-forward");
  const [depart, setDepart] = useState(0);
  const [jours, setJours] = useState(30);
  const A = d.parametres.A_final;
  const barres = d.bilan.filter((l) => l.index !== "Moyenne du train").map((l) => ({ nom: l.index, v: l[mesure] }))
    .sort((a, b) => (mesure === "RMSE log_vol" ? a.v - b.v : b.v - a.v));
  const v0 = NOMS.map((_, j) => (j === depart ? 1 : 0));
  const futur = useMemo(() => apres(v0, A, jours * PAR_JOUR), [depart, jours, A]);
  const durees = A.map((l, i) => 1 / (1 - l[i]) / PAR_JOUR);
  const g = d.garch;
  return (
    <>
      <Question numero="3" titre="Peut-on mieux prévoir le risque ?">
        Nous avons essayé de meilleures variables, le modèle classique GARCH et plusieurs versions du HMM, toujours sur la même période jamais vue.
      </Question>
      <div className="grille">
        <Carte large titre="Le classement de tous les modèles" sous="Clique sur une barre pour comprendre le modèle. Change la mesure pour voir le même classement autrement.">
          <Puces options={[["gain (%)", "Erreur en moins (%)"], ["corrélation", "Corrélation"], ["RMSE log_vol", "RMSE (plus petit = mieux)"]]} valeur={mesure} onChange={setMesure} />
          <div className="deux large-gauche">
            <ResponsiveContainer width="100%" height={330}>
              <BarChart data={barres} layout="vertical" margin={{ top: 10, right: 60, left: 10, bottom: 0 }}>
                <CartesianGrid stroke="#E6E2D8" horizontal={false} />
                <XAxis type="number" /><YAxis type="category" dataKey="nom" width={180} interval={0} tick={{ fontSize: 13, fill: "#3F4A5C" }} />
                <ReferenceLine x={0} stroke="#14213D" />
                <Bar dataKey="v" onClick={(b) => setModele(b.nom ?? b.payload?.nom)} style={{ cursor: "pointer" }}>
                  {barres.map((b, i) => <Cell key={i} fill={b.nom === modele ? "#F2A541" : b.v < 0 ? "#D9534F" : "#2E6FD8"} />)}
                  <LabelList dataKey="v" position="right" formatter={(v) => fr(v, mesure === "gain (%)" ? 1 : 3)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="explication">
              <p className="petit-titre">{modele}</p>
              <p>{MODELES[modele]}</p>
              {modele.startsWith("GARCH") && <p className="note">α = {fr(g.alpha, 3)} (effet d’un choc) · β = {fr(g.beta, 3)} (mémoire) · un choc perd la moitié de son effet en {fr(Math.log(0.5) / Math.log(g.alpha + g.beta) / PAR_JOUR, 0)} jours.</p>}
            </div>
          </div>
        </Carte>
        <Carte large titre="Voyage dans le futur avec la chaîne de Markov" sous="Choisis l’humeur d’aujourd’hui et un horizon : la matrice A donne les chances de chaque humeur plus tard.">
          <div className="deux">
            <div>
              <Puces options={NOMS.map((n, i) => [i, n])} valeur={depart} onChange={setDepart} couleurs={COUL} />
              <Curseur label="Dans" valeur={jours} min={1} max={180} onChange={setJours} format={(j) => `${j} jours`} />
              <BarresProba p={futur} titre={`Humeur dans ${jours} jours`} />
              <BarresProba p={d.stationnaire} titre="À très long terme (distribution stationnaire)" />
            </div>
            <div className="explication">
              <p className="gros">{pct(futur[depart], 0)} <span>de chances d’être encore {NOMS[depart].toLowerCase()} dans {jours} jours</span></p>
              <p>Un régime {NOMS[depart].toLowerCase()} dure en moyenne <b>{fr(durees[depart], 0)} jours</b>. Plus l’horizon est loin, plus les chances se rapprochent de la répartition à long terme : le modèle « oublie » le point de départ.</p>
            </div>
          </div>
        </Carte>
      </div>
      <Interpretation>
        Le gagnant n’est pas le modèle le plus compliqué : <b>Ridge avec de bonnes variables</b> fait {fr(d.bilan[0]["gain (%)"], 1)} % d’erreur en moins, mieux que le LSTM et que GARCH. Les versions plus compliquées du HMM n’apportent presque rien. Le HMM sert surtout à <b>comprendre</b> le marché (ses humeurs et leurs durées), pas à faire la meilleure prévision.
      </Interpretation>
    </>
  );
}

/* =========================== 4 · En pratique =========================== */
export function Pratique({ d }) {
  const t = d.test;
  const [source, setSource] = useState("rapide");
  const [parts, setParts] = useState([100, 50, 0]);
  const [frais, setFrais] = useState(true);
  const regimesAff = source === "rapide" ? t.regime_rapide : t.regime;
  const regimesBt = source === "rapide" ? t.regime_rapide_prevu : t.regime_prevu;
  const f = frais ? d.frais : 0;
  const strat = useMemo(() => backtest(parts.map((x) => x / 100), regimesBt, t.r_suiv, f), [parts, regimesBt, t.r_suiv, f]);
  const garder = useMemo(() => backtest([1, 1, 1], regimesBt, t.r_suiv, d.frais), [regimesBt, t.r_suiv, d.frais]);
  const courbe = useMemo(() => t.date.map((date, i) => ({ date, strategie: strat.courbe[i], garder: garder.courbe[i] })).filter((_, i) => i % 2 === 0), [strat, garder, t.date]);
  const proba = useMemo(() => t.date.map((date, i) => ({ i, date, "volatilité 20 jours": t.p_agite[i], "volatilité rapide": t.p_agite_rapide[i] })), [t]);
  const ticks = useMemo(() => reperes(t.date), [t.date]);
  const crash = EVENEMENTS.filter((e) => e.date !== "2025-10-06").map((e) => ({ ...e, i: indexDate(t.date, e.date) }));
  const setPart = (j, v) => setParts((p) => p.map((x, k) => (k === j ? v : x)));
  const r = d.resume;
  const bat = strat.total > garder.total;
  return (
    <>
      <Question numero="4" titre="Le régime est-il utile pour agir ?">
        Deux tests pratiques : le régime agité arrive-t-il à temps ? Et peut-on gagner plus d’argent en investissant selon le régime ?
      </Question>
      <Puces options={[["lent", "Ancienne volatilité (20 jours)"], ["rapide", "Volatilité rapide (corrigée)"]]} valeur={source} onChange={setSource} />
      <div className="grille">
        <Carte large titre="Probabilité d’être en régime agité, jour par jour" sous="Les traits verticaux marquent les grandes chutes. La version rapide réagit beaucoup plus tôt.">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={proba} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E6E2D8" />
              <XAxis dataKey="i" type="number" domain={[0, t.date.length - 1]} ticks={ticks} tickFormatter={(i) => moisAnnee(t.date[i])} />
              <YAxis tickFormatter={(v) => fr(100 * v, 0) + " %"} domain={[0, 1]} />
              <Tooltip formatter={(v) => fr(100 * v, 1) + " %"} labelFormatter={(i) => jour(t.date[i])} />
              <Legend />
              {crash.map((c) => <ReferenceLine key={c.date} x={c.i} stroke="#14213D" strokeDasharray="3 3" />)}
              <Line dataKey="volatilité 20 jours" stroke="#B8B2A4" dot={false} strokeWidth={source === "lent" ? 2 : 1} isAnimationActive={false} />
              <Line dataKey="volatilité rapide" stroke="#D9534F" dot={false} strokeWidth={source === "rapide" ? 2 : 1} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="chiffres">
            <Kpi valeur={r.retard_avant} format={(x) => fr(Math.round(x), 0) + " jours"} titre="de retard avec la volatilité sur 20 jours" />
            <Kpi valeur={r.retard_apres} format={(x) => fr(Math.round(x), 0) + " jours"} titre="de retard avec la volatilité rapide" detail={`demi-vie de ${fr(d.demi_vie / PAR_JOUR, 0)} jours, choisie sur la validation`} />
          </div>
        </Carte>
        <Carte large titre="Simulateur : investir selon le régime" sous="Règle la part investie dans chaque régime. Dans le notebook, nous avons fixé 100 % / 50 % / 0 % à l’avance.">
          <div className="simulateur">
            <div className="reglages">
              {NOMS.map((n, j) => (
                <Curseur key={n} label={`${n} :`} valeur={parts[j]} min={0} max={100} pas={10} onChange={(v) => setPart(j, v)} format={(v) => v + " % investi"} />
              ))}
              <label className="case"><input type="checkbox" checked={frais} onChange={(e) => setFrais(e.target.checked)} /> Frais de 0,1 % à chaque changement</label>
              <button type="button" className="lien" onClick={() => setParts([100, 50, 0])}>Revenir à 100 / 50 / 0</button>
              <div className="resultats">
                <div><span>Votre stratégie</span><b className={bat ? "vert" : "rouge"}>{(strat.total >= 0 ? "+" : "") + pct(strat.total, 0)}</b><em>Sharpe {fr(strat.sharpe, 2)} · perte max {pct(strat.perteMax, 0)}</em></div>
                <div><span>Acheter et garder</span><b>{"+" + pct(garder.total, 0)}</b><em>Sharpe {fr(garder.sharpe, 2)} · perte max {pct(garder.perteMax, 0)}</em></div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={330}>
              <LineChart data={courbe} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E6E2D8" />
                <XAxis dataKey="date" tickFormatter={moisAnnee} minTickGap={60} />
                <YAxis tickFormatter={(v) => fr(v, 1) + " €"} />
                <Tooltip formatter={(v) => fr(v, 2) + " €"} labelFormatter={jour} />
                <Legend formatter={(v) => (v === "strategie" ? "Votre stratégie" : "Acheter et garder")} />
                <Line dataKey="garder" stroke="#8A8A8A" dot={false} strokeWidth={1.5} isAnimationActive={false} />
                <Line dataKey="strategie" stroke="#2E9E6A" dot={false} strokeWidth={2} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="attention">⚠️ Chercher les meilleurs curseurs en regardant ce graphique, ce serait tricher : on choisirait la règle en connaissant déjà la suite. Ce simulateur sert à comprendre, pas à choisir.</p>
        </Carte>
      </div>
      <Interpretation>
        Avec la volatilité rapide, le régime agité arrive en <b>{r.retard_apres} jours au lieu de {r.retard_avant}</b> : il démarre au début des chutes, pas après.
        {" "}Votre stratégie fait <b>{(strat.total >= 0 ? "+" : "") + pct(strat.total, 0)}</b> contre <b>+{pct(garder.total, 0)}</b> en gardant ses Bitcoin{bat ? " : avec ces réglages elle gagne, mais ils ont été choisis en voyant le résultat." : "."}
        {" "}Investir moins quand le marché s’agite réduit un peu le risque, mais coûte cher quand le Bitcoin rebondit vite : les régimes décrivent le risque, pas la direction.
      </Interpretation>
    </>
  );
}

/* =========================== 5 · Conclusion =========================== */
export function Conclusion({ d, aller }) {
  const r = d.resume;
  return (
    <>
      <Question numero="✓" titre="Ce qu’il faut retenir" />
      <div className="trois">
        <Carte titre="✅ Ce qui marche">
          <ul>
            <li>Nos 4 algorithmes du HMM, codés à la main, sont <b>justes</b>.</li>
            <li>On prévoit le <b>risque</b> de demain : −{fr(r.gain_volatilite_meilleur, 1)} % d’erreur.</li>
            <li>Un modèle simple bien nourri bat le <b>LSTM</b> et <b>GARCH</b>.</li>
            <li>Le régime agité arrive en <b>{r.retard_apres} jours</b> au lieu de {r.retard_avant}.</li>
          </ul>
        </Carte>
        <Carte titre="❌ Ce qui ne marche pas">
          <ul>
            <li>Deviner le <b>sens du prix</b> : {fr(r.accuracy_sens_prix, 1)} %, comme le hasard.</li>
            <li><b>Battre le marché</b> en investissant selon le régime.</li>
          </ul>
        </Carte>
        <Carte titre="⚖️ Les limites">
          <ul>
            <li>Il reste un petit retard ({r.retard_apres} jours).</li>
            <li>La volatilité d’un seul jour reste difficile (R² = 0,23).</li>
            <li>Le test 2024-2026 est une période calme.</li>
            <li>Le BIC préfère 5 régimes ; nous en gardons 3 pour rester lisibles.</li>
          </ul>
        </Carte>
      </div>
      <Interpretation titre="En une phrase">
        Le HMM décrit bien l’humeur du marché du Bitcoin et on sait prévoir son risque, mais personne ne peut prévoir s’il va monter : c’est ce qu’on attend d’un marché efficient.
      </Interpretation>
      <button type="button" className="recommencer" onClick={() => aller(0)}>↺ Revenir au début</button>
    </>
  );
}
