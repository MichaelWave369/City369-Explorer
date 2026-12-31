"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const C=require("./core.js"),read=n=>fs.readFileSync(path.join(__dirname,n),"utf8").replace(/^\uFEFF/,"");
const q=(origin="A",destination="I",mode="walk",closures=[])=>({origin,destination,mode,closures});
function oracle(query){
 const routes=[];function walk(node,path,edgeIds,cost){
  if(node===query.destination){routes.push({path,edgeIds,cost});return}
  for(const e of C.edges){if(query.closures.includes(e.id)||query.mode==="roll"&&!e.roll)continue;const other=e.a===node?e.b:e.b===node?e.a:null;if(other&&!path.includes(other))walk(other,[...path,other],[...edgeIds,e.id],cost+e.cost)}
 }
 walk(query.origin,[query.origin],[],0);
 routes.sort((a,b)=>a.cost-b.cost||(a.path.join("")<b.path.join("")?-1:a.path.join("")>b.path.join("")?1:0));
 return routes[0];
}
test("immutable finite graph with valid undirected records and nonnegative cost",()=>{
 assert.equal(C.nodes.length,11);assert.equal(C.edges.length,16);
 assert.equal(new Set(C.nodes.map(n=>n.id)).size,C.nodes.length);assert.equal(new Set(C.edges.map(e=>e.id)).size,C.edges.length);
 for(const e of C.edges){assert.ok(Number.isSafeInteger(e.cost)&&e.cost>=0);assert.ok(C.nodes.some(n=>n.id===e.a));assert.ok(C.nodes.some(n=>n.id===e.b));assert.notEqual(e.a,e.b);assert.equal(typeof e.roll,"boolean");assert.ok(Object.isFrozen(e))}
 assert.throws(()=>{C.edges[0].cost=0});
});
test("all endpoint pairs, both modes and four closure sets against exhaustive simple-path oracle",()=>{
 const closureSets=[[],["AB"],["BE","DE","EH"],["IK","JK"]];let count=0;
 for(const closures of closureSets)for(const mode of ["walk","roll"])for(const a of C.nodes)for(const b of C.nodes){
  const input=q(a.id,b.id,mode,closures),expected=oracle(input),r=C.route(input);count++;
  if(!expected){assert.equal(r.status,"UNREACHABLE");assert.equal(r.cost,null);assert.deepEqual(r.nodeIds,[]);assert.deepEqual(r.edgeIds,[])}
  else {assert.equal(r.status,"FOUND");assert.equal(r.cost,expected.cost);assert.deepEqual(r.nodeIds,expected.path);assert.deepEqual(r.edgeIds,expected.edgeIds)}
  assert.deepEqual(C.route(input),r);
 }
 assert.equal(count,968);
});
test("known tie, same-location, roll-only and unreachable cases",()=>{
 assert.deepEqual(C.route(q("A","E")).nodeIds,["A","B","E"]);assert.equal(C.route(q("A","E")).cost,6);
 assert.deepEqual(C.route(q("A","E","walk",["AB"])).nodeIds,["A","D","E"]);
 assert.equal(C.route(q("C","F")).cost,2);assert.equal(C.route(q("C","F","roll")).cost,9);
 assert.equal(C.route(q("A","K","roll")).status,"UNREACHABLE");
 assert.equal(C.route(q("A","K","walk",["IK","JK"])).status,"UNREACHABLE");
 const same=C.route(q("K","K","roll",["IK","JK"]));assert.equal(same.cost,0);assert.deepEqual(same.nodeIds,["K"]);assert.deepEqual(same.edgeIds,[]);
});
test("strict input shape, unknown IDs modes closures types and order",()=>{
 for(const x of [null,[],{...q(),extra:true},{...q(),origin:"a"},{...q(),destination:"Z"},{...q(),mode:"drive"},{...q(),closures:null},{...q(),closures:["ZZ"]},{...q(),closures:["AB","AB"]},{...q(),closures:["AD","AB"]},{...q(),closures:[1]},{...q(),origin:1}])assert.throws(()=>C.route(x));
 const s=new C.Session();s.calculate(q());s.preview();assert.throws(()=>s.calculate({...q(),destination:"bad"}));assert.equal(s.state().result,null);assert.equal(s.state().preview,null);
});
async function make(){const s=new C.Session();s.calculate(q());s.preview();return [s,await s.export()]}
test("successful current preview only, deterministic hash, explicit unreachable refusal",async()=>{
 const s=new C.Session();await assert.rejects(()=>s.export());s.calculate(q());await assert.rejects(()=>s.export());s.preview();const raw=await s.export(),obj=JSON.parse(raw);
 assert.equal(obj.sha256,require("node:crypto").createHash("sha256").update(C.canonical(obj.payload)).digest("hex"));
 assert.equal(C.canonical(await C.verify(raw)),raw);assert.equal(await s.export(),raw);assert.equal(obj.payload.authority,"NONE");
 s.calculate(q("A","K","roll"));assert.throws(()=>s.preview());await assert.rejects(()=>s.export());
});
test("stale async export and every route input change invalidated",async()=>{
 const [s]=await make(),pending=s.export();s.calculate(q("A","E"));await assert.rejects(()=>pending);await assert.rejects(()=>s.export());
 for(const change of [q("B","I"),q("A","F"),q("A","I","roll"),q("A","I","walk",["AB"])]){const [a]=await make();a.calculate(change);await assert.rejects(()=>a.export())}
});
test("tampered/reforged receipt, unsupported authority, duplicate/noncanonical input",async()=>{
 const [,raw]=await make(),w=JSON.parse(raw);
 for(const bad of ["{",raw+"\n",JSON.stringify(w,null,2),raw.replace('"sha256":','"sha256":"'+w.sha256+'","sha256":'),"x".repeat(C.MAX+1)])await assert.rejects(()=>C.verify(bad));
 for(const mutate of [x=>x.sha256="f".repeat(64),x=>x.payload.result.cost=99,x=>x.payload.result.edgeIds=[],x=>x.payload.authority="GRANTED",x=>x.payload.graphVersion="new",x=>x.payload.extra="bad",x=>x.payload.result.query.closures=["ZZ"]]){
  const x=structuredClone(w);mutate(x);await assert.rejects(()=>C.verify(C.canonical(x)));
 }
 const forged=structuredClone(w);forged.payload.result.cost=99;forged.sha256=require("node:crypto").createHash("sha256").update(C.canonical(forged.payload)).digest("hex");await assert.rejects(()=>C.verify(C.canonical(forged)));
});
class Elem{
 constructor(tag){this.tag=tag;this.children=[];this.value="";this.checked=false;this.textContent="";this.className="";this.disabled=false;this.attrs={};this.listeners={}}
 append(...ns){this.children.push(...ns);if(this.tag==="select"&&!this.value&&this.children[0])this.value=this.children[0].value}
 replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=String(v)}addEventListener(n,fn){(this.listeners[n]??=[]).push(fn)}async fire(n){for(const f of this.listeners[n]||[])await f()}click(){return this.fire("click")}
}
test("actual browser entrypoint scripts in synthetic DOM: map/list/current receipt/closure/roll/explore",async()=>{
 const h=read("index.html"),els={};for(const m of h.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g))els[m[2]]=new Elem(m[1]);
 const document={getElementById:id=>els[id],createElement:t=>new Elem(t),createElementNS:(ns,t)=>{assert.equal(ns,"http://www.w3.org/2000/svg");return new Elem(t)}};
 const sandbox={document,TextEncoder,crypto:globalThis.crypto,Blob,URL,setTimeout};sandbox.globalThis=sandbox;vm.createContext(sandbox);vm.runInContext(read("core.js"),sandbox);vm.runInContext(read("app.js"),sandbox);
 const all=e=>[e,...e.children.flatMap(all)];
 assert.match(els.status.textContent,/Current fictional route/);assert.equal(all(els.map).filter(e=>e.tag==="circle").length,11);assert.ok(all(els.map).some(e=>e.attrs.class==="edge selected"));
 await els.preview.click();await els.prepare.click();const raw=els.receipt.value;assert.equal((await C.verify(raw)).payload.result.status,"FOUND");assert.equal(els.download.disabled,false);
 const first=all(els.closures).find(e=>e.tag==="input"&&e.value==="AB");first.checked=true;await first.fire("change");assert.equal(els.download.disabled,true);assert.equal(els.receipt.value,"");assert.ok(all(els.map).some(e=>e.attrs.class==="edge closed"));
 els.destination.value="K";els.mode.value="roll";await els.mode.fire("change");assert.match(els.status.textContent,/No eligible/);assert.equal(els.preview.disabled,true);assert.ok(all(els["route-text"]).some(e=>e.textContent==="Unreachable"));
 els.explore.value="D";await els.explore.fire("change");assert.ok(all(els.description).some(e=>e.textContent.includes("Drift Library")));
 els.receipt.value=raw;await els.verify.click();assert.match(els["receipt-status"].textContent,/current route unchanged/);assert.match(els.status.textContent,/No eligible/);
});
test("static no network/storage or injected HTML; local visual assets only",()=>{
 const h=read("index.html"),j=read("app.js")+read("core.js");
 assert.match(h,/connect-src 'none'/);assert.deepEqual([...h.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]),["core.js","app.js"]);
 assert.doesNotMatch(h,/https?:|<iframe|<form|\son\w+=/i);assert.doesNotMatch(j,/\b(fetch|XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|sendBeacon|innerHTML|outerHTML|insertAdjacentHTML|eval|geolocation)\b/);assert.match(j,/\.textContent=/);
});
