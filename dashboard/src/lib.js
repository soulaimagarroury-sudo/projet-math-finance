// Outils communs du dashboard : formats, couleurs, calculs faits dans le navigateur.

export const NOMS = ["Calme", "Intermédiaire", "Agité"];
export const COUL = ["#2E9E6A", "#2E6FD8", "#D9534F"];
export const PAR_JOUR = 3;

export const fr = (x, d = 2) =>
  typeof x !== "number" || Number.isNaN(x) ? String(x)
    : x !== 0 && Math.abs(x) < 1e-3 ? x.toExponential(1).replace(".", ",")
    : x.toLocaleString("fr-FR", { maximumFractionDigits: d });

export const pct = (x, d = 1) => fr(100 * x, d) + " %";
export const jour = (s) => {
  const [a, m, j] = s.slice(0, 10).split("-");
  const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  return `${+j} ${mois[+m - 1]} ${a}`;
};
export const moisAnnee = (s) => s.slice(0, 7);

// produit d'une ligne (vecteur) par une matrice
export const vecMat = (v, A) => A[0].map((_, j) => v.reduce((s, vi, i) => s + vi * A[i][j], 0));
// distribution après k pas de la chaîne de Markov
export function apres(v, A, k) {
  let x = v.slice();
  for (let i = 0; i < k; i++) x = vecMat(x, A);
  return x;
}

// Backtest : part investie selon le régime prévu, frais à chaque changement de position.
// regimes[t] = régime prévu à la clôture de t ; rSuiv[t] = rendement (log) de la bougie t+1.
export function backtest(parts, regimes, rSuiv, frais) {
  let valeur = 1, avant = 0, max = 1, perteMax = 0;
  const courbe = new Array(regimes.length);
  const rd = new Array(regimes.length);
  for (let t = 0; t < regimes.length; t++) {
    const w = parts[regimes[t]];
    const r = w * (Math.exp(rSuiv[t]) - 1) - frais * Math.abs(w - avant);
    avant = w; valeur *= 1 + r; rd[t] = r; courbe[t] = valeur;
    max = Math.max(max, valeur); perteMax = Math.min(perteMax, valeur / max - 1);
  }
  const m = rd.reduce((a, b) => a + b, 0) / rd.length;
  const sd = Math.sqrt(rd.reduce((a, b) => a + (b - m) ** 2, 0) / rd.length);
  const an = PAR_JOUR * 365;
  return { courbe, total: valeur - 1, annuel: valeur ** (an / rd.length) - 1, sharpe: (m / sd) * Math.sqrt(an), perteMax };
}

// Repères de l'axe du temps : un par trimestre environ
export function reperes(dates, tous = 4) {
  const r = [];
  let dernier = "";
  dates.forEach((d, i) => {
    const m = d.slice(0, 7);
    if (m !== dernier) { r.push(i); dernier = m; }
  });
  return r.filter((_, n) => n % tous === 0);
}

// Événements marquants du test (pour l'explorateur)
export const EVENEMENTS = [
  { date: "2024-08-05", nom: "Krach du 5 août 2024" },
  { date: "2025-03-10", nom: "Chute de mars 2025" },
  { date: "2025-04-09", nom: "Droits de douane, avril 2025" },
  { date: "2025-10-06", nom: "Sommet d’octobre 2025" },
  { date: "2026-02-06", nom: "Chute de février 2026" },
];
export const indexDate = (dates, d) => Math.max(0, dates.findIndex((x) => x >= d));
