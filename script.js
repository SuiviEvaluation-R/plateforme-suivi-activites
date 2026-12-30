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

// Editeur de rapports — prototype local
const REPORT_KEY = "suivi_rapports_v1";
let reports = (() => { try { return JSON.parse(localStorage.getItem(REPORT_KEY)) || []; } catch { return []; } })();
const reportEditor = $("reportEditor");
function saveReports(){ localStorage.setItem(REPORT_KEY, JSON.stringify(reports)); }
function safeReportName(name){ return String(name || "rapport").replace(/[\\/:*?"<>|]+/g,"-").trim(); }
function renderReports(){
  const host = $("savedReports");
  if(!reports.length){ host.innerHTML = '<div class="empty">Aucun rapport enregistré.</div>'; return; }
  host.innerHTML = reports.map(r => `<div class="saved-report"><div><strong>${escapeHTML(r.title)}</strong><small>${escapeHTML(r.project || "Projet non précisé")} · ${formatDate(r.date)}</small></div><div class="saved-actions"><button class="secondary" type="button" data-open-report="${r.id}">Ouvrir</button><button class="secondary" type="button" data-delete-report="${r.id}">Supprimer</button></div></div>`).join("");
}
$("reportForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("reportTitle").value.trim();
  if(!title){ showToast("Veuillez saisir le titre du rapport."); return; }
  reports.unshift({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),title,project:$("reportProject").value,date:$("reportDate").value,html:reportEditor.innerHTML,updatedAt:Date.now()});
  saveReports(); renderReports(); showToast("Rapport enregistré sur cet appareil.");
});
$("savedReports").addEventListener("click", e => {
  const openId=e.target.dataset.openReport, deleteId=e.target.dataset.deleteReport;
  if(openId){const r=reports.find(x=>x.id===openId);if(!r)return;$("reportTitle").value=r.title;$("reportProject").value=r.project||"";$("reportDate").value=r.date||"";reportEditor.innerHTML=r.html;location.hash="reports";showToast("Rapport ouvert.");}
  if(deleteId&&confirm("Supprimer ce rapport de cet appareil ?")){reports=reports.filter(x=>x.id!==deleteId);saveReports();renderReports();}
});
document.querySelectorAll("[data-cmd]").forEach(btn=>btn.addEventListener("click",()=>{reportEditor.focus();document.execCommand(btn.dataset.cmd,false,btn.dataset.value||null);}));
$("insertTable").addEventListener("click",()=>{
  const rows=Number(prompt("Nombre de lignes (1 à 10) :","3"));if(!rows||rows<1||rows>10)return;
  const cols=Number(prompt("Nombre de colonnes (1 à 8) :","3"));if(!cols||cols<1||cols>8)return;
  let table="<table><tbody>";for(let r=0;r<rows;r++){table+="<tr>";for(let c=0;c<cols;c++)table+=`<td>${r===0?"En-tête":" "}</td>`;table+="</tr>";}table+="</tbody></table><p></p>";
  reportEditor.focus();document.execCommand("insertHTML",false,table);
});
$("reportPhoto").addEventListener("change",e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>1200000){showToast("Choisissez une photo de moins de 1,2 Mo.");e.target.value="";return;}
  const reader=new FileReader();reader.onload=()=>{reportEditor.focus();document.execCommand("insertHTML",false,`<p><img src="${reader.result}" alt="${escapeHTML(file.name)}"></p><p><em>Légende : ${escapeHTML(file.name)}</em></p>`);showToast("Photo ajoutée.");};reader.readAsDataURL(file);e.target.value="";
});
$("clearReport").addEventListener("click",()=>{$("reportTitle").value="";$("reportProject").value="";$("reportDate").value="";reportEditor.innerHTML="<h2>1. Contexte et objectifs</h2><p></p><h2>2. Déroulement de l'activité</h2><p></p><h2>3. Résultats et recommandations</h2><p></p>";});
function reportDocument(){const title=$("reportTitle").value.trim()||"Rapport d'activité";return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHTML(title)}</title><style>body{font-family:Arial;line-height:1.5;margin:35px}table{border-collapse:collapse;width:100%}td{border:1px solid #777;padding:7px}img{max-width:100%;height:auto}</style></head><body><h1>${escapeHTML(title)}</h1><p><b>Projet :</b> ${escapeHTML($("reportProject").value)} &nbsp; <b>Date :</b> ${escapeHTML($("reportDate").value)}</p>${reportEditor.innerHTML}</body></html>`;}
$("exportWord").addEventListener("click",()=>{const blob=new Blob(["\\ufeff",reportDocument()],{type:"application/msword"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=safeReportName($("reportTitle").value)+".doc";a.click();URL.revokeObjectURL(url);});
$("exportPdf").addEventListener("click",()=>{const w=window.open("","_blank");if(!w){showToast("Autorisez les fenêtres pop-up.");return;}w.document.write(reportDocument());w.document.close();w.focus();setTimeout(()=>w.print(),400);});
renderReports();
