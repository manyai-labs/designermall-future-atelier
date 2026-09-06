/* global window, document, innerWidth */
import {chromium} from "playwright";
import {createRequire} from "node:module";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const base=process.env.QA_BASE_URL||"http://127.0.0.1:4174";
if(!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))throw new Error("This test creates a local synthetic request only.");
const out="qa/commerce";await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:960}});
const page=await context.newPage(),errors=[],checks=[];
page.on("pageerror",error=>errors.push(error.message));
async function audit(label){
 await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
 const violations=await page.evaluate(async()=>{const result=await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}});return result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 checks.push({label,violations});assert.deepEqual(violations,[]);
}
let order;
try{
 const settings=await (await context.request.get(base+"/api/admin/settings")).json();
 assert.equal(settings.notificationConfigured,false,"Do not send provider emails from local synthetic QA.");
 await page.goto(base+"/product/6161");
 await page.getByRole("button",{name:"Add to bag",exact:true}).click();
 await page.getByRole("link",{name:"Request your order"}).click();
 for(const [name,value] of [["Your name","Local QA Customer"],["Email address","qa@example.com"],["Delivery country","Canada"],["City or region","Toronto"]])await page.getByLabel(name,{exact:true}).fill(value);
 await page.getByRole("button",{name:"Review order request"}).click();
 await page.getByRole("button",{name:"Submit order request"}).click();
 await page.locator(".receipt-reference").waitFor();
 const reference=(await page.locator(".receipt-reference").innerText()).replace(/^Request /,"");
 assert.match(reference,/^FA-/);
 await audit("saved receipt desktop");await page.screenshot({path:out+"/receipt-desktop.png",fullPage:true});
 await page.setViewportSize({width:390,height:844});await audit("saved receipt mobile");await page.screenshot({path:out+"/receipt-mobile.png",fullPage:true});
 const list=await (await context.request.get(base+"/api/admin/orders")).json();
 order=list.orders.find(o=>o.reference===reference);assert(order);assert.equal(order.customer.name,"Local QA Customer");assert.equal(order.lines[0].sku,"6161");
 await page.goto(base+"/atelier");await page.getByRole("button",{name:reference,exact:true}).waitFor();await audit("private tracker mobile");
 await page.screenshot({path:out+"/tracker-check.png",fullPage:true});
 const overflow=await page.evaluate(()=>[...document.querySelectorAll("main *")].map(e=>({tag:e.tagName,cls:e.className,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})).filter(e=>e.right>innerWidth+1&&e.left>=0).slice(0,16));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,JSON.stringify(overflow));
 await page.screenshot({path:out+"/tracker-mobile.png",fullPage:true});
 await page.setViewportSize({width:1440,height:960});await audit("private tracker desktop");await page.screenshot({path:out+"/tracker-desktop.png",fullPage:true});
 await Promise.all([page.waitForResponse(response=>response.url()===base+"/api/admin/orders/"+order.id && response.request().method()==="GET"),page.getByRole("button",{name:reference,exact:true}).click()]);
 await page.getByLabel("Order status",{exact:true}).selectOption("quoted");
 await page.getByLabel("Final quote total · USD").fill("600.00");await page.getByLabel("Private fulfilment notes").fill("LOCAL QA ONLY — no fulfilment. Archive after verification.");
 await page.getByRole("button",{name:"Save request",exact:true}).click();
 await page.getByRole("status").filter({hasText:"Request updated."}).waitFor();
 await audit("order editor desktop");await page.screenshot({path:out+"/order-desktop.png",fullPage:true});
 await page.setViewportSize({width:320,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await audit("order editor 320px");
 const saved=await (await context.request.get(base+"/api/admin/orders/"+order.id)).json();assert.equal(saved.status,"quoted");assert.equal(saved.quotedTotalCents,60000);
 const csv=await context.request.get(base+"/api/admin/export");assert.equal(csv.status(),200);assert((await csv.text()).includes(reference));
 checks.push({label:"cart submission, durable receipt, owner edit and CSV",result:"pass"});
 assert.deepEqual(errors,[]);
}catch(error){await page.screenshot({path:out+"/failure.png",fullPage:true});console.log((await page.locator("main").innerText()).slice(-2500));throw error;}finally{
 if(order){
  const saved=await (await context.request.get(base+"/api/admin/orders/"+order.id)).json();
  const result=await context.request.patch(base+"/api/admin/orders/"+order.id,{headers:{Origin:base},data:{revision:saved.revision,status:"cancelled",notes:"Archived synthetic local QA request. No customer order or email sent.",tracking:"",quotedTotalCents:saved.quotedTotalCents,commissionReceivedCents:null,archived:true}});
  assert.equal(result.status(),200);
 }
 await writeFile(out+"/report.json",JSON.stringify({base,checkedAt:new Date().toISOString(),checks,errors},null,2)+"\n");
 await browser.close();
}
console.log(JSON.stringify({checks:checks.length,errors,result:"passed",testRequest:"archived"},null,2));
