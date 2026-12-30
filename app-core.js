/* Core workspace: all user content stays in this browser */
(function(){
"use strict";
const Docs=window.PamDocs,KEY="pamwas_studio_projects_v1";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const id=()=>("p"+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
const NAV=[["dashboard","▦","Dashboard"],["projects","▤","Daftar PAMWAS"],["detail","☷","Data Penugasan"],["activities","▥","Jadwal Kegiatan"],["staff","♙","Personel & Anggaran"],["documents","▣","Generator Dokumen"],["photos","▧","Foto & Lampiran"],["settings","⚙","Pengaturan"]];
const state={projects:[],activeId:null,view:"dashboard",previewType:"nd",templateType:"nd"};
let toastTimer;
function toast(message){const node=document.getElementById("toast");node.textContent=message;node.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),3600);}
function save(){try{localStorage.setItem(KEY,JSON.stringify({projects:state.projects,activeId:state.activeId}));document.getElementById("save-indicator").textContent="● Tersimpan";}catch(e){document.getElementById("save-indicator").textContent="! Penyimpanan penuh";toast("Penyimpanan penuh. Cadangkan data.");}}
function blank(){return {id:id(),title:"PAMWAS Kegiatan Baru",year:"2027",region:"Panda Jawa Timur",unit:"BIDPROPAM POLDA JATIM",city:"Surabaya",sprin:"",sprinDate:"",legal:Docs.LEGAL_DEFAULT,ndNumber:"",signerName:"",signerRank:"",signerNrp:"",supervisorName:"",supervisorRank:"",supervisorNrp:"",commanderName:"",commanderRank:"",commanderNrp:"",rate:117000,chapter1:"",chapter2:"",chapter3:"",chapter5:"",staff:[],activities:[],templateTypes:[],created:new Date().toISOString().slice(0,10)};}
function sample(){
const p=blank();p.year="2026";p.title="Contoh PAMWAS Seleksi PAG TA 2026";
p.staff=Array.from({length:6},()=>({id:id(),name:"",rank:"",nrp:"",position:""}));
p.activities=[
["Pemeriksaan Kesehatan I (Rikkes I)","2026-09-28","2026-09-29","BBPMP Provinsi Jawa Timur"],
["Tes Kesamaptaan Jasmani dan Bela Diri Polri","2026-10-06","2026-10-07","Lapangan Atletik Dispora Jawa Timur"],
["Simulasi dan Tes CAT Psikologi","2026-10-12","2026-10-13","Tempat sesuai Sprin"],
["Simulasi dan Tes CAT TPK dan TKK","2026-10-15","2026-10-16","Tempat sesuai Sprin"],
["Treadmill Test Tingkat Panda","2026-10-30","2026-10-30","Tempat sesuai Sprin"]
].map(([title,start,end,place])=>({id:id(),title,start,end,place,spdNumber:"",spdDate:"",locationType:"luar",report:"",photos:[]}));
return p;
}
function current(){return state.projects.find(x=>x.id===state.activeId)||state.projects[0];}
function load(){try{const v=JSON.parse(localStorage.getItem(KEY)||"null");if(v&&Array.isArray(v.projects)&&v.projects.length){state.projects=v.projects;state.activeId=v.activeId;}}catch(e){}
if(!state.projects.length){const s=sample();state.projects=[s];state.activeId=s.id;save();}
if(!state.projects.some(x=>x.id===state.activeId))state.activeId=state.projects[0].id;
for(const p of state.projects){p.activities=p.activities||[];p.staff=p.staff||[];p.templateTypes=p.templateTypes||[];p.activities.forEach(a=>{a.photos=a.photos||[];});}}
function nav(view){state.view=view;document.getElementById("sidebar").classList.remove("open");render();window.scrollTo({top:0,behavior:"smooth"});}
function render(){document.getElementById("nav").innerHTML=NAV.map(([v,ico,label])=>'<button class="nav-btn '+(state.view===v?"active":"")+'" data-nav="'+v+'"><span style="font-size:19px;width:22px;text-align:center">'+ico+'</span>'+label+'</button>').join("");
document.getElementById("breadcrumb").textContent=(NAV.find(x=>x[0]===state.view)||NAV[0])[2];
const fn=(window.PamViews||{})[state.view];document.getElementById("screen").innerHTML=fn?fn(current()):'<div class="loading-shell">Memuat antarmuka…</div>';if(state.view==="photos"&&window.PamActions)window.PamActions.hydrate();}
const head=(label,title,sub,right="")=>'<div class="page-heading"><div><div class="eyebrow">'+esc(label)+'</div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+right+'</div>';
const card=(title,children,sub="")=>'<section class="card form-card"><div class="form-title"><span>'+esc(title)+'</span><span class="form-subtitle">'+esc(sub)+'</span></div>'+children+'</section>';
const field=(label,key,value,opts={})=>'<div class="field '+(opts.full?"full":"")+'"><label>'+esc(label)+'</label>'+(opts.type==="textarea"?'<textarea data-field="'+key+'">'+esc(value)+'</textarea>':opts.type==="select"?'<select data-field="'+key+'">'+opts.options.map(o=>'<option value="'+esc(o[0])+'" '+(String(o[0])===String(value)?"selected":"")+'>'+esc(o[1])+'</option>').join("")+'</select>':'<input data-field="'+key+'" type="'+(opts.type||"text")+'" value="'+esc(value)+'" placeholder="'+esc(opts.placeholder||"")+'">')+'</div>';
const activityField=(a,label,key,opts={})=>'<div class="field '+(opts.full?"full":"")+'"><label>'+esc(label)+'</label>'+(opts.select?'<select data-act="'+esc(a.id)+'" data-key="'+key+'">'+opts.select.map(o=>'<option value="'+esc(o[0])+'" '+(o[0]===a[key]?"selected":"")+'>'+esc(o[1])+'</option>').join("")+'</select>':opts.textarea?'<textarea data-act="'+esc(a.id)+'" data-key="'+key+'">'+esc(a[key]||"")+'</textarea>':'<input data-act="'+esc(a.id)+'" data-key="'+key+'" type="'+(opts.type||"text")+'" value="'+esc(a[key]||"")+'" placeholder="'+esc(opts.placeholder||"")+'">')+'</div>';
const staffField=(s,label,key)=>'<div class="field"><label>'+esc(label)+'</label><input data-staff="'+esc(s.id)+'" data-key="'+key+'" value="'+esc(s[key]||"")+'"></div>';
const empty=(title,text,action="add-activity")=>'<div class="empty"><div class="big">▧</div><h3>'+esc(title)+'</h3><p>'+esc(text)+'</p><button class="btn btn-primary" data-action="'+action+'">＋ Tambah Data</button></div>';
function create(demo=false){const p=demo?sample():blank();state.projects.unshift(p);state.activeId=p.id;save();nav("detail");toast(demo?"Contoh PAG 2026 dibuat, lengkapi identitas dan Sprin.":"PAMWAS baru dibuat.");}
function duplicate(projectId){const orig=state.projects.find(x=>x.id===projectId);if(!orig)return;const p=JSON.parse(JSON.stringify(orig));p.id=id();p.title+=" (Salinan)";p.activities.forEach(a=>{a.id=id();a.photos=[];});p.staff.forEach(s=>s.id=id());p.templateTypes=[];state.projects.unshift(p);state.activeId=p.id;save();nav("detail");toast("Proyek disalin tanpa foto.");}
function updateInput(t){const p=current();if(t.dataset.field){const k=t.dataset.field;if(k==="templateType"){state.templateType=t.value;return;}p[k]=k==="rate"?Math.max(0,Number(t.value)||0):t.value;save();}
else if(t.dataset.staff){const s=p.staff.find(x=>x.id===t.dataset.staff);if(s){s[t.dataset.key]=t.value;save();}}
else if(t.dataset.act){const a=p.activities.find(x=>x.id===t.dataset.act);if(a){a[t.dataset.key]=t.value;save();}}}
window.Pam={Docs,esc,id,NAV,state,toast,save,blank,sample,current,load,nav,render,head,card,field,activityField,staffField,empty,create,duplicate,updateInput};
})();