const STORAGE_KEY = "suivi_activites_v1";
const form = document.getElementById("activityForm");
const $ = (id) => document.getElementById(id);
let activities = loadActivities();

function loadActivities() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveActivities() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function showToast(message) {
  const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}
function formatDate(value) {
  if (!value) return "Date non précisée";
  return new Date(value + "T00:00:00").toLocaleDateString("fr-FR");
}
function statusClass(status) {
  return status === "À réaliser" ? "pending" : status === "En cours" ? "progress" : "";
}
function activityCard(a) {
  const place = [a.fokontany, a.commune, a.district, a.region].filter(Boolean).join(" · ");
  return `<article class="activity-item"><div><h3>${escapeHTML(a.title)}</h3><div class="activity-meta">${escapeHTML(a.project || "Projet non précisé")} · ${formatDate(a.date)}<br>${escapeHTML(place || "Lieu non précisé")} · ${escapeHTML(a.type)}${a.participants ? " · " + escapeHTML(a.participants) + " participant(s)" : ""}</div></div><span class="status ${statusClass(a.status)}">${escapeHTML(a.status)}</span></article>`;
}
function render() {
  $("totalActivities").textContent = activities.length;
  $("doneActivities").textContent = activities.filter(a => a.status === "Réalisée").length;
  $("pendingActivities").textContent = activities.filter(a => a.status !== "Réalisée").length;
  const recent = [...activities].sort((a,b) => b.createdAt - a.createdAt).slice(0,4);
  $("recentList").innerHTML = recent.length ? recent.map(activityCard).join("") : '<div class="empty">Aucune activité enregistrée pour le moment.</div>';
  const query = $("searchInput").value.toLowerCase();
  const filter = $("statusFilter").value;
  const filtered = activities.filter(a => (!filter || a.status === filter) && [a.title,a.project,a.region,a.district,a.commune,a.fokontany].join(" ").toLowerCase().includes(query));
  $("allActivities").innerHTML = filtered.length ? filtered.map(activityCard).join("") : '<div class="empty">Aucun résultat à afficher.</div>';
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const activity = {...data, createdAt: Date.now(), id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))};
  delete activity.attachment;
  activities.unshift(activity);
  saveActivities(); render(); form.reset();
  showToast("Activité enregistrée sur cet appareil.");
  location.hash = "activities";
});
$("searchInput").addEventListener("input", render);
$("statusFilter").addEventListener("change", render);
$("addTop").addEventListener("click", () => location.hash = "new-activity");
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => $("sidebar").classList.remove("open")));
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.log("Service worker non disponible", err)));
}
render();
