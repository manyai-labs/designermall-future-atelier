import { describe,expect,it } from "vitest";
import { cartReducer,getCartCount,getCartLines,getCartTotals,initialCartState,availableQuantity,restoreCart,lineKey } from "./cart";
import {getProduct} from "../catalogue/catalogue";
describe("size-aware bag",()=>{
 it("adds, changes, removes and clears",()=>{
  let s=cartReducer(initialCartState,{type:"add",sku:"6161",quantity:2});
  s=cartReducer(s,{type:"add",sku:"6143"});expect(getCartCount(s)).toBe(3);
  s=cartReducer(s,{type:"set",sku:"6161",quantity:1});expect(getCartCount(s)).toBe(2);
  s=cartReducer(s,{type:"remove",sku:"6143"});expect(getCartCount(s)).toBe(1);
  expect(cartReducer(s,{type:"clear"}).items).toHaveLength(0);
 });
 it("keeps sizes separate and rejects shoes without a valid available size",()=>{
  let s=cartReducer(initialCartState,{type:"add",sku:"6411"});expect(s.items).toHaveLength(0);
  s=cartReducer(s,{type:"add",sku:"6411",size:"9.5"});s=cartReducer(s,{type:"add",sku:"6411",size:"10"});
  expect(getCartLines(s).map((i)=>i.size)).toEqual(["9.5","10"]);
  s=cartReducer(s,{type:"remove",key:lineKey("6411","9.5")});expect(s.items[0].size).toBe("10");
 });
 it("bounds quantity by the selected variant and rejects invalid input",()=>{
  let s=cartReducer(initialCartState,{type:"add",sku:"6411",size:"10",quantity:100});
  expect(s.items[0].quantity).toBe(availableQuantity(getProduct("6411"),"10"));
  expect(cartReducer(s,{type:"add",sku:"6161",quantity:Infinity})).toEqual(s);
  expect(cartReducer(s,{type:"add",sku:"6161",quantity:-2})).toEqual(s);
  expect(cartReducer(s,{type:"add",sku:"unknown"})).toEqual(s);
  expect(cartReducer(s,{type:"add",sku:"6411",size:"7"})).toEqual(s);
 });
 it("totals integer USD cents using current catalogue data",()=>{
  const s=cartReducer(initialCartState,{type:"add",sku:"6161",quantity:2});
  expect(getCartTotals(s)).toEqual({usdCents:getProduct("6161").usdCents*2});
 });
 it("sanitizes corrupt storage and drops obsolete products and duplicate variants",()=>{
  expect(restoreCart(null)).toEqual({items:[]});
  expect(restoreCart({items:[null,{sku:"removed",quantity:2}]}).items).toHaveLength(0);
  expect(restoreCart({items:[{sku:"6161",quantity:3},{sku:"6161",quantity:4}]}).items).toHaveLength(1);
 });
});
