import test from "node:test";
import assert from "node:assert/strict";
import {createLocalDatabase} from "../server/local-d1.mjs";
import worker from "../worker/application.js";
import {catalogueSeed,fetchSupplierCatalogue,getCatalogue} from "../server/catalogue.js";
import {notifyOrder,notificationEndpoint,validateNotificationEndpoint} from "../server/notifications.js";
import {setSetting} from "../server/common.js";

const origin="https://atelier.test";
const sources=()=>catalogueSeed.products.map(p=>({source_product_id:p.sku,product_name:p.name,brand:p.brand,description:p.description,price:p.usdCents/100,stock_available:p.stock,sizes:p.sizes.map(s=>({size:s.label,quantity:s.quantity}))}));
const supplier=async()=>Response.json({data:sources(),totalPages:1});
const input=(overrides={})=>({customer:{name:"Test Customer",email:"customer@example.com",country:"Canada",city:"Toronto",postal:"",notes:"Test only"},items:[{sku:"6161",size:"",quantity:1,unitPriceCents:catalogueSeed.products[0].usdCents}],...overrides});
function setup(t, extra={}){
 const DB=createLocalDatabase(":memory:");
 const env={DB,ADMIN_USER_ID:"owner",SUPPLIER_FETCH:supplier,RATE_LIMIT_SALT:"test",...extra};
 const pending=[];
 t.after(async()=>{await Promise.allSettled(pending);DB.close();});
 const request=async(path,{method="GET",body,owner=false,headers={}}={})=>{
  const req=new Request(origin+path,{method,headers:{origin,"content-type":"application/json","cf-connecting-ip":"192.0.2.1",...(owner?{"oai-authenticated-user-id":"owner"}:{}),...headers},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  return worker.fetch(req,env,{waitUntil:promise=>pending.push(promise)});
 };
 const order=async(body=input(),key=crypto.randomUUID())=>request("/api/orders",{method:"POST",body,headers:{"idempotency-key":key}});
 return {DB,env,request,order,pending};
}
test("saves a real request and returns a minimal receipt; commission is server-calculated",async t=>{
 const {order,request}=setup(t);
 const r=await order({...input(),subtotalCents:1,commissionBps:9999});assert.equal(r.status,201);
 const receipt=await r.json();assert.match(receipt.reference,/^FA-/);assert.equal(receipt.status,"received");assert.equal(receipt.customer,undefined);
 const list=await (await request("/api/admin/orders",{owner:true})).json();
 assert.equal(list.orders.length,1);assert.equal(list.orders[0].subtotalCents,catalogueSeed.products[0].usdCents);
 assert.equal(list.orders[0].expectedCommissionCents,Math.round(receipt.subtotalCents*.3));
 assert.equal(list.orders[0].notification.status,"pending");
});
test("repeat and concurrent submissions with the same key create exactly one request",async t=>{
 const {order,DB}=setup(t);const key=crypto.randomUUID();
 const responses=await Promise.all([order(input(),key),order(input(),key)]);
 // A racing initial supplier refresh may ask the second request to retry.
 assert(responses.some(r=>r.status===201));
 const retry=await order(input(),key);assert.equal(retry.status,200);
 assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count,1);
 const conflict=await order(input({customer:{...input().customer,name:"Different customer"}}),key);assert.equal(conflict.status,409);
});
test("rejects tampered prices, invalid sizes and insufficient availability without inserting",async t=>{
 const {order,DB}=setup(t);
 assert.equal((await order(input({items:[{...input().items[0],unitPriceCents:1}]}))).status,409);
 assert.equal((await order(input({items:[{sku:"6411",size:"invented",quantity:1,unitPriceCents:46451}]}))).status,409);
 assert.equal((await DB.prepare("SELECT count(*) AS count FROM order_requests").first()).count,0);
});
test("does not exceed a product stock total across two shoe sizes",async t=>{
 const shoe=catalogueSeed.products.find(p=>p.sku==="6411");
 const {order,env}=setup(t,{SUPPLIER_FETCH:async()=>Response.json({data:sources().map(p=>p.source_product_id==="6411"?{...p,stock_available:1,sizes:[{size:"9.5",quantity:1},{size:"10",quantity:1}]}:p),totalPages:1})});
 await getCatalogue(env,{force:true});
 const r=await order(input({items:["9.5","10"].map(size=>({sku:shoe.sku,size,quantity:1,unitPriceCents:shoe.usdCents}))}));
 assert.equal(r.status,409);
});
test("rejects anonymous and different-account access to every private operation",async t=>{
 const {request,order}=setup(t);await order();
 for(const path of ["/api/admin/orders","/api/admin/settings","/api/admin/export"]){
  assert.equal((await request(path)).status,401);
  assert.equal((await request(path,{headers:{"oai-authenticated-user-id":"someone-else"}})).status,403);
 }
 assert.equal((await request("/api/admin/settings",{method:"POST",body:{formspreeEndpoint:""}})).status,401);
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",owner:true,body:{}})).status,404);
});
test("blocks cross-origin writes, malformed JSON, overlong fields and oversized bodies",async t=>{
 const {request,order}=setup(t);
 assert.equal((await request("/api/orders",{method:"POST",body:input(),headers:{origin:"https://evil.test"}})).status,403);
 assert.equal((await order(input({customer:{...input().customer,name:"x".repeat(121)}}))).status,400);
 assert.equal((await order(input({website:"spam"}))).status,400);
 assert.equal((await order(input({customer:{...input().customer,notes:"x".repeat(25000)}}))).status,413);
 assert.equal((await request("/api/orders",{method:"POST",body:input(),headers:{"content-type":"text/plain"}})).status,415);
});
test("owner bootstrap is authenticated, secret-protected and cannot replace an owner",async t=>{
 const {request,env}=setup(t,{ADMIN_USER_ID:undefined,OWNER_SETUP_SECRET:"test-secret"});
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",body:{},headers:{"x-owner-setup":"test-secret"}})).status,401);
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",owner:true,body:{},headers:{"x-owner-setup":"wrong"}})).status,403);
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",owner:true,body:{},headers:{"x-owner-setup":"test-secret"}})).status,200);
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",body:{},headers:{"x-owner-setup":"test-secret","oai-authenticated-user-id":"other"}})).status,404);
 assert.equal((await (await request("/api/session",{owner:true})).json()).isAdmin,true);
 env.OWNER_SETUP_SECRET=undefined;
 assert.equal((await request("/api/admin/bootstrap",{method:"POST",owner:true,body:{}})).status,404);
});
test("email failure never loses an order; explicit retry sends once and stores provider result",async t=>{
 let calls=0;
 const {order,request,env,pending}=setup(t,{FORMSPREE_ENDPOINT:"https://formspree.io/f/testform",NOTIFICATION_FETCH:async(_url,options)=>{
  calls++;const payload=JSON.parse(options.body);assert.match(payload.message,/SKU 6161/);assert.match(payload.message,/Expected commission/);assert.equal(options.headers.referer,"https://future-atelier.info375412.chatgpt.site/checkout");assert.equal(options.headers.origin,"https://future-atelier.info375412.chatgpt.site");
  return calls===1?new Response("",{status:503}):Response.json({ok:true});
 }});
 assert.equal((await order()).status,201);await Promise.all(pending);
 let list=await (await request("/api/admin/orders",{owner:true})).json();const id=list.orders[0].id;assert.equal(list.orders[0].notification.status,"failed");
 assert.equal((await notifyOrder(env,id,{force:true})).sent,true);
 await notifyOrder(env,id,{force:true});assert.equal(calls,2);
 list=await (await request("/api/admin/orders",{owner:true})).json();assert.equal(list.orders[0].notification.status,"sent");
});
test("only accepts the exact Formspree endpoint shape, preventing arbitrary server requests",()=>{
 for(const endpoint of ["https://evil.test/f/abcdef","https://formspree.io.evil.test/f/abcdef","http://127.0.0.1/f/abcdef","https://formspree.io/f/abcdef?x=1"])assert.throws(()=>validateNotificationEndpoint(endpoint));
 assert.equal(validateNotificationEndpoint("https://formspree.io/f/abcdefgh"),"https://formspree.io/f/abcdefgh");
});
test("rate limits new requests while allowing idempotent receipt recovery",async t=>{
 const {order}=setup(t);const key=crypto.randomUUID();assert.equal((await order(input(),key)).status,201);
 for(let i=1;i<10;i++)assert.equal((await order()).status,201);
 assert.equal((await order()).status,429);assert.equal((await order(input(),key)).status,200);
});
test("supplier failures retain the real timestamp and prevent unchecked submissions",async t=>{
 const {env,order}=setup(t,{SUPPLIER_FETCH:async()=>{throw new Error("offline");}});
 const old={...catalogueSeed,capturedAt:"2020-01-01T00:00:00.000Z"};
 await env.DB.prepare("INSERT INTO catalogue_cache (key,data) VALUES (?,?)").bind("launch",JSON.stringify(old)).run();
 const data=await getCatalogue(env,{force:true});assert.equal(data.capturedAt,old.capturedAt);assert.equal(data.live.freshness,"stale");
 assert.equal((await order()).status,503);
});
test("refresh keeps reviewed imagery and disables missing supplier products",async()=>{
 const data=await fetchSupplierCatalogue(async()=>Response.json({data:sources().slice(1),totalPages:1}));
 assert.equal(data.products[0].stock,0);assert.deepEqual(data.products[1].images,catalogueSeed.products[1].images);
 assert.equal(data.products[1].usdCents,catalogueSeed.products[1].usdCents);
});
test("owner edits use optimistic revision checks and archive is reversible",async t=>{
 const {order,request}=setup(t);await order();
 let saved=(await (await request("/api/admin/orders",{owner:true})).json()).orders[0];
 const body={revision:saved.revision,status:"quoted",notes:"Contact supplier",tracking:"",quotedTotalCents:60000,commissionReceivedCents:null,archived:true};
 const r=await request("/api/admin/orders/"+saved.id,{owner:true,method:"PATCH",body});assert.equal(r.status,200);saved=await r.json();assert.equal(saved.revision,2);
 assert.equal((await request("/api/admin/orders/"+saved.id,{owner:true,method:"PATCH",body})).status,409);
 assert.equal((await (await request("/api/admin/orders",{owner:true})).json()).orders.length,0);
 assert.equal((await (await request("/api/admin/orders?archived=true",{owner:true})).json()).orders.length,1);
 assert.equal((await request("/api/admin/orders/"+saved.id,{owner:true,method:"PATCH",body:{...body,revision:2,archived:false}})).status,200);
 const full=await (await request("/api/admin/orders/"+saved.id,{owner:true})).json();assert.equal(full.history.length,3);
});
test("CSV is private, contains order items and escapes spreadsheet formulas",async t=>{
 const {order,request}=setup(t);await order(input({customer:{...input().customer,name:"=SUM(1+1)"}}));
 const r=await request("/api/admin/export",{owner:true});assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
 const csv=await r.text();assert(csv.includes("\"'=SUM(1+1)\""));assert(csv.includes("6161 x1"));
});
test("notification settings persist in the database without a secret in the public catalogue",async t=>{
 const {request,env}=setup(t);await setSetting(env,"formspree_endpoint","https://formspree.io/f/abcdefgh");
 const settings=await (await request("/api/admin/settings",{owner:true})).json();assert.equal(settings.notificationConfigured,true);
 const catalogue=await (await request("/api/catalogue")).text();assert(!catalogue.includes("abcdefgh"));assert(!catalogue.includes("customer_email"));
});

test("archived requests never generate delayed email alerts",async t=>{
 let calls=0;const {order,env,pending,DB}=setup(t);
 await order();await Promise.all(pending);
 const row=await DB.prepare("SELECT id FROM order_requests LIMIT 1").first();
 await DB.prepare("UPDATE order_requests SET archived = 1 WHERE id = ?").bind(row.id).run();
 env.FORMSPREE_ENDPOINT="https://formspree.io/f/testform";
 env.NOTIFICATION_FETCH=async()=>{calls++;return Response.json({ok:true});};
 assert.equal((await notifyOrder(env,row.id,{force:true})).sent,false);assert.equal(calls,0);
});

test("configured owners close bootstrap even if hosting retains the old setup secret",async t=>{
 const {request}=setup(t,{OWNER_SETUP_SECRET:"old-setup-secret"});
 for(const owner of [false,true])assert.equal((await request("/api/admin/bootstrap",{method:"POST",owner,body:{}})).status,404);
});

test("saved notification settings override retained environment values, including disconnect",async t=>{
 const {env}=setup(t,{FORMSPREE_ENDPOINT:"https://formspree.io/f/oldform1"});
 assert.equal(await notificationEndpoint(env),"https://formspree.io/f/oldform1");
 await setSetting(env,"formspree_endpoint","https://formspree.io/f/newform1");
 assert.equal(await notificationEndpoint(env),"https://formspree.io/f/newform1");
 await setSetting(env,"formspree_endpoint","");
 assert.equal(await notificationEndpoint(env),"");
});

test("hosted WebP assets get their proper MIME type without changing errors or HTML",async t=>{
 const {request,env}=setup(t,{ASSETS:{fetch:async()=>new Response("image bytes",{headers:{"content-type":"application/octet-stream"}})}});
 for(const path of ["/products/6161/optimized/studio-retouched-v1-480.webp","/campaign/watch-hero-1440.webp"]){
  const response=await request(path);assert.equal(response.headers.get("content-type"),"image/webp");assert.equal(await response.text(),"image bytes");
 }
 env.ASSETS.fetch=async()=>new Response("missing",{status:404,headers:{"content-type":"application/octet-stream"}});
 assert.equal((await request("/products/missing.webp")).status,404);
 env.ASSETS.fetch=async()=>new Response("<html></html>",{headers:{"content-type":"text/html"}});
 assert.equal((await request("/products/not-an-image.webp")).headers.get("content-type"),"text/html");
});


test("owner can resend accepted alerts once per observed attempt, without automatic duplicates", async t => {
 let calls=0; const {order,request,pending,env}=setup(t,{FORMSPREE_ENDPOINT:"https://formspree.io/f/testform",NOTIFICATION_FETCH:async()=>{calls++;return Response.json({ok:true});}});
 await order(); await Promise.all(pending);
 const saved=(await (await request("/api/admin/orders",{owner:true})).json()).orders[0];
 const path="/api/admin/orders/"+saved.id+"/notify", body={resendAccepted:true,expectedAttempts:saved.notification.attempts};
 assert.equal((await request(path,{method:"POST",body})).status,401);
 assert.equal((await request(path,{method:"POST",body,headers:{"oai-authenticated-user-id":"other"}})).status,403);
 assert.equal((await request(path,{method:"POST",body,owner:true,headers:{origin:"https://evil.test"}})).status,403);
 assert.equal((await request(path,{method:"POST",body:{resendAccepted:true},owner:true})).status,400);
 const results=await Promise.all([request(path,{method:"POST",body,owner:true}),request(path,{method:"POST",body,owner:true})]);
 const outputs=await Promise.all(results.map(r=>r.json())); assert.equal(outputs.filter(r=>r.sent).length,1); assert.equal(calls,2);
 assert.equal((await (await request(path,{method:"POST",body,owner:true})).json()).sent,false);
 await notifyOrder(env,saved.id); assert.equal(calls,2);
 const detail=await (await request("/api/admin/orders/"+saved.id,{owner:true})).json(); assert(detail.history.some(e=>e.detail.includes("another email alert")));
});

test("drafts persist privately, check revisions, and never send or update order status", async t => {
 let calls=0;const {order,request,env}=setup(t);await order();
 env.NOTIFICATION_FETCH=async()=>{calls++;return Response.json({ok:true});};
 const saved=(await (await request("/api/admin/orders",{owner:true})).json()).orders[0];
 const path="/api/admin/orders/"+saved.id+"/drafts";
 const body={kind:"quote",subject:"Quote for review",body:"PRIVATE DRAFT",revision:0,orderRevision:saved.revision};
 for(const method of ["GET","POST"]){assert.equal((await request(path,{method,...(method==="POST"?{body}:{})})).status,401);assert.equal((await request(path,{method,headers:{"oai-authenticated-user-id":"other"},...(method==="POST"?{body}:{})})).status,403);}
 assert.equal((await request(path,{method:"POST",body,owner:true,headers:{origin:"https://evil.test"}})).status,403);
 const r=await request(path,{method:"POST",body,owner:true});assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
 assert.equal((await r.json()).drafts[0].revision,1);
 assert.equal((await request(path,{method:"POST",body,owner:true})).status,409);
 assert.equal((await request(path,{method:"POST",body:{...body,revision:1,subject:"Bad\nBcc: other"},owner:true})).status,400);
 assert.equal((await request(path,{method:"POST",body:{...body,revision:1,orderRevision:99},owner:true})).status,409);
 assert.equal((await request(path,{method:"POST",body:{...body,revision:1,body:"Updated"},owner:true})).status,200);
 assert.equal((await (await request(path,{owner:true})).json()).drafts[0].body,"Updated");
 const detail=await (await request("/api/admin/orders/"+saved.id,{owner:true})).json(); assert.equal(detail.status,"requested");assert.equal(detail.revision,saved.revision);assert.equal(calls,0);
 assert(!(await (await request("/api/catalogue")).text()).includes("PRIVATE DRAFT"));
});

test("media route sets WebP MIME, supports HEAD and refuses unrelated assets and HTML", async t => {
 const {request,env}=setup(t,{ASSETS:{fetch:async req=>{assert.equal(new URL(req.url).pathname,"/products/6161/test.webp");return new Response(req.method==="HEAD"?null:"WEBP",{headers:{"content-type":"application/octet-stream"}});}}});
 const path="/api/media/products/6161/test.webp";
 let r=await request(path);assert.equal(r.status,200);assert.equal(r.headers.get("content-type"),"image/webp");assert.equal(await r.text(),"WEBP");
 r=await request(path,{method:"HEAD"});assert.equal(r.status,200);assert.equal(await r.text(),"");
 assert.equal((await request("/api/media/assets/private.json")).status,404);assert.equal((await request(path,{method:"POST",body:{}})).status,405);
 env.ASSETS.fetch=async()=>new Response("<html>",{headers:{"content-type":"text/html"}});assert.equal((await request(path)).status,404);
});
