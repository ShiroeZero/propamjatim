/* PAMWAS Studio document generation. Runs entirely in the browser. */
(function(){
"use strict";
const LEGAL_DEFAULT="Undang-Undang Nomor 2 Tahun 2002 tentang Kepolisian Negara Republik Indonesia sebagaimana telah beberapa kali diubah terakhir dengan Undang-Undang Nomor 5 Tahun 2026 tentang Perubahan Ketiga atas Undang-Undang Nomor 2 Tahun 2002 tentang Kepolisian Negara Republik Indonesia";
const TYPES=[
{id:"nd",title:"Nota Dinas Anggaran",sub:"Pengajuan anggaran dan lampiran rincian luar mako",icon:"▤"},
{id:"rekap",title:"Rekap Penarikan Harian",sub:"Per tanggal, jumlah personel, tarif, dan akumulasi",icon:"▦"},
{id:"absen",title:"Daftar Absensi PAMWAS",sub:"Satu kegiatan per lembar; dua kolom TTD untuk dua hari",icon:"☷"},
{id:"spd",title:"Surat Perintah Perjalanan Dinas",sub:"SPD per kegiatan luar mako — periksa nomor dan pengesahan",icon:"◇"},
{id:"perwabku",title:"Perwabku / Jaldis",sub:"Rekap biaya, rincian per orang, nominatif, dan belanja",icon:"▣"},
{id:"nominatif",title:"Daftar Nominatif",sub:"Daftar nama penerima dan uang harian per kegiatan",icon:"≡"},
{id:"lapgas",title:"Laporan Hasil Pelaksanaan",sub:"BAB I–V sesuai uraian yang Anda masukkan",icon:"▧"},
{id:"lampiran",title:"Lampiran Dokumentasi",sub:"Judul kegiatan dan foto yang Anda unggah",icon:"▥"}
];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rup=n=>"Rp"+(Number(n)||0).toLocaleString("id-ID");
const toDate=s=>s?new Date(s+"T12:00:00"):null;
const fmtDate=s=>s?toDate(s).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"................";
const fmtShort=s=>s?toDate(s).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}):"—";
function daysBetween(a,b){
 if(!a)return [];
 let start=Date.parse(a+"T12:00:00Z"),end=Date.parse((b||a)+"T12:00:00Z");
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return [];
 const values=[];
 for(let t=start;t<=end&&values.length<366;t+=86400000)values.push(new Date(t).toISOString().slice(0,10));
 return values;
}
function activityDates(a){return daysBetween(a.start,a.end);}
function external(p){return (p.activities||[]).filter(a=>a.locationType==="luar");}
function totalDays(p){return external(p).reduce((s,a)=>s+activityDates(a).length,0);}
function daily(p){return (Number(p.rate)||0)*(p.staff||[]).length;}
function total(p){return daily(p)*totalDays(p);}
function moneyWords(n){
const names=["","satu","dua","tiga","empat","lima","enam","tujuh","delapan","sembilan","sepuluh","sebelas"];
function words(x){x=Math.floor(x);if(x<12)return names[x];if(x<20)return words(x-10)+" belas";if(x<100)return words(Math.floor(x/10))+" puluh "+words(x%10);if(x<200)return "seratus "+words(x-100);if(x<1000)return words(Math.floor(x/100))+" ratus "+words(x%100);if(x<2000)return "seribu "+words(x-1000);if(x<1000000)return words(Math.floor(x/1000))+" ribu "+words(x%1000);if(x<1000000000)return words(Math.floor(x/1000000))+" juta "+words(x%1000000);return words(Math.floor(x/1000000000))+" miliar "+words(x%1000000000);}
return (Number(n)===0?"nol":words(n).replace(/\s+/g," ").trim())+" rupiah";
}
function eachDay(p){
const rows=[];
for(const a of external(p)){for(const date of activityDates(a)){rows.push({date,activity:a,nominal:daily(p),cumulative:0});}}
rows.sort((x,y)=>x.date.localeCompare(y.date));
let running=0;
for(const row of rows){running+=row.nominal;row.cumulative=running;}
return rows;
}
function runDocValidation(p,type){
const errors=[];
if(!p.title)errors.push("Nama kegiatan belum diisi");
if(!p.sprin)errors.push("Nomor Sprin internal belum diisi");
if(["nd","rekap","spd","nominatif","perwabku"].includes(type)&&!external(p).length)errors.push("Belum ada kegiatan luar mako");
if(["nd","rekap","spd","nominatif","perwabku"].includes(type)&&!p.staff.length)errors.push("Personel belum diisi");
if(["nd","rekap","absen","spd","nominatif","perwabku"].includes(type)&&p.staff.some(s=>!s.name||!s.rank||!s.nrp))errors.push("Ada nama, pangkat atau NRP personel yang belum lengkap");
if(type==="spd"&&external(p).some(a=>!a.spdNumber))errors.push("Ada nomor SPD yang belum diisi");
if(type==="lapgas"&&!(p.chapter3||p.chapter5))errors.push("Narasi BAB III/BAB V belum lengkap");
return errors;
}
function dl(blob,filename){const a=document.createElement("a");const url=URL.createObjectURL(blob);a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);}
const safeFile=s=>String(s||"PAMWAS").normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,60);
function tableRows(p){
 return eachDay(p).map((row,i)=>[String(i+1),fmtDate(row.date),row.activity.title,row.activity.place,String(p.staff.length),rup(p.rate),rup(row.nominal),rup(row.cumulative)]);
}
async function customTemplate(type,p){
const buf=await window.PamTemplates.get(type);
if(!buf)return null;
if(typeof window.PizZip!=="function"||typeof window.docxtemplater!=="function")throw Error("PizZip atau Docxtemplater tidak berhasil dimuat. Periksa koneksi internet.");
const values={judul:p.title,ta:p.year,panda:p.region,kota:p.city,sprin_internal:p.sprin,tanggal_sprin:fmtDate(p.sprinDate),dasar_hukum:p.legal,nomor_nd:p.ndNumber||"........................",tarif:rup(p.rate),jumlah_personel:p.staff.length,jumlah_hari:totalDays(p),total:rup(total(p)),terbilang:moneyWords(total(p)),penandatangan:p.signerName,pangkat_penandatangan:p.signerRank,nrp_penandatangan:p.signerNrp,koordinator:p.supervisorName, kegiatan:external(p).map(a=>({nama:a.title,tanggal:fmtDate(a.start)+" s.d. "+fmtDate(a.end),tempat:a.place,jumlah_hari:activityDates(a).length,subtotal:rup(activityDates(a).length*daily(p)),spd:a.spdNumber||""})),personel:p.staff.map(s=>({nama:s.name,pangkat:s.rank,nrp:s.nrp,jabatan:s.position})),harian:eachDay(p).map(r=>({tanggal:fmtDate(r.date),kegiatan:r.activity.title,tarif:rup(p.rate),jumlah:rup(r.nominal),akumulasi:rup(r.cumulative)}))};
try{
const zip=new PizZip(buf);
const mod=new window.docxtemplater(zip,{paragraphLoop:true,linebreaks:true});
mod.render(values);
return new Blob([mod.getZip().generate({type:"uint8array",compression:"DEFLATE"})],{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
}catch(err){throw Error("Template tidak bisa diisi. Pastikan placeholder sesuai panduan. "+(err.message||""));}
}
async function makeDocx(type,p,options={}){
 if(!window.docx)throw Error("Mesin Word belum termuat. Muat ulang halaman dengan koneksi internet aktif.");
 if(!options.skipTemplate){const tmpl=await customTemplate(type,p);if(tmpl)return tmpl;}
 const D=window.docx;
 const {Document,Paragraph,TextRun,Table,TableRow,TableCell,AlignmentType,WidthType,BorderStyle,PageBreak,ImageRun}=D;
 const P=(txt="",opts={})=>new Paragraph({spacing:{after:opts.after===undefined?120:opts.after,line:270},alignment:opts.center?AlignmentType.CENTER:opts.right?AlignmentType.RIGHT:opts.justify?AlignmentType.JUSTIFIED:AlignmentType.LEFT,children:[new TextRun({text:String(txt),bold:!!opts.bold,size:opts.size||22,font:"Arial",underline:opts.underline?{}:undefined})]});
 const PAGE=()=>new Paragraph({children:[new PageBreak()]});
 const spacer=(n=1)=>Array.from({length:n},()=>P("",{after:90}));
 const title=(t,sz=24)=>P(t,{center:true,bold:true,size:sz,after:100});
 const H=()=>[P("KEPOLISIAN NEGARA REPUBLIK INDONESIA",{center:true,bold:true,size:22,after:0}),P("DAERAH JAWA TIMUR",{center:true,bold:true,size:22,after:0}),P("BIDANG PROFESI DAN PENGAMANAN",{center:true,bold:true,size:22,after:90}),new Paragraph({border:{bottom:{color:"000000",style:BorderStyle.SINGLE,size:9}},spacing:{after:250},children:[new TextRun({text:" "})]})];
 function signature(who="signer"){const supervisor=who==="supervisor";const commander=who==="commander";const name=commander?p.commanderName:supervisor?p.supervisorName:p.signerName;const rank=commander?p.commanderRank:supervisor?p.supervisorRank:p.signerRank;const nrp=commander?p.commanderNrp:supervisor?p.supervisorNrp:p.signerNrp;const role=commander?"KABIDPROPAM POLDA JATIM":supervisor?"PERWIRA PENGAWAS":"KASUBBAGRENMIN BIDPROPAM POLDA JATIM";return [P((p.city||"Surabaya")+", ........................ "+p.year,{right:true}),P(role,{right:true,bold:true}),...spacer(3),P(name||"..................................",{right:true,bold:true,underline:true}),P((rank||"")+" NRP "+(nrp||"................"),{right:true})];}
 const cell=(val,opts={})=>new TableCell({margins:{top:100,bottom:100,left:95,right:95},children:[P(val,{size:opts.size||18,center:!!opts.center,bold:!!opts.bold,after:0})]});
 const T=(head,rows)=>new Table({width:{size:9300,type:WidthType.DXA},rows:[new TableRow({tableHeader:true,children:head.map(v=>cell(v,{bold:true,center:true,size:17}))}),...rows.map(r=>new TableRow({children:r.map(v=>cell(v,{size:17}))}))]});
 const rate=Number(p.rate)||0;
 const scope=external(p);const people=p.staff||[];
 const b=[];
 if(type==="nd"){
   b.push(...H(),title("NOTA DINAS",26),P("Nomor : "+(p.ndNumber||"B/ND-........../........../"+p.year+"/Subbagrenmin"),{center:true}),...spacer(1));
   b.push(P("Kepada   : Yth. Kabidpropam Polda Jatim"),P("Dari        : Kasubbagrenmin Bidpropam Polda Jatim"),P("Hal          : Pengajuan anggaran PAMWAS "+p.title+"."));
   b.push(...spacer(1),P("1. Rujukan:",{bold:true}),P("    a. "+p.legal,{justify:true}),P("    b. Surat Perintah Kabidpropam Polda Jatim Nomor "+p.sprin+" tanggal "+fmtDate(p.sprinDate)+" tentang pengamanan dan pengawasan "+p.title+".",{justify:true}));
   b.push(P("2. Sehubungan dengan rujukan di atas, bersama ini diajukan anggaran PAMWAS "+p.title+" sebesar "+rup(total(p))+",00 ("+moneyWords(total(p))+"), dengan rincian sebagaimana terlampir.",{justify:true}));
   b.push(P("3. Demikian untuk menjadi maklum."),...spacer(1),...signature(),PAGE(),...H(),title("RINCIAN ANGGARAN PAMWAS"),title(p.title.toUpperCase(),20),...spacer(1));
   b.push(P("1. KEGIATAN DI LUAR MAKO",{bold:true}),P(people.length+" orang × "+totalDays(p)+" hari × uang harian "+rup(rate)+" = "+rup(total(p))+",00",{bold:true}));
   b.push(P("Tanggal pelaksanaan: "+eachDay(p).map(x=>fmtDate(x.date)).join(", ")+"."));
   b.push(...spacer(1),P("JUMLAH TOTAL    = "+rup(total(p))+",00",{bold:true}),P("Terbilang: ("+moneyWords(total(p))+")"),...spacer(1),...signature());
 }else if(type==="rekap"){
   b.push(...H(),title("REKAPITULASI RENCANA PENARIKAN UANG HARIAN"),title("PAMWAS "+p.title.toUpperCase(),19),P("Dasar: "+p.sprin,{size:18}),...spacer(1));
   b.push(T(["NO","TANGGAL","KEGIATAN","ORANG","TARIF","JUMLAH","AKUMULASI"],tableRows(p).map(row=>[row[0],row[1],row[2],row[4],row[5],row[6],row[7]])));
   b.push(...spacer(1),P("TOTAL RENCANA PENARIKAN: "+rup(total(p))+",00",{bold:true}),P("Terbilang: "+moneyWords(total(p))),...spacer(1),...signature());
 }else if(type==="absen"){
   for(let i=0;i<(p.activities||[]).length;i++){
     const a=p.activities[i];const dates=activityDates(a);const groups=[];for(let q=0;q<dates.length;q+=2)groups.push(dates.slice(q,q+2));if(!groups.length)groups.push([a.start]);
     for(let k=0;k<groups.length;k++){
       if(i||k)b.push(PAGE());
       const dayGroup=groups[k];
       b.push(...H(),title("ABSENSI PENGAWASAN DAN PENGAMANAN KEGIATAN"),title(a.title.toUpperCase()+" TANGGAL "+(dates.length===1?fmtDate(a.start):dayGroup.map(fmtDate).join(" DAN ")).toUpperCase(),19),...spacer(1));
       b.push(T(["NO","NAMA","PANGKAT / NRP","JABATAN",...dayGroup.map(d=>"TTD "+fmtShort(d)),"KET"],people.map((s,idx)=>[idx+1,s.name||"................",s.rank+" / "+s.nrp,s.position||"","".padEnd(3," "),...(dayGroup.length===2?[""]:[]),""])));
       b.push(...spacer(1),...signature("supervisor"));
     }
   }
 }else if(type==="spd"){
   const arr=scope.length?scope:[{title:"",start:"",place:""}];
   arr.forEach((a,index)=>{
     if(index)b.push(PAGE());
     b.push(...H(),title("SURAT PERINTAH PERJALANAN DINAS"),P("Nomor : "+(a.spdNumber||"SPD/........../"+p.year),{center:true}),...spacer(1));
     b.push(P("1. Dasar : "+p.sprin),P("2. Maksud perjalanan : PAMWAS "+a.title),P("3. Tempat tujuan : "+a.place),P("4. Tanggal perjalanan : "+fmtDate(a.start)+" s.d. "+fmtDate(a.end||a.start)),P("5. Lama perjalanan : "+activityDates(a).length+" hari"),P("6. Sumber biaya : Anggaran PAMWAS "+p.title),...spacer(1));
     b.push(title("PERSONEL YANG DITUGASKAN",19),T(["NO","NAMA","PANGKAT / NRP","JABATAN"],people.map((s,j)=>[String(j+1),s.name,s.rank+" / "+s.nrp,s.position])));
     b.push(...spacer(1),P("Catatan: nomor SPD dan pejabat penerbit harus dikonfirmasi sesuai dokumen penugasan." ,{size:18}),...spacer(1),...signature("commander"));
   });
 }else if(type==="perwabku"){
   const arr=scope.length?scope:[{title:"",start:"",place:"",spdNumber:""}];
   for(let i=0;i<arr.length;i++){
     const a=arr[i];const n=activityDates(a).length,amt=n*rate,grand=n*daily(p);
     if(i)b.push(PAGE());b.push(...H(),title("REKAPITULASI PENGGUNAAN BIAYA"),title("PAMWAS "+a.title.toUpperCase(),19),P("Berdasarkan SPD Nomor : "+(a.spdNumber||"................")+" Tanggal "+fmtDate(a.spdDate||a.start),{center:true,size:18}),...spacer(1));
     b.push(T(["NO","URAIAN BIAYA","JUMLAH"],[["A","Uang harian "+people.length+" orang × "+n+" hari × "+rup(rate),rup(grand)],["","JUMLAH TOTAL",rup(grand)]]));
     b.push(...spacer(1),P("Terbilang: "+moneyWords(grand)),...signature());
     b.push(PAGE(),...H(),title("DAFTAR NOMINATIF PENERIMAAN BIAYA PERJALANAN DINAS"),title(a.title.toUpperCase(),18),P("Nomor SPD: "+(a.spdNumber||"................"),{center:true}),...spacer(1));
     b.push(T(["NO","NAMA / PANGKAT / NRP","HARI","UANG HARIAN","JUMLAH","TANDA TANGAN"],people.map((s,j)=>[String(j+1),s.name+" / "+s.rank+" / "+s.nrp,String(n),rup(rate),rup(amt),""])));
     b.push(P("TOTAL NOMINATIF: "+rup(grand),{bold:true}),...spacer(1),...signature());
     b.push(PAGE(),...H(),title("RINCIAN ANGGARAN BELANJA PERJALANAN DINAS"),title(a.title.toUpperCase(),18));
     b.push(P("UANG HARIAN : "+people.length+" orang × "+n+" hari × "+rup(rate)+" = "+rup(grand),{bold:true}),...spacer(1),...signature());
     for(let sidx=0;sidx<people.length;sidx++){
       const s=people[sidx];
       b.push(PAGE(),...H(),title("RINCIAN PENGGUNAAN BIAYA PERJALANAN DINAS"),title(a.title.toUpperCase(),18),P("Berdasarkan SPD "+(a.spdNumber||"................"),{center:true,size:18}),...spacer(1));
       b.push(P("Nama       : "+s.name),P("Pangkat  : "+s.rank+" / "+s.nrp),P("Jabatan  : "+s.position),P("Tanggal : "+fmtDate(a.start)+" s.d. "+fmtDate(a.end||a.start)),...spacer(1));
       b.push(T(["NO","PERINCIAN BIAYA","JUMLAH","KETERANGAN"],[["1","Uang harian "+n+" hari × "+rup(rate),rup(amt),""],["","TOTAL",rup(amt),""]]));
       b.push(...spacer(1),...signature("supervisor"));
     }
   }
 }else if(type==="nominatif"){
   for(let i=0;i<scope.length;i++){
     const a=scope[i];if(i)b.push(PAGE());const n=activityDates(a).length;
     b.push(...H(),title("DAFTAR NOMINATIF PENERIMAAN UANG HARIAN"),title(a.title.toUpperCase(),19),P("Nomor SPD: "+(a.spdNumber||"................"),{center:true}),...spacer(1));
     b.push(T(["NO","NAMA","PANGKAT / NRP","HARI","TARIF","JUMLAH","TTD"],people.map((s,j)=>[j+1,s.name,s.rank+" / "+s.nrp,n,rup(rate),rup(n*rate),""])));
     b.push(P("JUMLAH: "+rup(n*daily(p)),{bold:true}),...spacer(1),...signature());
   }
 }else if(type==="lapgas"){
   b.push(...H(),...spacer(2),title("LAPORAN HASIL PELAKSANAAN TUGAS",30),title(p.title.toUpperCase(),24),...spacer(4),P("DASAR : "+p.sprin,{center:true}),...spacer(4),...signature("supervisor"),PAGE());
   b.push(...H(),title("BAB I"),title("PENDAHULUAN"),P(p.chapter1||"Latar belakang dan tujuan pelaksanaan PAMWAS perlu diisi berdasarkan surat perintah dan laporan kegiatan.",{justify:true}),...spacer(1),title("BAB II"),title("DASAR DAN TUGAS"),P("Surat Perintah "+p.sprin+" tanggal "+fmtDate(p.sprinDate)+" tentang "+p.title+".",{justify:true}),P(p.chapter2||"Tugas pengawasan dan pengamanan sesuai surat perintah.",{justify:true}),...spacer(1),title("BAB III"),title("PELAKSANAAN PENGAWASAN"),P(p.chapter3||"[Narasi BAB III belum diisi]",{justify:true}));
   b.push(PAGE(),...H(),title("BAB IV"),title("HASIL PELAKSANAAN KEGIATAN"));
   p.activities.forEach((a,i)=>{b.push(P((i+1)+". "+a.title,{bold:true}),P("Waktu : "+fmtDate(a.start)+(a.end&&a.end!==a.start?" s.d. "+fmtDate(a.end):"")),P("Tempat : "+a.place),P(a.report||"[Uraian hasil kegiatan belum diisi]"),...spacer(1));});
   b.push(...spacer(1),title("BAB V"),title("PENUTUP"),P(p.chapter5||"[Kesimpulan dan saran belum diisi]",{justify:true}),...spacer(1),...signature("supervisor"));
 }else if(type==="lampiran"){
   b.push(...H(),title("LAMPIRAN DOKUMENTASI KEGIATAN"),title(p.title.toUpperCase(),19));
   for(let i=0;i<p.activities.length;i++){
     const a=p.activities[i];if(i)b.push(PAGE());
     b.push(...spacer(1),title((i+1)+". "+a.title.toUpperCase(),20),P(fmtDate(a.start)+" s.d. "+fmtDate(a.end||a.start),{center:true}),...spacer(1));
     const imgs=(a.photos||[]);
     if(!imgs.length)b.push(P("[Foto dokumentasi kegiatan belum diunggah]",{center:true}));
     for(const img of imgs){
       let asset=await window.PamImages.read(img.id);
       if(!asset){b.push(P("[Foto tidak ditemukan dalam penyimpanan browser]"));continue;}
       try{
         const base64=asset.split(",")[1];const raw=atob(base64);const bytes=new Uint8Array(raw.length);for(let k=0;k<raw.length;k++)bytes[k]=raw.charCodeAt(k);
         b.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:180},children:[new ImageRun({data:bytes,transformation:{width:475,height:Math.round(475*(img.h||3)/(img.w||4))},type:"jpg"})]}));
       }catch(e){b.push(P("[Foto tidak dapat disisipkan: "+img.name+"]"));}
     }
   }
 }else{throw Error("Jenis dokumen tidak dikenali: "+type);}
 if(!b.length)b.push(P("Belum ada data untuk dokumen ini."));
 const doc=new Document({creator:"PAMWAS Studio",title:TYPES.find(x=>x.id===type)?.title||type,styles:{default:{document:{run:{font:"Arial",size:22},paragraph:{spacing:{line:276}}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1000,bottom:1000,left:950,right:950}}},children:b}]});
 return D.Packer.toBlob(doc);
}
function preview(type,p){
const h=s=>esc(s);const sign=name=>'<div class="sign">'+h(p.city||"Surabaya")+', ....................... '+h(p.year)+'<br>'+h(name==="supervisor"?"PERWIRA PENGAWAS":name==="commander"?"KABIDPROPAM POLDA JATIM":"KASUBBAGRENMIN BIDPROPAM POLDA JATIM")+'<br><br><br><u><b>'+h(name==="supervisor"?p.supervisorName:name==="commander"?p.commanderName:p.signerName)+'</b></u><br>'+h(name==="supervisor"?p.supervisorRank:name==="commander"?p.commanderRank:p.signerRank)+'</div>';
const head='<div class="letterhead">KEPOLISIAN NEGARA REPUBLIK INDONESIA<br>DAERAH JAWA TIMUR<br>BIDANG PROFESI DAN PENGAMANAN</div>';
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(v=>'<th>'+h(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+h(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
let html=head;
if(type==="nd"){
 html+='<div class="official-title">NOTA DINAS</div><p style="text-align:center">Nomor: '+h(p.ndNumber||"B/ND-.........../.........../"+p.year)+'</p><p>Kepada : Yth. Kabidpropam Polda Jatim<br>Dari : Kasubbagrenmin Bidpropam Polda Jatim<br>Hal : Pengajuan anggaran '+h(p.title)+'</p><p><b>1. Rujukan:</b></p><p>a. '+h(p.legal)+'</p><p>b. Surat Perintah Kabidpropam Polda Jatim Nomor '+h(p.sprin)+' tanggal '+h(fmtDate(p.sprinDate))+'.</p><p>2. Sehubungan dengan rujukan di atas, diajukan anggaran sebesar <b>'+h(rup(total(p)))+'</b> ('+h(moneyWords(total(p)))+'), dengan rincian sebagaimana terlampir.</p><p>3. Demikian untuk menjadi maklum.</p>'+sign();
 html+='<div class="page-break">'+head+'<div class="official-title">RINCIAN ANGGARAN PAMWAS</div><h2>'+h(p.title)+'</h2><p><b>KEGIATAN DI LUAR MAKO</b></p><p>'+p.staff.length+' orang × '+totalDays(p)+' hari × '+h(rup(p.rate))+' = <b>'+h(rup(total(p)))+'</b></p><p>Tanggal: '+h(eachDay(p).map(v=>fmtDate(v.date)).join(", "))+'</p><p><b>JUMLAH TOTAL : '+h(rup(total(p)))+'</b></p><p>Terbilang: '+h(moneyWords(total(p)))+'</p>'+sign()+'</div>';
}else if(type==="rekap"){
html+='<div class="official-title">REKAPITULASI RENCANA PENARIKAN UANG HARIAN</div><h2>'+h(p.title)+'</h2>'+table(["No","Tanggal","Kegiatan","Orang","Tarif","Jumlah","Akumulasi"],tableRows(p).map(r=>[r[0],r[1],r[2],r[4],r[5],r[6],r[7]]))+'<p><b>Total: '+h(rup(total(p)))+'</b></p>'+sign();
}else if(type==="absen"){
p.activities.forEach((a,i)=>{if(i)html+='<div class="page-break">'+head;const dd=activityDates(a);html+='<div class="official-title">ABSENSI PENGAWASAN DAN PENGAMANAN KEGIATAN</div><h2>'+h(a.title)+'<br>'+h(fmtDate(a.start))+' s.d. '+h(fmtDate(a.end||a.start))+'</h2>'+table(["No","Nama","Pangkat / NRP","Jabatan",...dd.slice(0,2).map(fmtShort),"Ket"],p.staff.map((s,n)=>[n+1,s.name,s.rank+" / "+s.nrp,s.position,...dd.slice(0,2).map(()=>""),""]))+sign("supervisor");if(i)html+='</div>';});
}else if(type==="nominatif"||type==="perwabku"||type==="spd"){
external(p).forEach((a,i)=>{if(i)html+='<div class="page-break">'+head;html+='<div class="official-title">'+(type==="spd"?"SURAT PERINTAH PERJALANAN DINAS":type==="nominatif"?"DAFTAR NOMINATIF":"REKAPITULASI PENGGUNAAN BIAYA")+'</div><h2>'+h(a.title)+'</h2><p>SPD: '+h(a.spdNumber||"Belum diisi")+'<br>Tanggal: '+h(fmtDate(a.start))+' s.d. '+h(fmtDate(a.end||a.start))+'<br>Lokasi: '+h(a.place)+'</p>'+table(type==="spd"?["No","Nama","Pangkat / NRP","Jabatan"]:["No","Nama","Hari","Tarif","Jumlah","TTD"],p.staff.map((s,n)=>type==="spd"?[n+1,s.name,s.rank+" / "+s.nrp,s.position]:[n+1,s.name,activityDates(a).length,rup(p.rate),rup(p.rate*activityDates(a).length),""]))+'<p><b>Total: '+h(rup(activityDates(a).length*daily(p)))+'</b></p>'+sign(type==="spd"?"commander":undefined);if(i)html+='</div>';});
}else if(type==="lapgas"){
 html+='<h1>LAPORAN HASIL PELAKSANAAN TUGAS</h1><h2>'+h(p.title)+'</h2><h2>BAB I - PENDAHULUAN</h2><p>'+h(p.chapter1||"[Belum diisi]")+'</p><h2>BAB II - DASAR DAN TUGAS</h2><p>'+h(p.chapter2||p.sprin)+'</p><h2>BAB III - PELAKSANAAN PENGAWASAN</h2><p>'+h(p.chapter3||"[Belum diisi]")+'</p><h2>BAB IV - HASIL KEGIATAN</h2>'+p.activities.map((a,i)=>'<p><b>'+(i+1)+'. '+h(a.title)+'</b><br>'+h(fmtDate(a.start))+'–'+h(fmtDate(a.end||a.start))+'<br>'+h(a.place)+'<br>'+h(a.report||"[Hasil belum diisi]")+'</p>').join('')+'<h2>BAB V - PENUTUP</h2><p>'+h(p.chapter5||"[Belum diisi]")+'</p>'+sign("supervisor");
}else if(type==="lampiran"){
 html+='<div class="official-title">LAMPIRAN DOKUMENTASI</div><h2>'+h(p.title)+'</h2>'+p.activities.map((a,i)=>'<p><b>'+(i+1)+'. '+h(a.title)+'</b><br>'+h(fmtDate(a.start))+'–'+h(fmtDate(a.end||a.start))+'<br>Dokumentasi: '+(a.photos||[]).length+' foto</p>').join('');
}
return html;
}
window.PamDocs={TYPES,LEGAL_DEFAULT,fmtDate,fmtShort,activityDates,external,totalDays,daily,total,eachDay,rup,moneyWords,runDocValidation,preview,makeDocx,dl,safeFile};
})();