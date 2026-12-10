/* ---------- Import: PDF, Word (.docx), Markdown/Text -> Aufgaben ---------- */
const IMP={};
IMP.OPS=["nenne","nennen","gib","ordne","kreuze","beschreibe","stelle","erläutere","erkläre","berechne","ermittle","vergleiche","analysiere","wähle","konfiguriere","begründe","beurteile","bewerte","entwickle","entwirf","nimm","optimiere","skizziere","erstelle","zeige","prüfe","definiere","unterscheide","plane","fasse","leite","stelle","führe","lege","notiere","benenne","erklären","beschreiben","erläutern","berechnen","vergleichen","begründen","beurteilen","bewerten","entwickeln","entwerfen","analysieren","erstellen","skizzieren","ermitteln","zuordnen","auswählen","konfigurieren"];

/* ----- ZIP (nur Lesen) für .docx ----- */
IMP.unzip=async function(buf){
  const dv=new DataView(buf),u8=new Uint8Array(buf),dec=new TextDecoder();
  let e=u8.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error("Keine gültige ZIP-/Word-Datei.");
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
  for(let i=0;i<n;i++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    const method=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lho=dv.getUint32(p+42,true);
    files[dec.decode(u8.subarray(p+46,p+46+nl))]={method,cs,lho};p+=46+nl+xl+cl}
  return async name=>{
    const f=files[name];if(!f)return null;
    const nl=dv.getUint16(f.lho+26,true),xl=dv.getUint16(f.lho+28,true),st=f.lho+30+nl+xl,data=u8.subarray(st,st+f.cs);
    if(f.method===0)return dec.decode(data);
    if(typeof DecompressionStream==="undefined")throw new Error("Dieser Browser kann Word-Dateien nicht entpacken. Bitte einen aktuellen Browser (Chrome, Edge, Firefox, Safari) verwenden.");
    const s=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return dec.decode(await new Response(s).arrayBuffer())}};

