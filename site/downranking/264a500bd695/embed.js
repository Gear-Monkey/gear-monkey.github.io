/* Gear Monkey integration for Ozgar’s Forever Downranking Calculator. GPL-3.0. */
const statInputs = { level: "level", healing: "healing", crit: "crit-chance" };
let appliedStats;

function applyGearStats(stats) {
 const values = Object.keys(statInputs).map(key => Number(stats[key]));
 const snapshot = JSON.stringify(values);
 if (snapshot === appliedStats) return;
 appliedStats = snapshot;
 for (const [key, id] of Object.entries(statInputs)) {
  const value = Number(stats[key]);
  if (stats[key] != null && Number.isFinite(value)) document.getElementById(id).value = String(value);
 }
 refreshTooltip();
}

document.addEventListener("keydown", event => {
 if (event.target.matches('[role="button"]') && (event.key === "Enter" || event.key === " ")) {
  event.preventDefault();
  event.target.click();
 }
});

const initialStats = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
if (window.parent !== window && Object.hasOwn(classSpells, initialStats.class)) {
 document.getElementById("gear-stats-note").classList.remove("hidden");
 document.getElementById("class-selection").classList.add("hidden");
 document.getElementById("level").readOnly = true;
 applyGearStats(initialStats);
 window.addEventListener("message", event => {
  if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== "gear-monkey:healer-stats") return;
  const { type, ...stats } = event.data;
  if (stats.class === initialStats.class) applyGearStats(stats);
 });
 onClassClicked(document.getElementById(initialStats.class)).then(() => {
  const firstSpell = document.querySelector("#spell-selection .wow-spell");
  if (firstSpell) onSpellClicked(firstSpell);
 }).catch(() => document.getElementById("load-error").classList.remove("hidden")).finally(() => {
  const spec = new URLSearchParams(location.search).get("spec");
  window.parent.postMessage({ type: "gear-monkey:downranking-ready", spec }, location.origin);
 });
}
