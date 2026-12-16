/* Assistant de diagnostic conseiller — logique de l'interface.
   Les données (CATS, TYP, TREES, MS) sont dans assets/data.js. */
(function(){
"use strict";
const BASE="https://sites.google.com/auchan.fr/gestion-des-demandes-auchan-fr/";
const url=p=>BASE+encodeURI(p);
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clean=s=>s.replace(/[«»]/g,"").trim();
const now=()=>new Date().toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"});
const KEY="assistant-diag-appel", HKEY="assistant-diag-historique";
const fresh=(g=null,sm=null)=>({g,s:sm,m:null,typ:null,path:[],node:"a",end:null,show:false,smSel:null,valid:null,vid:null});
let st=fresh(), query="";

const catName=m=>CATS.find(c=>c.id==m).name;
/* Menu = navigation de la base de connaissances : rubrique (grand motif) > page (sous-motif) */
const PAGE={},PG={};KB_MENU.forEach(G=>G.pages.forEach(([t,p])=>{PAGE[p]=t;PG[p]=G.id}));
TYP.forEach(t=>{t.s=decodeURIComponent(t.url.replace(BASE,""));t.g=PG[t.s];});
/* Pages sans demande paramétrée : une entrée générique « consulter le process » */
KB_MENU.forEach(G=>G.pages.forEach(([t,p])=>{if(!TYP.some(x=>x.s==p))TYP.push({m:"GEN",t,n:"S",r:"",url:url(p),gen:true,s:p,g:G.id});}));
const gName=g=>KB_MENU.find(x=>x.id==g).name;
const sName=p=>PAGE[p]||p;
const subsOf=g=>KB_MENU.find(x=>x.id==g).pages.map(x=>x[1]);
const realCount=p=>TYP.filter(t=>t.s==p&&!t.gen).length;
const purl=e=>e.p=="@"?TYP[st.typ].url:url(e.p);
const typsOf=(f)=>TYP.map((t,i)=>({...t,i})).filter(f);
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(_){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
function save(){store.set(KEY,{st,cde:$("#cde").value,mag:$("#mag").value,canal:$("#canal").value});}
const hist=()=>store.get(HKEY,[]);

/* Profondeur restante d'un arbre, pour la barre de progression */
function depth(T,n,seen){if(!T[n]||seen.has(n))return 0;seen.add(n);let d=0;for(const o of T[n].o){if(typeof o[1]=="string")d=Math.max(d,depth(T,o[1],new Set(seen)));}return d+1;}

/* Motif / sous-motif */
function smOptions(){if(st.m=="GEN")return [[gName(st.g),sName(st.s)]];const out=[],seen=new Set();MS[st.m].forEach(x=>{const k=x[0]+"|"+x[1];if(!seen.has(k)){seen.add(k);out.push([x[0],x[1]])}});
  if(st.end&&st.end.sm){const [a,b]=st.end.sm.split(" / ");if(!seen.has(a+"|"+b))out.unshift([a,b]);}return out;}
function autoSM(){if(st.m=="GEN")return [gName(st.g),sName(st.s)];const t=st.typ!=null?TYP[st.typ]:null;
  if(t)for(const x of MS[st.m])if(x[2]&&new RegExp(x[2],"i").test(t.t))return [x[0],x[1]];
  if(st.end&&st.end.sm){const [a,b]=st.end.sm.split(" / ");return [a,b];}
  const segs=[st.path.map(p=>p.q+" → "+p.a).join(" | "),st.end?st.end.r+" "+st.end.a:""];
  for(const sg of segs){if(!sg)continue;for(const x of MS[st.m])if(x[2]&&new RegExp(x[2],"i").test(sg))return [x[0],x[1]];}
  return [MS[st.m][0][0],MS[st.m][0][1]];}
function curSM(){const o=smOptions();return (st.smSel!=null&&o[st.smSel])?o[st.smSel]:autoSM();}

/* Texte d'historisation */
function buildHist(){const t=st.typ!=null?TYP[st.typ]:null,e=st.end;
  const cde=$("#cde").value.trim(),mag=$("#mag").value.trim(),canal=$("#canal").value;const [mo,sm]=curSM();
  const dem=t?clean(t.t):sm;const objet=[...new Set([st.g?gName(st.g):"",st.s?sName(st.s):"",dem,cde?"Cde "+cde:""].filter(Boolean))].join(" – ");
  const statut=st.valid?"Validé":(e?"Solutionné, à valider":"Diagnostic en cours");
  let d=`OBJET : ${objet}\nMOTIF / SOUS-MOTIF : ${mo} / ${sm}\nCANAL : ${canal} | MAGASIN : ${mag||"Auchan.fr"} | COMMANDE : ${cde||"-"}\nDATE : ${now()}\n\nDEMANDE CLIENT : ${dem}\n`;
  if(st.path.length)d+="\nDIAGNOSTIC :\n"+st.path.map((s,k)=>`${k+1}. ${s.q} → ${s.a}`).join("\n")+"\n";
  d+=e?`\nRÉPONSE APPORTÉE : ${e.r}\nACTION RÉALISÉE : ${e.a}\nPROCESS : ${purl(e)}\n`:"\n(diagnostic en cours)\n";
  d+=`\nTÂCHE : ${st.valid?"Terminé":"Ouverte"}`;if(st.valid)d+=`\nVALIDÉ LE : ${st.valid}`;
  return {d,objet,mag,cde,canal,statut};}

/* Rendu */
function renderStepper(){const s=[["Demande",st.typ!=null],["Diagnostic",!!st.end],["Solution",!!st.end],["Historisation",!!st.valid]];
  const cur=s.findIndex(x=>!x[1]);
  $("#stepper").innerHTML=s.map((x,i)=>`<li class="${x[1]?"ok":(i==cur?"on":"")}"><span class="n">${x[1]?"✓":i+1}</span><b>${x[0]}</b></li>`).join("");}

function renderCats(){let h;
  if(!st.g){h=`<div class="ph">Menu principal</div><div class="cats">${KB_MENU.map(G=>`<button class="cat" type="button" data-g="${G.id}"><span>${esc(G.name)}</span><span class="cnt">${G.pages.length}</span></button>`).join("")}</div>`;}
  else{h=`<div class="navback"><button class="linkbtn" id="toMenu" type="button">← Menu principal</button></div><div class="ph">${esc(gName(st.g))}</div><div class="cats">${subsOf(st.g).map(k=>{const n=realCount(k);return `<button class="cat" type="button" data-s="${esc(k)}" aria-current="${!query&&k==st.s}"><span>${esc(sName(k))}</span>${n?`<span class="cnt">${n}</span>`:""}</button>`}).join("")||`<p class="empty" style="padding:0 10px">Aucun sous-motif paramétré pour l'instant.</p>`}</div>`;}
  $("#nav").innerHTML=h;
  $$("#nav .cat[data-g]").forEach(b=>b.onclick=()=>openG(b.dataset.g));
  $$("#nav .cat[data-s]").forEach(b=>b.onclick=()=>openS(b.dataset.s));
  const tm=$("#toMenu");if(tm)tm.onclick=toMenu;}
function clearQ(){query="";$("#q").value="";}
function toMenu(){clearQ();st=fresh();render();}
function openG(g){clearQ();st=fresh(g);render();}
function openS(k){clearQ();st=fresh(PG[k],k);render();}

function crumbs(){const c=[`<button class="linkbtn" data-c="menu" type="button">Menu principal</button>`];
  if(st.g)c.push(st.s||st.typ!=null?`<button class="linkbtn" data-c="g" type="button">${esc(gName(st.g))}</button>`:`<b>${esc(gName(st.g))}</b>`);
  if(st.s)c.push(st.typ!=null?`<button class="linkbtn" data-c="s" type="button">${esc(sName(st.s))}</button>`:`<b>${esc(sName(st.s))}</b>`);
  return `<nav class="crumbs" aria-label="Fil d'Ariane">${c.join('<span aria-hidden="true">›</span>')}</nav>`;}

function typCard(t,showPath){return `<button class="typ${t.gen?" gen":""}" type="button" data-i="${t.i}">${showPath?`<span class="in">${esc(gName(t.g))} › ${esc(sName(t.s))}</span>`:""}<span>${t.gen?"Traiter la demande selon le process « "+esc(t.t)+" »":esc(clean(t.t))}</span></button>`;}
function tile(attr,title,n,sub){return `<button class="tile" type="button" ${attr}><span class="tt">${esc(title)}</span>${sub?`<span class="ts">${esc(sub)}</span>`:""}<span class="tn">${typeof n=="string"?n:(n?n+" demande"+(n>1?"s":""):"Process à consulter")}</span></button>`;}

function renderDemande(){let h;
  if(query){const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");const words=norm(query).split(/\s+/).filter(Boolean);
    const rows=typsOf(t=>{const s=norm(t.t+" "+gName(t.g)+" "+sName(t.s));return words.every(w=>s.includes(w))});
    h=`<span class="kicker">Recherche</span><h2>${rows.length} demande${rows.length>1?"s":""} trouvée${rows.length>1?"s":""}</h2><p class="sub">Choisissez la demande du client pour lancer le script.</p>`+
      (rows.length?`<div class="typs">${rows.map(t=>typCard(t,true)).join("")}</div>`:`<p class="empty">Aucune demande ne correspond. Essayez un autre mot ou passez par le menu.</p>`);}
  else if(st.typ!=null){const t=TYP[st.typ];
    h=crumbs()+`<div class="chosen" style="margin-top:8px"><b>${esc(clean(t.t))}</b>${st.valid?"":`<button class="linkbtn" id="change" type="button">Changer de demande</button>`}</div>`;}
  else if(!st.g){h=`<span class="kicker">Étape 1 · Demande du client</span><h2>Menu principal</h2><p class="sub">Choisissez le grand motif de l'appel.</p><div class="tiles">${KB_MENU.map(G=>tile(`data-g="${G.id}"`,G.name,G.pages.length+" sous-motifs",G.pages.slice(0,4).map(x=>x[0]).join(" · ")+(G.pages.length>4?" …":""))).join("")}</div>`;}
  else if(!st.s){const subs=subsOf(st.g);
    h=crumbs()+`<h2 style="margin-top:8px">${esc(gName(st.g))}</h2><p class="sub">Choisissez le sous-motif.</p>`+(subs.length?`<div class="tiles">${subs.map(k=>tile(`data-s="${esc(k)}"`,sName(k),realCount(k),"")).join("")}</div>`:`<p class="empty">Aucun sous-motif n'est encore paramétré pour ce grand motif.</p>`)+`<p class="hint"><button class="linkbtn back" data-c="menu" type="button">← Retour au menu principal</button></p>`;}
  else{const rows=typsOf(t=>t.s==st.s);
    h=crumbs()+`<h2 style="margin-top:8px">${esc(sName(st.s))}</h2><p class="sub">Choisissez la demande du client pour lancer le script.</p><div class="typs">${rows.map(t=>typCard(t,false)).join("")}</div><p class="hint"><button class="linkbtn back" data-c="g" type="button">← Retour aux sous-motifs</button></p>`;}
  $("#demande").innerHTML=h;
  $$("#demande .typ").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;const t=TYP[i];clearQ();st=fresh(t.g,t.s);st.typ=i;st.m=t.m;render();$("#script").scrollIntoView({behavior:"smooth",block:"start"});});
  $$("#demande .tile[data-g]").forEach(b=>b.onclick=()=>openG(b.dataset.g));
  $$("#demande .tile[data-s]").forEach(b=>b.onclick=()=>openS(b.dataset.s));
  $$("#demande [data-c]").forEach(b=>b.onclick=()=>{const c=b.dataset.c;if(c=="menu")toMenu();else if(c=="g")openG(st.g);else openS(st.s);});
  const ch=$("#change");if(ch)ch.onclick=()=>openS(st.s);}

function renderScript(){const box=$("#script");
  if(query||st.typ==null){box.hidden=true;return;}box.hidden=false;
  const T=TREES[st.m];let h=`<span class="kicker">Étape 2 · Diagnostic guidé</span><h2>Script conseiller</h2>
  <div class="touch"><b>Accueil Touch'</b> · « Bonjour, [prénom] du service client Auchan, je vous remercie de votre appel. » Identifiez le client si un dossier est nécessaire, puis reformulez : « Si je comprends bien… »</div>`;
  const tt=TYP[st.typ];if(tt&&tt.gen)h+=`<div class="touch"><b>Process de référence</b> · <a href="${tt.url}" target="_blank" rel="noopener">Ouvrir la page « ${esc(tt.t)} » dans la base de connaissances</a>, puis appliquer le process.</div>`;
  const done=st.path.length, left=st.end?0:depth(T,st.node,new Set());
  h+=`<div class="progress" aria-hidden="true"><span style="width:${st.end?100:Math.round(done/(done+left)*100)}%"></span></div>`;
  if(done){h+=`<div class="saved"><span class="dot" aria-hidden="true"></span><span>${done} choix enregistré${done>1?"s":""}${st.valid?" · historisation validée":""}</span>`;
    if(!st.valid)h+=`<button class="linkbtn" id="back" type="button">← Étape précédente</button>`;
    h+=`<button class="linkbtn" id="toggle" type="button" aria-expanded="${st.show}">${st.show?"Masquer":"Afficher"} le détail</button></div>`;
    if(st.show)h+=`<ol class="trail">${st.path.map((s,k)=>`<li><span class="num">${k+1}</span><span>${esc(s.q)}<br><span class="ans">→ ${esc(s.a)}</span></span>${st.valid?"":`<button class="linkbtn" data-k="${k}" type="button">Modifier</button>`}</li>`).join("")}</ol>`;}
  if(!st.end){const n=T[st.node];
    h+=`<div class="q"><p><span class="num">${done+1}</span>${esc(n.q)}</p><div class="opts">${n.o.map((o,j)=>`<button class="opt" data-j="${j}" type="button"><kbd>${j+1}</kbd><span>${esc(o[0])}</span></button>`).join("")}</div><p class="hint">Astuce : tapez le numéro de la réponse au clavier.</p></div>`;}
  else{const e=st.end;
    h+=`<div class="sol"><div class="sol-h">Étape 3 · Solution</div><dl>
      <div><dt>Réponse au client</dt><dd class="say">${esc(e.r)}</dd></div>
      <div><dt>Action conseiller</dt><dd>${esc(e.a)}</dd></div>
      <div><dt>Process de référence</dt><dd><a href="${purl(e)}" target="_blank" rel="noopener">Ouvrir la page de la base de connaissances</a></dd></div></dl></div>
      <div class="touch"><b>Clôture Touch'</b> · Synthèse de l'échange, puis « Est-ce que tout a été clair pour vous ? Avez-vous d'autres questions ? » Prise de congé personnalisée ; laissez le client raccrocher.</div>`;}
  box.innerHTML=h;
  $$(".opt").forEach(b=>b.onclick=()=>choose(+b.dataset.j));
  const bk=$("#back");if(bk)bk.onclick=()=>goto(st.path.length-1);
  const tg=$("#toggle");if(tg)tg.onclick=()=>{st.show=!st.show;render();};
  $$(".trail .linkbtn").forEach(b=>b.onclick=()=>goto(+b.dataset.k));}

function choose(j){if(st.end||st.valid)return;const n=TREES[st.m][st.node];const o=n.o[j];if(!o)return;
  st.path.push({q:n.q,a:o[0],node:st.node});if(typeof o[1]=="string")st.node=o[1];else st.end=o[1];render();}
function goto(k){st.node=st.path[k].node;st.path=st.path.slice(0,k);st.end=null;st.smSel=null;render();}

function renderHist(){const hb=$(".hist");if(!st.m){hb.classList.add("idle");$("#fields").innerHTML="";$("#okbar").innerHTML="";$("#histtxt").textContent="L'historisation se remplit automatiquement dès que la demande du client est choisie.";$("#validate").disabled=true;$("#validate").textContent="Valider l'historisation";$("#note").textContent="";renderVlist();return;}hb.classList.remove("idle");const H=buildHist(),opts=smOptions(),cur=curSM(),idx=opts.findIndex(o=>o[0]==cur[0]&&o[1]==cur[1]);
  const sel=`<div class="selwrap"><select id="smsel" aria-label="Motif et sous-motif" ${st.valid?"disabled":""}>${opts.map((o,i)=>`<option value="${i}" ${i==idx?"selected":""}>${esc(o[0])} › ${esc(o[1])}</option>`).join("")}</select><span class="tag ${st.smSel!=null?"man":""}">${st.smSel!=null?"Modifié par le conseiller":"Proposé automatiquement, modifiable"}</span></div>`;
  const cls=st.valid?"done":(st.end?"wait":"");
  const F=[["Objet",esc(H.objet)],["Magasin",esc(H.mag||"Auchan.fr (à préciser)")],["N° de commande",esc(H.cde||"—")],["Canal",esc(H.canal)],["Statut",`<span class="status ${cls}">${esc(H.statut)}</span>`]];
  $("#fields").innerHTML=`<div class="f"><span>Motif / sous-motif</span>${sel}</div>`+F.map(f=>`<div class="f"><span>${f[0]}</span><span>${f[1]}</span></div>`).join("");
  $("#smsel").onchange=e=>{st.smSel=+e.target.value;renderHist();save();};
  $("#histtxt").textContent=H.d;
  $("#okbar").innerHTML=st.valid?`<div class="okbar"><span>Historisation validée le ${esc(st.valid)}</span><button class="linkbtn" id="reopen" type="button">Rouvrir</button></div>`:"";
  if(st.valid)$("#reopen").onclick=()=>{store.set(HKEY,hist().filter(x=>x.id!==st.vid));st.valid=null;st.vid=null;render();};
  const v=$("#validate");v.disabled=!st.end||!!st.valid;v.textContent=st.valid?"Historisation validée":"Valider l'historisation";
  $("#note").textContent=st.valid?"Validée et enregistrée. Copiez-la dans Diamant ou lancez un nouvel appel.":(st.end?"Vérifiez le motif / sous-motif, puis validez.":"Généré à partir des choix du script. Terminez le script pour valider.");
  renderVlist();}
function renderVlist(){const L=hist();$("#vlist").innerHTML=L.length?`<div class="ph" style="padding:10px 0 4px">Derniers appels validés (${L.length})</div>`+L.map(x=>`<details><summary>${esc(x.date)} · ${esc(x.objet)}</summary><pre>${esc(x.d)}</pre></details>`).join(""):"";}

function render(){renderStepper();renderCats();renderDemande();renderScript();renderHist();save();}

/* Événements */
$("#validate").onclick=()=>{if(!st.end||st.valid)return;st.valid=now();st.vid=Date.now();const H=buildHist();
  store.set(HKEY,[{id:st.vid,date:st.valid,objet:H.objet,d:H.d}].concat(hist()).slice(0,10));render();};
$("#copy").onclick=()=>{const txt=$("#histtxt").textContent;
  const ok=()=>{$("#note").textContent="Historique copié : collez-le dans la description Diamant."};
  const fb=()=>{const r=document.createRange();r.selectNodeContents($("#histtxt"));const s=getSelection();s.removeAllRanges();s.addRange(r);$("#note").textContent="Texte sélectionné : copiez-le avec Ctrl+C."};
  try{navigator.clipboard.writeText(txt).then(ok,fb)}catch(_){fb()}};
["cde","mag","canal"].forEach(id=>$("#"+id).addEventListener("input",()=>{renderHist();save();}));
$("#reset").onclick=()=>{$("#cde").value="";$("#mag").value="";$("#canal").value="Appel";clearQ();st=fresh();render();$("#cde").focus();};
$("#q").addEventListener("input",e=>{query=e.target.value.trim();renderCats();renderDemande();renderScript();});
document.addEventListener("keydown",e=>{const tag=(e.target.tagName||"").toLowerCase();if(tag=="input"||tag=="select"||tag=="textarea"||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^[1-9]$/.test(e.key)&&!$("#script").hidden&&!st.end){e.preventDefault();choose(+e.key-1);}
  else if(e.key=="Backspace"&&st.path.length&&!st.valid){e.preventDefault();goto(st.path.length-1);}});

/* Reprise de l'appel en cours */
const v=store.get(KEY,null);
if(v&&v.st&&(!v.st.g||KB_MENU.some(G=>G.id==v.st.g))&&(!v.st.s||PG[v.st.s])&&(v.st.typ==null||TYP[v.st.typ])&&(!v.st.m||(TREES[v.st.m]&&(v.st.end||TREES[v.st.m][v.st.node])))){st={...fresh(),...v.st};$("#cde").value=v.cde||"";$("#mag").value=v.mag||"";$("#canal").value=v.canal||"Appel";}
render();
})();