/* ----- Word -> Text mit einfacher Auszeichnung (**fett**, | Tabelle |, Listen) ----- */
IMP.docx=async function(buf){
  const rd=await IMP.unzip(buf),xml=await rd("word/document.xml");
  if(!xml)throw new Error("In der Datei fehlt word/document.xml (keine .docx-Datei?).");
  const NS="http://schemas.openxmlformats.org/wordprocessingml/2006/main",
        dom=new DOMParser().parseFromString(xml,"application/xml");
  if(dom.getElementsByTagName("parsererror").length)throw new Error("Die Word-Datei konnte nicht gelesen werden.");
  const numFmt={};
  const nx=await rd("word/numbering.xml");
  if(nx){const nd=new DOMParser().parseFromString(nx,"application/xml"),abs={};
    for(const a of nd.getElementsByTagNameNS(NS,"abstractNum")){const id=a.getAttributeNS(NS,"abstractNumId");abs[id]={};
      for(const l of a.getElementsByTagNameNS(NS,"lvl")){const f=l.getElementsByTagNameNS(NS,"numFmt")[0];abs[id][l.getAttributeNS(NS,"ilvl")]=f?f.getAttributeNS(NS,"val"):"decimal"}}
    for(const m of nd.getElementsByTagNameNS(NS,"num")){const a=m.getElementsByTagNameNS(NS,"abstractNumId")[0];if(a)numFmt[m.getAttributeNS(NS,"numId")]=abs[a.getAttributeNS(NS,"val")]||{}}}
  const cnt={},kids=(n,t)=>[...n.childNodes].filter(c=>c.localName===t&&c.namespaceURI===NS);
  const on=el=>{if(!el)return false;const v=el.getAttributeNS(NS,"val");return v!=="0"&&v!=="false"&&v!=="none"};
  const SYM={"F06F":"☐","F0A8":"☐","F0FE":"☒","F0FD":"☒","F078":"☒","F06E":"■","F0A7":"•","F0B7":"•"};
  function runs(p){let segs=[];
    (function walk(n){for(const c of n.childNodes){
      if(c.namespaceURI!==NS){ if(c.localName==="checkbox"){/* w14:checkbox */} continue}
      if(c.localName==="r"){
        const rp=kids(c,"rPr")[0],b=rp&&on(kids(rp,"b")[0]),it=rp&&on(kids(rp,"i")[0]);let t="";
        for(const x of c.childNodes){if(x.namespaceURI!==NS)continue;
          if(x.localName==="t")t+=x.textContent;else if(x.localName==="tab")t+=" ";else if(x.localName==="br"||x.localName==="cr")t+="\n";
          else if(x.localName==="sym")t+=SYM[(x.getAttributeNS(NS,"char")||"").toUpperCase()]||"•"}
        if(t)segs.push({t,b:!!b,i:!!it})}
      else if(c.localName==="hyperlink"||c.localName==="sdt"||c.localName==="sdtContent"||c.localName==="smartTag"||c.localName==="ins")walk(c)}})(p);
    const m=[];for(const s of segs){const l=m[m.length-1];if(l&&l.b===s.b&&l.i===s.i)l.t+=s.t;else m.push({...s})}
    return m.map(s=>{if(!s.t.trim())return s.t;const lead=s.t.match(/^\s*/)[0],trail=s.t.match(/\s*$/)[0],core=s.t.trim(),w=s.b&&s.i?"***":s.b?"**":s.i?"*":"";return lead+w+core+w+trail}).join("")}
  function para(p){
    let txt=runs(p).replace(/\*\*\s*\*\*/g,"");const ppr=kids(p,"pPr")[0],np=ppr&&kids(ppr,"numPr")[0];let pre="";
    if(np){const il=(kids(np,"ilvl")[0]||{getAttributeNS:()=>"0"}).getAttributeNS(NS,"val")||"0",ni=(kids(np,"numId")[0]||{getAttributeNS:()=>"0"}).getAttributeNS(NS,"val");
      if(ni&&ni!=="0"){const fm=(numFmt[ni]||{})[il]||"decimal";cnt[ni]=cnt[ni]||{};cnt[ni][il]=(cnt[ni][il]||0)+1;
        Object.keys(cnt[ni]).forEach(k=>{if(+k>+il)cnt[ni][k]=0});const c=cnt[ni][il];
        pre=fm==="bullet"?"- ":fm==="lowerLetter"?String.fromCharCode(96+(c-1)%26+1)+") ":fm==="upperLetter"?String.fromCharCode(64+(c-1)%26+1)+") ":(+il>0&&fm==="decimal"?c+") ":c+". ")}}
    return pre+txt}
  const out=[];
  const body=dom.getElementsByTagNameNS(NS,"body")[0];
  (function walk(n){for(const c of n.childNodes){if(c.namespaceURI!==NS)continue;
    if(c.localName==="p"){out.push(para(c))}
    else if(c.localName==="tbl"){out.push("");for(const tr of kids(c,"tr")){const cells=kids(tr,"tc").map(tc=>kids(tc,"p").map(para).join(" ").replace(/\|/g,"/").trim());out.push("| "+cells.join(" | ")+" |")}out.push("")}
    else if(c.localName==="sdt"||c.localName==="sdtContent")walk(c)}})(body);
  return out.join("\n")};

/* ----- PDF -> Text (pdf.js wird erst bei Bedarf geladen) ----- */
IMP.PDFJS="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/";
IMP.pdfjs=async function(){
  if(window.pdfjsLib)return;
  try{const g=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()});
    const [js,wk]=await Promise.all([g(IMP.PDFJS+"pdf.min.js"),g(IMP.PDFJS+"pdf.worker.min.js")]);
    const s=document.createElement("script");s.textContent=js;document.head.appendChild(s);
    pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([wk],{type:"text/javascript"}))}
  catch(e){throw new Error("Für den PDF-Import wird einmalig die Bibliothek pdf.js aus dem Internet geladen (jsdelivr.net). Das hat nicht geklappt. Bitte Internetverbindung prüfen oder die Datei als Word oder Markdown importieren.")}};
