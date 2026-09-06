import {existsSync,readFileSync} from "node:fs";
import path from "node:path";
import process from "node:process";
import {describe,expect,it} from "vitest";
import {filterProducts,formatUsd,groupedProducts,products,catalogueMeta} from "./catalogue";
const root=path.join(process.cwd(),"public");
describe("watches and shoes launch edit",()=>{
 it("has five watches and five shoes with ten unique SKUs",()=>{expect(products).toHaveLength(10);expect(new Set(products.map(p=>p.sku)).size).toBe(10);expect(groupedProducts).toHaveLength(2);for(const g of groupedProducts)expect(g.products).toHaveLength(5);});
 it("searches real product details and filters departments",()=>{expect(filterProducts({query:"6161"}).map(p=>p.sku)).toEqual(["6161"]);expect(filterProducts({department:"watches"})).toHaveLength(5);expect(filterProducts({query:"POSH"})).toHaveLength(3);expect(filterProducts({query:"zzzz"})).toHaveLength(0);});
 it("uses exact cents and no made-up exchange rate",()=>{expect(formatUsd(385767)).toBe("$3,857.67");expect(catalogueMeta.pricing.markup).toBe(0);expect(catalogueMeta.pricing.currency).toBe("USD");});
 it("ships every referenced gallery, keeping originals and excluding rejected AI photos",()=>{
  for(const p of products){expect(p.images.length).toBeGreaterThan(2);for(const i of p.images)expect(existsSync(path.join(root,i.slice(1)))).toBe(true);expect(p.images.some(i=>i.includes("original-01"))).toBe(true);}
  for(const sku of ["6411","7129","7388","7918"])expect(products.find(p=>p.sku===sku).retouchedImages).toEqual([]);
  expect(products.filter(p=>p.retouchedImages.length)).toHaveLength(6);
 });
 it("has the real configured request destination",()=>{expect(JSON.parse(readFileSync("src/data/store.json","utf8")).email).toBe("alinojoumi8@gmail.com");});
});
