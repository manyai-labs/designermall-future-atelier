/* global window, document, innerWidth, getComputedStyle */
import {chromium} from "playwright";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import sharp from "sharp";
const require=createRequire(import.meta.url);
const base=process.env.QA_BASE_URL ?? "http://127.0.0.1:4174";
const out="qa/reseller";
await mkdir(out,{recursive:true});
const catalogue=JSON.parse(await readFile("src/data/catalogue.snapshot.json","utf8"));
const browser=await chromium.launch({headless:true});
const report={base,checkedAt:new Date().toISOString(),routes:[],viewports:[],checks:[],errors:[],boundary:"Direct request review validated; no payment attempted. Separate commerce QA covers persisted submission and owner management."};
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
const page=await context.newPage();
page.on("pageerror",e=>report.errors.push(e.message));
page.on("console",m=>{if(m.type()==="error")report.errors.push(m.text());});
page.on("response",r=>{if(r.status()>=400)report.errors.push(r.status()+" "+r.url());});
const axePath=require.resolve("axe-core/axe.min.js");
async function audit(label){
 await page.addScriptTag({path:axePath});
 const result=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 if(result.length) report.checks.push({label,violations:result});
 else report.checks.push({label,axe:"pass"});
}
async function snap(name,fullPage=true){await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.screenshot({path:out+"/"+name+".png",fullPage,animations:"disabled"});}
try{
 const routes=["/","/shop","/shop/watches","/shop/shoes","/journal","/journal/choosing-your-watch","/journal/choosing-your-fit","/client-care",...catalogue.products.map(p=>"/product/"+p.sku)];
 for(const route of routes){
  const response=await page.goto(base+route);assert.equal(response.status(),200);
  await page.locator("h1").waitFor();await page.evaluate(()=>document.fonts.ready);
  const info=await page.evaluate(()=>({title:document.title,h1:document.querySelector("h1")?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,brokenImages:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src),deadLinks:[...document.querySelectorAll("a")].filter(a=>a.getAttribute("href")==="/unavailable").length}));
  assert.equal(info.overflow,false,route+" overflow");assert.equal(info.deadLinks,0);assert.deepEqual(info.brokenImages,[]);report.routes.push({route,...info});
  if(["/shop","/product/7726","/client-care","/journal/choosing-your-watch","/journal/choosing-your-fit"].includes(route)) await audit(route+" desktop");
 }
 report.checks.push({label:"18 routes, titles, image loads and dead links",result:"pass"});
 for(const width of [1440,1024,768,390,320]){
  await page.setViewportSize({width,height:width<500?844:900});
  for(const route of ["/","/shop/shoes","/product/7726","/client-care"]){
   await page.goto(base+route);await page.evaluate(()=>document.fonts.ready);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
   assert.equal(overflow,false,"Overflow "+width+" "+route);
   report.viewports.push({width,route,overflow});
  }
  await page.goto(base+"/");await snap("home-"+width);await audit("home "+width);
 }
 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+"/shop");await page.getByLabel("Search by name, SKU, brand, or department").fill("zzzzzz");
 assert.equal(await page.getByRole("heading",{name:"No pieces match those filters."}).count(),1);
 await page.getByRole("button",{name:"Clear filters",exact:true}).last().click();
 await page.locator(".shop-grid .product-card").first().waitFor();
 await page.getByLabel("Sort products").selectOption("price-asc");
 await page.waitForFunction(()=>document.querySelector(".shop-grid .price__primary")?.textContent.includes("270.14"));
 const prices=await page.locator(".shop-grid .price__primary").allTextContents();assert(prices[0].includes("270.14"));report.checks.push({label:"Search, empty state, clear and price sort",result:"pass"});
 await page.goto(base+"/product/6161");
 const main=page.locator(".product-gallery__main img");const first=await main.getAttribute("src");
 await page.getByRole("button",{name:"Next product image",exact:true}).click();assert.notEqual(await main.getAttribute("src"),first);
 await page.getByRole("button",{name:"Show image 1",exact:true}).click();assert.equal(await main.getAttribute("src"),first);
 await page.getByRole("button",{name:"View larger product image"}).click();assert(await page.locator("dialog").evaluate(d=>d.open));
 await page.keyboard.press("Escape");assert(!(await page.locator("dialog").evaluate(d=>d.open)));report.checks.push({label:"Gallery arrows, thumbnails and native zoom dialog",result:"pass"});
 await page.goto(base+"/product/6411");assert(await page.getByRole("button",{name:"Select a size to continue"}).isDisabled());
 await page.getByRole("combobox").selectOption("9.5");await page.getByRole("button",{name:"Add to bag",exact:true}).click();
 await page.getByRole("button",{name:"Close bag",exact:true}).click();await page.getByRole("combobox").selectOption("10");await page.getByRole("button",{name:"Add to bag",exact:true}).click();
 assert.equal(await page.locator(".cart-line").count(),2);
 await snap("bag-desktop",false);await audit("size-aware bag");
 await page.reload();await page.getByRole("button",{name:"Open bag, 2 items",exact:true}).click();assert.equal(await page.locator(".cart-line").count(),2);
 await page.getByRole("link",{name:"Request your order"}).click();
 await page.getByRole("button",{name:"Review order request"}).click();assert(await page.getByRole("alert").isVisible());
 for(const [label,value] of [["Your name","Preview Customer"],["Email address","preview@example.com"],["Delivery country","Canada"],["City or region","Toronto"]]) await page.getByLabel(label,{exact:true}).fill(value);
 await page.getByRole("button",{name:"Review order request"}).click();assert(await page.getByRole("button",{name:"Submit order request"}).isVisible());
 const summary=await page.locator(".request-summary").innerText();assert(summary.includes("Size 9.5"));assert(summary.includes("Size 10"));assert(summary.includes("$929.02"));
 assert.equal(await page.getByRole("link",{name:/Open email/}).count(),0);
 const storage=await page.evaluate(()=>JSON.parse(localStorage.getItem("future-atelier.bag.v2")));assert(!JSON.stringify(storage).includes("preview@example.com"));
 await snap("request-desktop");await audit("order request review");
 await page.setViewportSize({width:390,height:844});await snap("request-mobile");await audit("mobile order request review");
 await page.getByRole("button",{name:"Edit your bag"}).click();await page.getByRole("button",{name:"Clear bag",exact:true}).click();assert(await page.getByRole("heading",{name:"Your edit awaits."}).last().isVisible());await page.getByRole("button",{name:"Close bag",exact:true}).click();
 report.checks.push({label:"Two shoe sizes, persistence, validation, direct submission review and no false order confirmation",result:"pass"});
 await page.goto(base+"/");await page.getByRole("button",{name:"Open collection menu",exact:true}).click();await page.getByRole("navigation",{name:"Primary navigation",exact:true}).getByRole("link",{name:"Shoes",exact:true}).click();assert(page.url().includes("/shop/shoes"));report.checks.push({label:"Mobile navigation",result:"pass"});
 await page.emulateMedia({reducedMotion:"reduce"});const transform=await page.locator(".product-stage img").first().evaluate(e=>getComputedStyle(e).transitionDuration);report.checks.push({label:"Reduced motion",transitionDuration:transform});
 await page.setViewportSize({width:1440,height:900});await page.goto(base+"/");await snap("home-desktop");
 const curated = await page.locator(".curated").boundingBox();
 await sharp(out+"/home-desktop.png").extract({left:Math.round(curated.x),top:Math.round(curated.y),width:Math.round(curated.width),height:Math.floor(curated.height)}).png().toFile(out+"/curated-desktop.png");
 await page.goto(base+"/product/7726");await snap("product-desktop");
 await page.setViewportSize({width:390,height:844});await snap("product-mobile");
 assert.deepEqual(report.errors,[]);
 const violations=report.checks.filter(c=>c.violations?.length);
 report.result=violations.length?"needs accessibility fixes":"passed";
 await writeFile(out+"/browser-report.json",JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify({result:report.result,routes:report.routes.length,viewports:report.viewports.length,errors:report.errors,violations},null,2));
 if(violations.length)process.exitCode=1;
}catch(error){report.result="failed";report.failure=error.stack;await snap("failure");await writeFile(out+"/browser-report.json",JSON.stringify(report,null,2));throw error;}
finally{await browser.close();}