IMP.pdf=async function(buf){
  await IMP.pdfjs();
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise,lines=[];
  for(let pn=1;pn<=doc.numPages;pn++){
    const tc=await (await doc.getPage(pn)).getTextContent(),it=tc.items.filter(i=>typeof i.str==="string"&&i.str!=="").map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],h:Math.abs(i.transform[3])||10,w:i.width||0}));
    it.sort((a,b)=>b.y-a.y||a.x-b.x);
    const rows=[];for(const t of it){const r=rows.find(r=>Math.abs(r.y-t.y)<=Math.max(2,t.h*.4));if(r)r.t.push(t);else rows.push({y:t.y,t:[t]})}
    rows.sort((a,b)=>b.y-a.y);
    const gaps=[];for(let i=1;i<rows.length;i++)gaps.push(rows[i-1].y-rows[i].y);
    const med=gaps.length?[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length/2)]:12;
    rows.forEach((r,i)=>{r.t.sort((a,b)=>a.x-b.x);let s="",end=null;
      for(const t of r.t){if(end!==null&&t.x-end>t.h*.15&&!/\s$/.test(s)&&!/^\s/.test(t.s))s+=" ";s+=t.s;end=t.x+t.w}
      s=s.replace(/^[-]\s*/,"☐ ").replace(/[-]/g,"").replace(/\s+/g," ").trim();
      if(i>0&&rows[i-1].y-r.y>1.45*med)lines.push("");
      if(s&&!/^(Seite\s*)?\d+(\s*(von|\/)\s*\d+)?$/i.test(s))lines.push(s)});
    lines.push("")}
  return lines.join("\n")};

