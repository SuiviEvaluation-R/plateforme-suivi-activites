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


// Canevas du rapport de mission — stockage local
const REPORT_KEY="suivi_rapports_mission_v3";
const reportFields=["reportName","reportFunction","reportProject","reportFunding","reportStartDate","reportEndDate","reportRegion","reportDistrict","reportCommune","reportFokontany"];
const reportEditors=["reportObjects","reportExpected","reportActivities","reportProcess","reportProblems","reportSolutions","reportRecommendations"];
let reportPhotos=[],reports=(()=>{try{return JSON.parse(localStorage.getItem(REPORT_KEY))||[]}catch{return []}})();
function renderPhotoPreview(){ $("reportPhotoPreview").innerHTML=reportPhotos.map((p,i)=>`<div class="report-photo-item"><img src="${p.data}" alt="Photo de mission"><input data-caption="${i}" value="${escapeHTML(p.caption)}" placeholder="Légende de la photo"><button type="button" class="secondary" data-remove="${i}">Retirer</button></div>`).join("");}
$("reportPhotos").addEventListener("change",e=>{Array.from(e.target.files||[]).forEach(file=>{if(!file.type.startsWith("image/"))return;if(file.size>1200000){showToast("Photo ignorée : maximum 1,2 Mo par photo.");return;}const rd=new FileReader();rd.onload=()=>{reportPhotos.push({data:rd.result,caption:file.name});renderPhotoPreview();};rd.readAsDataURL(file);});e.target.value="";});
$("reportPhotoPreview").addEventListener("input",e=>{const i=e.target.dataset.caption;if(i!==undefined)reportPhotos[Number(i)].caption=e.target.value;});
$("reportPhotoPreview").addEventListener("click",e=>{const i=e.target.dataset.remove;if(i!==undefined){reportPhotos.splice(Number(i),1);renderPhotoPreview();}});
function collectMissionReport(){return {id:String(Date.now()),fields:Object.fromEntries(reportFields.map(id=>[id,$(id).value])),editors:Object.fromEntries(reportEditors.map(id=>[id,$(id).innerHTML])),participants:Array.from(document.querySelectorAll(".participant-count")).map(x=>x.value),photos:reportPhotos};}
function saveMissionReports(){localStorage.setItem(REPORT_KEY,JSON.stringify(reports));}
function renderMissionReports(){const h=$("savedReports");h.innerHTML=reports.length?reports.map(r=>`<div class="saved-report"><div><strong>${escapeHTML(r.fields.reportProject||"Rapport de mission")} — ${escapeHTML(r.fields.reportName||"Missionnaire")}</strong><small>${escapeHTML(r.fields.reportRegion||"Région non précisée")}</small></div><div class="saved-actions"><button class="secondary" data-open="${r.id}">Ouvrir</button><button class="secondary" data-del="${r.id}">Supprimer</button></div></div>`).join(""):'<div class="empty">Aucun rapport enregistré.</div>';}
$("reportForm").addEventListener("submit",e=>{e.preventDefault();reports.unshift(collectMissionReport());try{saveMissionReports();renderMissionReports();showToast("Rapport enregistré sur cet appareil.");}catch{showToast("Stockage insuffisant : réduisez le nombre ou la taille des photos.");}});
$("savedReports").addEventListener("click",e=>{const id=e.target.dataset.open,del=e.target.dataset.del;if(id){const r=reports.find(x=>x.id===id);reportFields.forEach(k=>$(k).value=r.fields[k]||"");reportEditors.forEach(k=>$(k).innerHTML=r.editors[k]||"<p></p>");document.querySelectorAll(".participant-count").forEach((x,i)=>x.value=r.participants[i]||"0");reportPhotos=r.photos||[];renderPhotoPreview();location.hash="reports";}if(del&&confirm("Supprimer ce rapport ?")){reports=reports.filter(x=>x.id!==del);saveMissionReports();renderMissionReports();}});
$("clearReport").addEventListener("click",()=>{if(confirm("Commencer un nouveau rapport ?")){reportFields.forEach(k=>$(k).value="");reportEditors.forEach(k=>$(k).innerHTML="<p></p>");document.querySelectorAll(".participant-count").forEach(x=>x.value="0");reportPhotos=[];renderPhotoPreview();}});
function missionReportHtml(){const r=collectMissionReport();return `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial;line-height:1.45;margin:30px}h1{text-align:center}h3{font-size:13px;margin-top:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #777;padding:5px;text-align:center}img{max-width:100%;height:auto}</style></head><body><h1>RAPPORT DE MISSION</h1>${reportFields.map(k=>`<p><b>${k.replace("report","").replace(/([A-Z])/g," $1")} :</b> ${escapeHTML(r.fields[k])}</p>`).join("")}${reportEditors.map(k=>`<h3>${$(k).previousElementSibling.textContent}</h3>${$(k).innerHTML}`).join("")}<h3>PARTICIPANTS</h3><table><tr>${r.participants.map(v=>`<td>${escapeHTML(v)}</td>`).join("")}</tr></table><h3>PHOTOS</h3>${r.photos.map(p=>`<figure><img src="${p.data}"><figcaption>${escapeHTML(p.caption)}</figcaption></figure>`).join("")}</body></html>`;}
$("exportWord").addEventListener("click",()=>{const u=URL.createObjectURL(new Blob(["\\ufeff",missionReportHtml()],{type:"application/msword"}));const a=document.createElement("a");a.href=u;a.download="Rapport_de_mission.doc";a.click();URL.revokeObjectURL(u);});
$("exportPdf").addEventListener("click",()=>{const w=window.open("","_blank");if(!w){showToast("Autorisez les fenêtres pop-up.");return;}w.document.write(missionReportHtml());w.document.close();w.focus();setTimeout(()=>w.print(),400);});
renderMissionReports();

// Navigation par rubrique : une seule page-section visible à la fois.
function showSelectedSection() {
  const allowed = new Set(["dashboard", "activities", "new-activity", "reports"]);
  const requested = (location.hash || "#dashboard").slice(1);
  const selected = allowed.has(requested) ? requested : "dashboard";
  document.querySelectorAll(".page-section").forEach(section => {
    const isSelected = section.id === selected;
    section.classList.toggle("section-active", isSelected);
    section.setAttribute("aria-hidden", String(!isSelected));
  });
  document.querySelectorAll(".nav-link").forEach(link => {
    const isSelected = link.getAttribute("href") === "#" + selected;
    link.classList.toggle("active", isSelected);
    if (isSelected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const footer = document.querySelector(".main > footer");
  if (footer) footer.hidden = true;
}
window.addEventListener("hashchange", showSelectedSection);
showSelectedSection();
