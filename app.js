(function(){
"use strict";
const C=globalThis.City369,S=new C.Session(),$=id=>document.getElementById(id);
const nmap=new Map(C.nodes.map(n=>[n.id,n])),emap=new Map(C.edges.map(e=>[e.id,e])),checks=new Map();
let prepared=null,operation=0;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const svg=(tag,attrs,text)=>{const n=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n};
function option(id,n){const o=el("option",n.id+" · "+n.name);o.value=n.id;$(id).append(o)}
for(const n of C.nodes){option("origin",n);option("destination",n);option("explore",n)}
$("origin").value="A";$("destination").value="I";$("explore").value="A";$("mode").value="walk";
for(const e of C.edges){
 const input=el("input");input.type="checkbox";input.value=e.id;input.setAttribute("aria-label","Close "+e.id+" connection, "+nmap.get(e.a).name+" to "+nmap.get(e.b).name);
 const label=el("label");label.className="closure";label.append(input,el("span",e.id+" · "+e.cost+" tokens"));$("closures").append(label);checks.set(e.id,input);input.addEventListener("change",recompute);
}
function read(){return {origin:$("origin").value,destination:$("destination").value,mode:$("mode").value,closures:[...checks].filter(([,input])=>input.checked).map(([id])=>id).sort()}}
function status(msg,error=false){$("status").textContent=msg;$("status").className=error?"error":"ok"}
function receiptStatus(msg,error=false){$("receipt-status").textContent=msg;$("receipt-status").className=error?"error":"ok"}
function clearOutput(){operation++;prepared=null;$("receipt").value="";$("preview-data").textContent="";$("download").disabled=true;$("prepare").disabled=true;receiptStatus("Route changed. Preview the new successful calculation.")}
function draw(result){
 const map=$("map");map.replaceChildren();const q=result?result.query:read(),path=new Set(result?.edgeIds||[]),picked=new Set(result?.nodeIds||[]);
 for(const e of C.edges){
  const a=nmap.get(e.a),b=nmap.get(e.b),closed=q.closures.includes(e.id);
  const cls="edge"+(!e.roll?" ineligible":"")+(closed?" closed":"")+(path.has(e.id)?" selected":"");
  map.append(svg("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:cls}));
  const tx=(a.x+b.x)/2,ty=(a.y+b.y)/2;
  if(closed)map.append(svg("text",{x:tx,y:ty,class:"map-label"},"×"));
 }
 for(const n of C.nodes){map.append(svg("circle",{cx:n.x,cy:n.y,r:24,class:"map-node"+(picked.has(n.id)?" selected":"")}),svg("text",{x:n.x,y:n.y+6,class:"map-label"},n.id),svg("text",{x:n.x,y:n.y+42,class:"map-sub"},n.name));}
}
function renderRoute(r){
 const t=$("route-text");t.replaceChildren();
 if(!r){t.append(el("p","No current valid calculation."));return}
 if(r.status!=="FOUND"){t.append(el("h3","Unreachable"),el("p","No eligible open path in this fictional mode. No route or cost has been fabricated."));return}
 const cost=el("p",r.cost+" abstract cost tokens");cost.className="cost";t.append(cost);
 if(!r.edgeIds.length){t.append(el("p",nmap.get(r.nodeIds[0]).name+" — same fictional location, no connections."));return}
 const list=el("ol");
 for(let i=0;i<r.nodeIds.length;i++){const n=nmap.get(r.nodeIds[i]);const edge=i?emap.get(r.edgeIds[i-1]):null;list.append(el("li",n.id+" · "+n.name+(edge?" via "+edge.id+" ("+edge.cost+" tokens)":" — start")))}
 t.append(list,el("p","Sum reflects abstract graph cost, not distance, time, actual directions or access."));
}
function recompute(){
 clearOutput();try{const r=S.calculate(read());draw(r);renderRoute(r);$("preview").disabled=r.status!=="FOUND";status(r.status==="FOUND"?"Current fictional route calculated.":"No eligible open path.",r.status!=="FOUND")}
 catch(e){S.invalidate();draw(null);renderRoute(null);$("preview").disabled=true;status(e.message,true)}
}
for(const id of ["origin","destination","mode"])$(id).addEventListener("change",recompute);
$("reset").addEventListener("click",()=>{for(const box of checks.values())box.checked=false;recompute()});
function explore(){const n=nmap.get($("explore").value),d=$("description");d.replaceChildren();if(!n)return;d.append(el("h3",n.id+" · "+n.name),el("p",n.description));}
$("explore").addEventListener("change",explore);
const catalog=$("catalog"),locations=el("ul"),links=el("ul");
for(const n of C.nodes)locations.append(el("li",n.id+" · "+n.name+" — "+n.description));
for(const e of C.edges)links.append(el("li",e.id+" · "+nmap.get(e.a).name+" ↔ "+nmap.get(e.b).name+" · "+e.cost+" tokens · simulated roll "+(e.roll?"eligible":"ineligible")));
catalog.append(el("h4","Places"),locations,el("h4","Connections (static graph)"),links);
function bind(id,fn){$(id).addEventListener("click",async()=>{try{await fn()}catch(e){receiptStatus(e.message,true)}})}
bind("preview",()=>{const p=S.preview();operation++;prepared=null;$("receipt").value="";$("download").disabled=true;$("preview-data").textContent=JSON.stringify(p,null,2);$("prepare").disabled=false;receiptStatus("Exact current fictional route previewed. Prepare its integrity receipt.")});
bind("prepare",async()=>{const op=++operation,raw=await S.export();if(op!==operation)return;prepared=raw;$("receipt").value=raw;$("download").disabled=false;receiptStatus("Prepared SHA-256 "+JSON.parse(raw).sha256+" · no authority")});
$("receipt").addEventListener("input",()=>{operation++;prepared=null;$("download").disabled=true;receiptStatus("Manually edited text; previous prepared download revoked.")});
bind("download",()=>{if(!prepared||$("receipt").value!==prepared||!S.state().preview)throw Error("Preview and prepare a current successful route first.");const url=URL.createObjectURL(new Blob([prepared],{type:"application/json"}));const a=el("a");a.href=url;a.download="city369-fictional-route.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);receiptStatus("Manual download requested.")});
bind("verify",async()=>{const op=++operation,raw=$("receipt").value;const r=await C.verify(raw);if(op!==operation)return;receiptStatus("Receipt recomputed for its own fictional input: "+r.sha256+" · current route unchanged. No authority.")});
explore();recompute();
})();