/* ----- Text -> Aufgabenstruktur ----- */
IMP.parse=function(text){
  const warn=[],num=s=>parseFloat(String(s).replace(",","."));
  let L=String(text||"").replace(/\r/g,"").replace(/ /g," ").split("\n").map(s=>s.replace(/\s+$/,"").replace(/^\s{0,3}#{1,6}\s+/,""));
  L=L.filter(l=>!/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l));
  const key=l=>l.replace(/\*+/g,"").trim();
  const teilRe=/^(?:Teil|Abschnitt|Part)\s+([ABC])\b\s*[:.\-–—]?\s*(.*)$/i,afbRe=/^AFB\s+(I{1,3})\b\s*[:.\-–—]?\s*(.*)$/i,
        t1=/^(?:Aufgabe|Task)\s*([ABC]?\d{1,2})\s*[:.)\-–—]?\s*(.*)$/i,t2=/^([ABC]?\d{1,2})[.)]\s+(\S.*)$/,
        partRe=/^\(?([a-z])[.)]\s+(\S.*)$/,optRe=/^(?:[-*•]\s*)?(\[[ xX]?\]|\([ xX]?\)|[☐☑☒□■○●◯✓✔])\s*(\S.*)$/,
        solRe=/^(Lösung|Musterlösung|Erwartung(?:shorizont)?|Erwartet|Lösungshinweis)\s*[:：]\s*(.*)$/i,
        t3=/^([ABC]\d{1,2})\s+(\S.*)$/,ptsEnd=/(?:\(\s*(?:AFB\s+I{1,3}\s*,\s*)?|_+\s*\/\s*|\/\s*)?(\d+(?:[.,]\d+)?)\s*(?:Punkte?|Pkt\.?|P\.|BE)\s*\)?\s*$/i;
  const useT1=L.some(l=>t1.test(key(l))&&/^\*{0,2}(Aufgabe|Task)/i.test(l.trim()));
  const n3=L.filter(l=>t3.test(key(l))&&key(l).length<120).length;
  const taskRe=useT1?t1:n3>=2?t3:t2,strikt=useT1||n3>=2;
  const head=[],tasks=[];let g=null,task=null,part=null,mode="pre";const teile={};
  const cut=s=>{const m=s.match(ptsEnd);return m?{s:s.replace(ptsEnd,"").replace(/[\s:–-]+$/,"").trim(),p:num(m[1])}:{s,p:null}};
  const endTask=()=>{if(task){tasks.push(task);task=null;part=null}};
  for(const raw of L){const k=key(raw),tr=raw.trim();
    let m;
    if(k&&k.length<90&&((m=k.match(teilRe))||(m=k.match(afbRe)))){endTask();g=/^[ABC]$/i.test(m[1])?m[1].toUpperCase():{I:"A",II:"B",III:"C"}[m[1]];teile[g]=k.replace(/\s*\(?\d+\s*(Punkte?|P\.)\)?\s*$/i,"");mode="pre";continue}
    if(k&&k.length<200&&(m=k.match(taskRe))&&(strikt||!optRe.test(tr))){
      endTask();const c=cut(m[2]||"");task={id:m[1],g,title:c.s.replace(/[:.]$/,""),intro:[],parts:[],pts:c.p,afb:null};mode="intro";continue}
    if(!task){head.push(raw);continue}
    if(solRe.test(k)){if(!part&&!task.parts.length){part={label:"",lines:[],pts:null,opts:[],sol:[]};task.parts.push(part)}const p=part||task.parts[task.parts.length-1];m=k.match(solRe);part=p;p.sol=[m[2]];mode="sol";continue}
    if((m=tr.replace(/\*\*/g,"").match(optRe))&&mode!=="sol"){
      if(!part){part={label:"",lines:[],pts:null,opts:[],sol:[]};task.parts.push(part)}
      part.opts.push({t:m[2].trim(),on:/[xX☑☒●■✓✔]/.test(m[1])});mode="part";continue}
    if((m=k.match(partRe))&&mode!=="pre"){
      const c=cut(m[2]);part={label:m[1]+")",lines:[c.s],pts:c.p,opts:[],sol:[]};task.parts.push(part);mode="part";continue}
    if(!tr){if(mode==="sol")mode="part";(part&&mode==="part"?part.lines:task.intro).push("");continue}
    if(mode==="sol"){part.sol.push(tr);continue}
    const c=cut(raw.trim());
    if(part&&mode==="part"){if(c.p!=null&&part.pts==null){part.pts=c.p;part.lines.push(c.s)}else part.lines.push(tr)}
    else{if(c.p!=null&&task.pts==null&&!task.parts.length){task.pts=c.p;task.intro.push(c.s)}else task.intro.push(raw)}}
  endTask();
  const join=a=>a.join("\n").replace(/\n{3,}/g,"\n\n").trim();
  /* Kopf: Titel, Dauer, Punkte, Situation */
  const meta={},hd=head.map(s=>s.trim());let ti=hd.findIndex(s=>s&&!/^\|/.test(s));
  if(ti>=0&&key(hd[ti]).length<=140){meta.titel=key(hd[ti]);hd.splice(ti,1)}
  const hj=hd.join("\n");
  let dm=hj.match(/(\d{2,3})\s*(?:Min\b|Minuten)/i);if(dm)meta.dauerMin=+dm[1];
  dm=hj.match(/(\d{2,3})\s*(?:Punkte|Pkt|P\.)(?![a-zäöü])/i);if(dm&&+dm[1]>=20)meta.punkte=+dm[1];
  const hm=hj.match(/Hilfsmittel\s*[:：]\s*(.+)/i);if(hm)meta.hilfsmittel=hm[1].replace(/\*+/g,"").trim();
  const situation=join(hd.filter(s=>!/^(\*\*)?(Name|Datum|Klasse|Punkte|Note|Hilfsmittel|Zeit|Dauer|Bearbeitungszeit|Prüfungsdauer|Gesamtpunkte|Erreichte)\b/i.test(s.replace(/^\*+/,""))&&!/^\|/.test(s)));
  /* Aufgaben bauen */
  const out=tasks.map((t,i)=>{
    let intro=join(t.intro);
    let parts=t.parts.map(p=>{
      const text=join(p.lines),opts=p.opts.map(o=>o.t),pp=p.pts;
      let kind=opts.length>=2?"radio":((pp!=null&&pp<=2&&text.length<110&&!/erläuter|begründ|erklär|beschreib|vergleich|beurteil|entwickl|analysier|stelle.*dar/i.test(text))?"text":"area");
      const q={kind,label:p.label,text,sol:join(p.sol),p:pp,rows:3};
      if(kind==="radio"){q.options=opts;const c=p.opts.find(o=>o.on);q.sol=c?c.t:q.sol&&opts.includes(q.sol)?q.sol:""}
      return q});
    {const ls=intro.split("\n"),pl=ls.map(l=>l.match(ptsEnd));
      if(pl.filter(Boolean).length>=2){const rest=[],ex=[];ls.forEach((l,j)=>{if(pl[j]){const c=cut(l);ex.push({kind:"area",label:"",text:c.s,sol:"",p:c.p,rows:3})}else rest.push(l)});parts=ex.concat(parts);intro=rest.join("\n").replace(/\n{3,}/g,"\n\n").trim()}}
    if(!parts.length)parts=[{kind:"area",label:"",text:"",sol:"",p:null,rows:3}];
    const known=parts.filter(p=>p.p!=null).reduce((a,p)=>a+p.p,0),unk=parts.filter(p=>p.p==null);
    const total=t.pts!=null?t.pts:null;
    if(unk.length){
      if(total!=null&&total>known){const rest=total-known,base=Math.floor(rest/unk.length);let ex=rest-base*unk.length;unk.forEach(p=>{p.p=base+(ex-->0?1:0)})}
      else{unk.forEach(p=>p.p=p.kind==="radio"?2:p.kind==="text"?1:4);warn.push("Aufgabe "+(i+1)+(t.title?" („"+t.title.slice(0,30)+"“)":"")+": Punkte fehlten, Standardwerte eingetragen.")}}
    const sum=parts.reduce((a,p)=>a+p.p,0);
    if(total!=null&&Math.abs(sum-total)>1e-9)warn.push("Aufgabe "+(i+1)+": Überschrift nennt "+total+" P., Teilaufgaben ergeben "+sum+" P.");
    parts.forEach(p=>{if(p.kind==="area")p.rows=p.p>=8?8:p.p>=4?5:3;if(p.kind==="text"&&!p.label&&false)p.label=""});
    const first=(intro||(parts[0]&&parts[0].text)||"").replace(/[*_]/g,"").match(/^[\wäöüÄÖÜß]+/);
    const w=first?first[0]:"",op=IMP.OPS.includes(w.toLowerCase())?w:"";
    return {g:t.g,pts:sum,task:{title:t.title||"Aufgabe "+(i+1),op,intro,note:"",parts}}});
  /* Teile zuordnen */
  const T=out.reduce((a,o)=>a+o.pts,0)||1;let cum=0,auto=0;
  out.forEach(o=>{if(!o.g){const mid=(cum+o.pts/2)/T;o.g=mid<.3?"A":mid<.78?"B":"C";auto++}cum+=o.pts});
  if(auto)warn.push(auto+" Aufgabe(n) hatten keine Zuordnung zu Teil A/B/C. Die Zuordnung wurde nach Punkten geschätzt (A ca. 30 %, B ca. 50 %, C ca. 20 %). Bitte prüfen.");
  if(!out.length)warn.push("Es wurden keine Aufgaben erkannt. Erwartet werden Überschriften wie „Aufgabe 1“ oder „1.“ und Teilaufgaben wie „a)“. Du kannst den erkannten Text unten korrigieren und neu auswerten.");
  const tk={A:[],B:[],C:[]};out.forEach(o=>tk[o.g].push(o.task));
  const pts={A:0,B:0,C:0};out.forEach(o=>pts[o.g]+=o.pts);
  return {meta,situation,tasks:tk,teile,pts,total:T===1&&!out.length?0:T,warn,n:out.length}};

IMP.lesen=async function(file){
  const n=file.name.toLowerCase();
  if(n.endsWith(".docx"))return IMP.docx(await file.arrayBuffer());
  if(n.endsWith(".pdf"))return IMP.pdf(await file.arrayBuffer());
  if(n.endsWith(".doc"))throw new Error("Das alte Word-Format .doc wird nicht unterstützt. Bitte in Word „Speichern unter“ → .docx wählen.");
  if(/\.(md|markdown|txt)$/.test(n))return file.text();
  throw new Error("Dieses Dateiformat wird nicht unterstützt. Erlaubt: .pdf, .docx, .md, .txt.")};
