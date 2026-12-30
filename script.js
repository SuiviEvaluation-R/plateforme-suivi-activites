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
function collectMissionReport(){return {id:String(Date.now()),fields:Object.fromEntries(reportFields.map(id=>[id,$(id).value])),editors:Object.fromEntries(reportEditors.map(id=>[id,$(id).innerHTML])),participants:Array.from(document.querySelectorAll(".participants-table tbody tr")).map(row=>({fokontany:row.querySelector(".participant-fokontany")?.value||"",counts:Array.from(row.querySelectorAll(".participant-count")).map(x=>x.value)})),photos:reportPhotos};}
function saveMissionReports(){localStorage.setItem(REPORT_KEY,JSON.stringify(reports));}
function renderMissionReports(){const h=$("savedReports");h.innerHTML=reports.length?reports.map(r=>`<div class="saved-report"><div><strong>${escapeHTML(r.fields.reportProject||"Rapport de mission")} — ${escapeHTML(r.fields.reportName||"Missionnaire")}</strong><small>${escapeHTML(r.fields.reportRegion||"Région non précisée")}</small></div><div class="saved-actions"><button class="secondary" data-open="${r.id}">Ouvrir</button><button class="secondary" data-del="${r.id}">Supprimer</button></div></div>`).join(""):'<div class="empty">Aucun rapport enregistré.</div>';}
$("reportForm").addEventListener("submit",e=>{e.preventDefault();reports.unshift(collectMissionReport());try{saveMissionReports();renderMissionReports();showToast("Rapport enregistré sur cet appareil.");}catch{showToast("Stockage insuffisant : réduisez le nombre ou la taille des photos.");}});
$("savedReports").addEventListener("click",e=>{const id=e.target.dataset.open,del=e.target.dataset.del;if(id){const r=reports.find(x=>x.id===id);reportFields.forEach(k=>$(k).value=r.fields[k]||"");reportEditors.forEach(k=>$(k).innerHTML=r.editors[k]||"<p></p>");document.querySelectorAll(".participants-table tbody tr").forEach((row,i)=>{const saved=r.participants?.[i];row.querySelector(".participant-fokontany").value=(saved && typeof saved === "object")?saved.fokontany:"";row.querySelectorAll(".participant-count").forEach((x,j)=>x.value=(saved && typeof saved === "object"?saved.counts?.[j]:saved?.[j])||"0");});reportPhotos=r.photos||[];renderPhotoPreview();location.hash="reports";}if(del&&confirm("Supprimer ce rapport ?")){reports=reports.filter(x=>x.id!==del);saveMissionReports();renderMissionReports();}});
$("clearReport").addEventListener("click",()=>{if(confirm("Commencer un nouveau rapport ?")){reportFields.forEach(k=>$(k).value="");reportEditors.forEach(k=>$(k).innerHTML="<p></p>");document.querySelectorAll(".participant-count").forEach(x=>x.value="0");document.querySelectorAll(".participant-fokontany").forEach(x=>x.value="");reportPhotos=[];renderPhotoPreview();}});
function missionReportHtml(){
 const r=collectMissionReport();
 const val=id=>escapeHTML(r.fields[id]||"");
 const editor=id=>$(id).innerHTML;
 const labels=["18–29","30–39","40–49","50–59","60–69","70–79","80 et +"];
 const rows=(r.participants||[]).map(row=>`<tr><td>${escapeHTML(row.fokontany||"")}</td>${row.counts.map(v=>`<td>${escapeHTML(v)}</td>`).join("")}</tr>`).join("");
 const photos=(r.photos||[]).map(p=>`<figure><img src="${p.data}"><figcaption>${escapeHTML(p.caption||"")}</figcaption></figure>`).join("");
 return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport de mission</title><style>
 @page{size:A4;margin:15mm 14mm}body{font-family:Arial,sans-serif;font-size:11pt;line-height:1.35;color:#111;margin:0}h1{text-align:center;font-size:15pt;margin:8px 0 22px}.logo{display:block;width:88px;height:auto;margin:0 auto}.meta{display:grid;grid-template-columns:1fr 1fr;gap:9px 18px;margin-bottom:18px}.meta p{margin:0;min-height:23px}.block{margin:13px 0}.block h3{font-size:10pt;margin:0 0 4px}.editor{border:1px solid #222;min-height:55px;padding:7px}.pagebreak{break-before:page;page-break-before:always}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:7pt}th,td{border:1px solid #555;padding:4px 1px;text-align:center;overflow-wrap:anywhere}th:first-child,td:first-child{width:15%}th{background:#eee}.photos{display:grid;grid-template-columns:1fr 1fr;gap:12px}.photos figure{margin:0;break-inside:avoid}.photos img{max-width:100%;max-height:230px;object-fit:contain}.signatures{display:flex;justify-content:space-between;margin-top:65px;font-weight:bold;font-size:10pt}.signatures div{width:47%;padding-top:40px}.signatures div:last-child{text-align:right}
 </style></head><body>
 <img class="logo" src="data:image/png;base64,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"><h1>RAPPORT DE MISSION</h1>
 <div class="meta"><p><b>NOM :</b> ${val("reportName")}</p><p><b>FONCTION/TITRE :</b> ${val("reportFunction")}</p><p><b>PROJET :</b> ${val("reportProject")}</p><p><b>FINANCEMENT :</b> ${val("reportFunding")}</p><p><b>DATE DE MISSION : du</b> ${formatDate(r.fields.reportStartDate)}</p><p><b>au</b> ${formatDate(r.fields.reportEndDate)}</p><p><b>REGION :</b> ${val("reportRegion")}</p><p><b>DISTRICT :</b> ${val("reportDistrict")}</p><p><b>COMMUNE :</b> ${val("reportCommune")}</p><p><b>FOKONTANY :</b> ${val("reportFokontany")}</p></div>
 <section class="block"><h3>OBJET DE LA MISSION</h3><div class="editor">${editor("reportObjects")}</div></section>
 <section class="block"><h3>RESULTATS ATTENDUS</h3><div class="editor">${editor("reportExpected")}</div></section>
 <section class="block"><h3>ACTIVITES REALISEES</h3><div class="editor">${editor("reportActivities")}</div></section>
 <div class="pagebreak"></div>
 <section class="block"><h3>DEROULEMENT</h3><div class="editor">${editor("reportProcess")}</div></section>
 <section class="block"><h3>PROBLEMES RENCONTRES</h3><div class="editor">${editor("reportProblems")}</div></section>
 <section class="block"><h3>SOLUTIONS ADOPTEES</h3><div class="editor">${editor("reportSolutions")}</div></section>
 <section class="block"><h3>RECOMMANDATIONS</h3><div class="editor">${editor("reportRecommendations")}</div></section>
 <section class="block"><h3>PARTICIPANTS (Classe d’âge par sexe)</h3><table><thead><tr><th rowspan="2">FOKONTANY</th><th colspan="7">HOMME</th><th colspan="7">FEMME</th></tr><tr>${labels.map(a=>`<th>${a}</th>`).join("")}${labels.map(a=>`<th>${a}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></section>
 <div class="pagebreak"></div><section class="block"><h3>AJOUTER PHOTOS*</h3><div class="photos">${photos}</div></section>
 <div class="signatures"><div>Le missionnaire</div><div>Le Supérieur hiérarchique /<br>Le Responsable du Projet /<br>Le Responsable du Programme</div></div>
 </body></html>`;
}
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
