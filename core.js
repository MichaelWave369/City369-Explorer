(function(root,make){const api=make();if(typeof module==="object"&&module.exports)module.exports=api;else root.City369=api})(globalThis,function(){
"use strict";
const VERSION="city369.fictional.graph.v1",RECEIPT="city369.fictional.route.receipt.v1";
const freeze=x=>{for(const v of Object.values(x))if(v&&typeof v==="object")freeze(v);return Object.freeze(x)};
const nodes=freeze([
 {id:"A",name:"Aurora Archive",description:"A fictional archive of imaginary letters and paper constellations.",x:100,y:100},
 {id:"B",name:"Beryl Commons",description:"An invented civic square with painted paper lanterns.",x:320,y:90},
 {id:"C",name:"Copper Workshop",description:"A make-believe community workshop for cardboard mechanisms.",x:530,y:100},
 {id:"D",name:"Drift Library",description:"An imagined reading room of invented tales.",x:100,y:270},
 {id:"E",name:"Echo Garden",description:"A fictional garden with abstract mosaic patterns.",x:320,y:270},
 {id:"F",name:"Fable Hall",description:"An imagined hall for storytelling and stage rehearsals.",x:530,y:270},
 {id:"G",name:"Glimmer Observatory",description:"A pretend civic exhibit about illustrated paper stars.",x:100,y:440},
 {id:"H",name:"Harbor Studio",description:"A fictional studio for drawing imaginary inventions.",x:320,y:440},
 {id:"I",name:"Ivory Exchange",description:"An invented meeting place for sharing craft ideas.",x:530,y:440},
 {id:"J",name:"Juniper Pavilion",description:"A fictional pavilion with geometric patterns.",x:760,y:270},
 {id:"K",name:"Kite Terrace",description:"An imagined installation of folded paper shapes.",x:760,y:440}
]);
const edges=freeze([
 {id:"AB",a:"A",b:"B",cost:3,roll:true},{id:"AD",a:"A",b:"D",cost:3,roll:true},
 {id:"BC",a:"B",b:"C",cost:4,roll:true},{id:"BE",a:"B",b:"E",cost:3,roll:true},
 {id:"CF",a:"C",b:"F",cost:2,roll:false},{id:"DE",a:"D",b:"E",cost:3,roll:true},
 {id:"DG",a:"D",b:"G",cost:4,roll:true},{id:"EF",a:"E",b:"F",cost:2,roll:true},
 {id:"EH",a:"E",b:"H",cost:3,roll:true},{id:"FI",a:"F",b:"I",cost:4,roll:true},
 {id:"FJ",a:"F",b:"J",cost:4,roll:true},{id:"GH",a:"G",b:"H",cost:3,roll:true},
 {id:"HI",a:"H",b:"I",cost:3,roll:false},{id:"IJ",a:"I",b:"J",cost:2,roll:false},
 {id:"IK",a:"I",b:"K",cost:4,roll:false},{id:"JK",a:"J",b:"K",cost:2,roll:false}
]);
const nids=new Set(nodes.map(n=>n.id)),eids=new Set(edges.map(e=>e.id)),MAX=65536;
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
const copy=x=>JSON.parse(JSON.stringify(x));
const enc=x=>new TextEncoder().encode(x);
function fields(x,keys){require(x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)),"Unexpected or missing fields")}
function canonical(x){
 if(x===null||typeof x==="string"||typeof x==="boolean")return JSON.stringify(x);
 if(typeof x==="number"){require(Number.isSafeInteger(x),"Unsupported number");return JSON.stringify(x)}
 if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
 require(x&&typeof x==="object","Unsupported value");return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
}
function validate(q){
 fields(q,["origin","destination","mode","closures"]);
 require(typeof q.origin==="string"&&nids.has(q.origin)&&typeof q.destination==="string"&&nids.has(q.destination),"Unknown fictional location");
 require(q.mode==="walk"||q.mode==="roll","Unknown fictional mode");
 require(Array.isArray(q.closures)&&q.closures.length<=edges.length&&q.closures.every(e=>typeof e==="string"&&eids.has(e)),"Unknown closure");
 require(new Set(q.closures).size===q.closures.length&&q.closures.every((e,i)=>i===0||q.closures[i-1]<e),"Closure IDs must be unique and sorted");
 return q;
}
const cmp=(a,b)=>a.cost-b.cost|| (a.key<b.key?-1:a.key>b.key?1:0);
function route(q){
 validate(q);const query=copy(q),closed=new Set(q.closures),pending=[{node:q.origin,cost:0,path:[q.origin],edgeIds:[],key:q.origin}];const best=new Map();
 while(pending.length){
  pending.sort(cmp);const cur=pending.shift();if(best.has(cur.node))continue;best.set(cur.node,cur);
  if(cur.node===q.destination)return {schema:VERSION,query,status:"FOUND",cost:cur.cost,nodeIds:cur.path,edgeIds:cur.edgeIds};
  for(const e of edges){
   if(closed.has(e.id)||(q.mode==="roll"&&!e.roll))continue;
   const next=e.a===cur.node?e.b:e.b===cur.node?e.a:null;if(next===null||best.has(next))continue;
   pending.push({node:next,cost:cur.cost+e.cost,path:[...cur.path,next],edgeIds:[...cur.edgeIds,e.id],key:cur.key+next});
  }
 }
 return {schema:VERSION,query,status:"UNREACHABLE",cost:null,nodeIds:[],edgeIds:[]};
}
function payload(q){const result=route(q);require(result.status==="FOUND","No successful route to export");return {schema:RECEIPT,graphVersion:VERSION,scope:"fictional-demo-only",authority:"NONE",result};}
async function digest(p){require(globalThis.crypto&&globalThis.crypto.subtle,"SHA-256 unavailable in local context");const d=await globalThis.crypto.subtle.digest("SHA-256",enc(canonical(p)));return Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,"0")).join("");}
async function verify(raw){
 require(typeof raw==="string"&&enc(raw).length<=MAX,"Receipt size exceeded");let x;try{x=JSON.parse(raw)}catch(_){throw Error("Malformed JSON")}
 require(canonical(x)===raw,"Exact canonical JSON required; duplicate or noncanonical keys refused");
 fields(x,["payload","sha256"]);fields(x.payload,["schema","graphVersion","scope","authority","result"]);
 require(typeof x.sha256==="string"&&/^[0-9a-f]{64}$/.test(x.sha256),"Invalid receipt hash");
 fields(x.payload.result,["schema","query","status","cost","nodeIds","edgeIds"]);
 const p=payload(x.payload.result.query),expected={payload:p,sha256:await digest(p)};
 require(canonical(expected)===raw,"Receipt hash, scope or computed route mismatch");return expected;
}
class Session{
 #query=null;#result=null;#preview=null;#rev=0;
 state(){return {query:copy(this.#query),result:copy(this.#result),preview:copy(this.#preview),revision:this.#rev};}
 invalidate(){this.#query=null;this.#result=null;this.#preview=null;this.#rev++;}
 calculate(q){this.invalidate();const result=route(q);this.#query=copy(q);this.#result=result;return copy(result);}
 preview(){require(this.#result&&this.#result.status==="FOUND","Calculate a successful current route first");this.#preview=payload(this.#query);this.#rev++;return copy(this.#preview);}
 async export(){require(this.#preview,"Preview a successful current route first");const p=copy(this.#preview),rev=this.#rev,sha256=await digest(p);require(rev===this.#rev&&this.#preview&&canonical(p)===canonical(this.#preview),"Current selection changed during export");return canonical({payload:p,sha256});}
}
return Object.freeze({VERSION,RECEIPT,nodes,edges,MAX,canonical,validate,route,verify,Session});
});
