/* PAMWAS Studio actions: editing, exports, local photo & template storage */
(function(){
"use strict";
const P=window.Pam,D=P.Docs;
const get=()=>P.current(),S=P.state;
function stopLoading(btn){const value=btn.textContent;btn.disabled=true;btn.textContent="Memproses…";return ()=>{btn.disabled=false;btn.textContent=value;};}
function dbOpen(){return new Promise((ok,bad)=>{const req=indexedDB.open("pamwas_studio_assets",1);req.onupgradeneeded=()=>{const db=req.result;["photos","templates"].forEach(n=>{if(!db.objectStoreNames.contains(n))db.createObjectStore(n);});};req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error);});}
async function storageGet(store,key){const db=await dbOpen();return new Promise((ok,bad)=>{const t=db.transaction(store,"readonly"),r=t.objectStore(store).get(key);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>bad(r.error);t.oncomplete=()=>db.close();});}
async function storagePut(store,key,value){const db=await dbOpen();return new Promise((ok,bad)=>{const t=db.transaction(store,"readwrite");t.objectStore(store).put(value,key);t.oncomplete=()=>{db.close();ok();};t.onerror=()=>bad(t.error);});}
async function storageDelete(store,key){const db=await dbOpen();return new Promise((ok,bad)=>{const t=db.transaction(store,"readwrite");t.objectStore(store).delete(key);t.oncomplete=()=>{db.close();ok();};t.onerror=()=>bad(t.error);});}
window.PamImages={read:id=>storageGet("photos",id)};
window.PamTemplates={get:type=>storageGet("templates",get().id+"_"+type),put:(type,bytes)=>storagePut("templates",get().id+"_"+type,bytes),remove:type=>storageDelete("templates",get().id+"_"+type)};
function downloadJson(){const payload={version:1,created:new Date().toISOString(),activeId:S.activeId,projects:S.projects,note:"Foto dan template tidak masuk backup JSON. Data foto tersimpan di browser."};D.dl(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),"PAMWAS_STUDIO_CADANGAN.json");}
async function importJson(file){const raw=await file.text(),input=JSON.parse(raw);if(!Array.isArray(input.projects)||!input.projects.length)throw Error("File bukan cadangan proyek PAMWAS.");
if(!confirm("Impor "+input.projects.length+" proyek? File ini ditambahkan tanpa menghapus proyek sekarang."))return;
const records=input.projects.map(o=>{const a=JSON.parse(JSON.stringify(o));a.id=P.id();a.staff=(a.staff||[]).map(x=>({...x,id:P.id()}));a.activities=(a.activities||[]).map(x=>({...x,id:P.id(),photos:[]}));a.templateTypes=[];return a;});
S.projects=[...records,...S.projects];S.activeId=records[0].id;P.save();P.nav("projects");P.toast(records.length+" proyek diimpor. Foto tidak ikut.");}
async function word(type,button){
 const restore=stopLoading(button);try{
  const p=get(),warnings=D.runDocValidation(p,type);
  if(warnings.length&&!confirm("Data belum lengkap:\n• "+warnings.join("\n• ")+"\n\nTetap ekspor draf Word?"))return;
  const blob=await D.makeDocx(type,p);D.dl(blob,D.safeFile(p.title)+"_"+type.toUpperCase()+".docx");P.toast("Dokumen Word berhasil dibuat.");
 }catch(err){console.error(err);P.toast("Ekspor gagal: "+err.message);}finally{restore();}
}
async function zipAll(button){
const restore=stopLoading(button);
try{
if(!window.JSZip||!window.docx)throw Error("Pustaka Word / ZIP belum termuat. Periksa internet.");
const warnings=[...new Set(D.TYPES.flatMap(t=>D.runDocValidation(get(),t.id)))];
const prompt="Unduh delapan jenis dokumen sekaligus? Perwabku mungkin berisi banyak halaman."+(warnings.length?"\n\nData yang perlu dilengkapi:\n• "+warnings.join("\n• ")+"\n\nTetap lanjut sebagai draf?":"");
if(!confirm(prompt))return;
const zip=new window.JSZip(),errors=[];
for(const t of D.TYPES){try{zip.file(D.safeFile(t.title)+".docx",await D.makeDocx(t.id,get()));}catch(e){errors.push(t.id+": "+e.message);}}
zip.file("BACA_DULU.txt","PAMWAS STUDIO\nProyek: "+get().title+"\nTotal: "+D.rup(D.total(get()))+"\n\nDOKUMEN HARUS DIPERIKSA SEBELUM DIGUNAKAN.\nPastikan nomor, pejabat dan dasar hukum disahkan.\n"+(errors.length?"Gagal: "+errors.join("; "):""));
D.dl(await zip.generateAsync({type:"blob"}),D.safeFile(get().title)+"_DOKUMEN.zip");
P.toast("Paket dokumen berhasil dibuat."+(errors.length?" "+errors.length+" jenis gagal; lihat BACA_DULU.txt.":""));
}catch(e){console.error(e);P.toast("Paket gagal: "+e.message);}finally{restore();}
}
async function encodePhoto(file){return new Promise((ok,bad)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const scale=Math.min(1,1600/im.width),w=Math.max(1,Math.round(im.width*scale)),h=Math.max(1,Math.round(im.height*scale));const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.getContext("2d").drawImage(im,0,0,w,h);URL.revokeObjectURL(u);ok({data:canvas.toDataURL("image/jpeg",.88),w,h});};im.onerror=()=>{URL.revokeObjectURL(u);bad(Error("Foto tidak bisa dibaca."));};im.src=u;});}
async function addPhotos(aid,files){const a=get().activities.find(x=>x.id===aid);if(!a)return;let count=0;
for(const file of files){if(!/^image\/(png|jpeg|webp)$/.test(file.type))continue;
try{const res=await encodePhoto(file),pid=P.id();await storagePut("photos",pid,res.data);a.photos=a.photos||[];a.photos.push({id:pid,name:file.name,w:res.w,h:res.h});count++;}catch(e){P.toast("Foto gagal disimpan: "+e.message);}}
P.save();P.render();P.toast(count+" foto tersimpan pada kegiatan.");
}
function hydrate(){document.querySelectorAll("[data-photo-id]").forEach(async elem=>{const img=await storageGet("photos",elem.dataset.photoId).catch(()=>null);if(img)elem.src=img;});}
function closeModal(){document.getElementById("modal-root").innerHTML="";}
async function showStamp(aid,pid){
const a=get().activities.find(x=>x.id===aid),photo=a?.photos.find(x=>x.id===pid);if(!photo)return;
document.getElementById("modal-root").innerHTML='<div class="modal-overlay"><div class="modal"><h2>Tambahkan Timestamp Kegiatan</h2><div class="hint warning">Timestamp ini keterangan waktu pelaksanaan yang Anda input, bukan EXIF kamera atau jam pengambilan foto yang terverifikasi.</div><div class="field-grid" style="margin-top:18px"><div class="field"><label>Tanggal kegiatan</label><input id="stamp-date" type="date" value="'+P.esc(a.start)+'"></div><div class="field"><label>Jam HH:MM:SS</label><input id="stamp-time" placeholder="08:00:00" value="08:00:00"></div><div class="field full"><label>Alamat / tempat kegiatan</label><textarea id="stamp-place">'+P.esc(a.place)+'</textarea></div></div><div class="modal-actions"><button class="btn btn-outline" data-action="close-modal">Batal</button><button class="btn btn-primary" data-action="apply-stamp" data-id="'+pid+'" data-actid="'+aid+'">Simpan & Unduh JPG</button></div></div></div>';
}
function dataUrlBlob(data){const a=data.split(","),mime=a[0].match(/:(.*?);/)[1],str=atob(a[1]),bytes=new Uint8Array(str.length);for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);return new Blob([bytes],{type:mime});}
async function applyStamp(aid,pid){
const a=get().activities.find(x=>x.id===aid),photo=a?.photos.find(x=>x.id===pid);if(!photo)return;
const date=document.getElementById("stamp-date").value,time=document.getElementById("stamp-time").value.trim(),place=document.getElementById("stamp-place").value.trim();
if(!date||!/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time)){P.toast("Isi tanggal dan jam format HH:MM:SS.");return;}
const src=await storageGet("photos",pid);if(!src)throw Error("Foto tidak ditemukan.");
const image=new Image();image.src=src;await image.decode();
const canvas=document.createElement("canvas");canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0);
const W=canvas.width,H=canvas.height,size=Math.max(13,Math.round(W*.028)),lines=[D.fmtDate(date)+" "+time,...place.split(/\n|,\s*/).filter(Boolean).slice(0,4)],height=lines.length*(size+5)+26;
const grad=ctx.createLinearGradient(0,H-height*1.8,0,H);grad.addColorStop(0,"rgba(0,0,0,0)");grad.addColorStop(1,"rgba(0,0,0,.68)");ctx.fillStyle=grad;ctx.fillRect(0,H-height*1.8,W,height*1.8);
ctx.font=size+"px Arial";ctx.textAlign="right";ctx.textBaseline="bottom";ctx.lineWidth=Math.max(2,size*.1);ctx.strokeStyle="#222";ctx.fillStyle="#fff";
for(let i=lines.length-1;i>=0;i--){const y=H-18-(lines.length-1-i)*(size+5);ctx.strokeText(lines[i],W-22,y);ctx.fillText(lines[i],W-22,y);}
const out=canvas.toDataURL("image/jpeg",.94),newId=P.id();await storagePut("photos",newId,out);await storageDelete("photos",pid);photo.id=newId;photo.stamp=date+" "+time;photo.w=W;photo.h=H;P.save();closeModal();P.render();D.dl(dataUrlBlob(out),D.safeFile(a.title)+"_TIMESTAMP.jpg");P.toast("Timestamp tersimpan. Foto diunduh tanpa peta.");
}
async function saveTemplate(){const input=document.getElementById("template-upload-input"),file=input?.files?.[0];if(!file)throw Error("Pilih file .docx yang berisi placeholder.");if(!file.name.toLowerCase().endsWith(".docx"))throw Error("Hanya .docx yang diterima.");
await window.PamTemplates.put(S.templateType,await file.arrayBuffer());if(!get().templateTypes.includes(S.templateType))get().templateTypes.push(S.templateType);P.save();P.render();P.toast("Template berhasil disimpan di browser.");}
function eventAction(name,b){
const p=get(),pid=b.dataset.id,aid=b.dataset.actid;
switch(name){
case "new-project":P.create();return;
case "load-sample":P.create(true);return;
case "duplicate-project":P.duplicate(pid);return;
case "select-project":S.activeId=pid;P.save();P.nav("dashboard");return;
case "delete-project":if(S.projects.length===1){P.toast("Simpan minimal satu proyek.");return;}if(confirm("Hapus proyek ini?")){S.projects=S.projects.filter(x=>x.id!==pid);if(S.activeId===pid)S.activeId=S.projects[0].id;P.save();P.render();}return;
case "add-staff":p.staff.push({id:P.id(),name:"",rank:"",nrp:"",position:""});P.save();P.nav("staff");return;
case "delete-staff":if(confirm("Hapus personel ini?")){p.staff=p.staff.filter(x=>x.id!==pid);P.save();P.render();}return;
case "add-activity":p.activities.push({id:P.id(),title:"",start:"",end:"",place:"",locationType:"luar",spdNumber:"",spdDate:"",report:"",photos:[]});P.save();P.nav("activities");return;
case "delete-activity":if(confirm("Hapus kegiatan ini?")){p.activities=p.activities.filter(x=>x.id!==pid);P.save();P.render();}return;
case "copy-activity":{const a=p.activities.find(x=>x.id===pid);if(a){const copy=JSON.parse(JSON.stringify(a));copy.id=P.id();copy.photos=[];copy.title+=" (Salinan)";p.activities.push(copy);P.save();P.render();}}return;
case "preview":S.previewType=b.dataset.type;P.nav("preview");return;
case "download-doc":return word(b.dataset.type,b);
case "export-all":return zipAll(b);
case "print-preview":window.print();return;
case "export-json":downloadJson();return;
case "import-json":document.getElementById("import-json-file").click();return;
case "save-template":return saveTemplate();
case "remove-template":if(confirm("Hapus template untuk jenis ini?"))return window.PamTemplates.remove(S.templateType).then(()=>{p.templateTypes=p.templateTypes.filter(x=>x!==S.templateType);P.save();P.render();});return;
case "stamp-photo":return showStamp(aid,pid);
case "apply-stamp":return applyStamp(aid,pid);
case "delete-photo":if(confirm("Hapus foto dari penyimpanan?"))return storageDelete("photos",pid).then(()=>{const a=p.activities.find(x=>x.id===aid);a.photos=a.photos.filter(x=>x.id!==pid);P.save();P.render();});return;
case "close-modal":closeModal();return;
}
}
document.addEventListener("click",async e=>{
const navBtn=e.target.closest("[data-nav]");if(navBtn){P.nav(navBtn.dataset.nav);return;}
const b=e.target.closest("[data-action]");if(!b)return;
try{await eventAction(b.dataset.action,b);}catch(err){console.error(err);P.toast("Gagal: "+err.message);}
});
document.addEventListener("input",e=>{if(e.target.matches("[data-field],[data-staff],[data-act]"))P.updateInput(e.target);});
document.addEventListener("change",async e=>{
const t=e.target;
try{
if(t.id==="import-json-file"&&t.files?.length){await importJson(t.files[0]);t.value="";return;}
if(t.matches("[data-upload]")){await addPhotos(t.dataset.upload,[...t.files]);return;}
if(t.matches("[data-field],[data-staff],[data-act]")){P.updateInput(t);if(t.dataset.field!=="templateType")P.render();}
}catch(err){console.error(err);P.toast("Gagal: "+err.message);}
});
document.getElementById("mobile-menu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
window.PamActions={hydrate};P.load();P.render();
})();