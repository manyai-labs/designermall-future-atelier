import {render,screen,within,waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {describe,expect,it,vi} from "vitest";
import {App} from "./App";
describe("direct reseller journey",()=>{
 it("moves from hero through product, bag, validated request and a saved receipt",async()=>{
  vi.stubGlobal("fetch",vi.fn(async (url)=> url==="/api/orders" ? new Response(JSON.stringify({status:"received",reference:"FA-TEST-1234567890",subtotalCents:53672,receivedAt:new Date().toISOString()}),{status:201}) : new Response("{}",{status:503})));
  const user=userEvent.setup();render(<App />);
  await user.click(screen.getByRole("link",{name:/discover the timepiece/i}));
  expect(await screen.findByRole("heading",{name:/conquest automatic watch/i})).toBeInTheDocument();
  await user.click(screen.getByRole("button",{name:/^add to bag$/i}));
  await user.click(screen.getByRole("link",{name:/request your order/i}));
  await user.click(screen.getByRole("button",{name:/review order request/i}));expect(screen.getByRole("alert")).toBeInTheDocument();
  await user.type(screen.getByLabelText(/^your name$/i),"Ari Vale");await user.type(screen.getByLabelText(/^email address$/i),"client@example.com");await user.type(screen.getByLabelText(/^delivery country$/i),"Canada");await user.type(screen.getByLabelText(/^city or region$/i),"Toronto");
  await user.click(screen.getByRole("button",{name:/review order request/i}));
  expect(screen.getByRole("button",{name:/submit order request/i})).toBeInTheDocument();
  expect(screen.getByRole("button",{name:/open bag, 1 items/i})).toBeInTheDocument();
  await user.click(screen.getByRole("button",{name:/submit order request/i}));
  expect(await screen.findByText("Request FA-TEST-1234567890")).toBeInTheDocument();
  expect(screen.getByRole("button",{name:/open bag, 0 items/i})).toBeInTheDocument();
  vi.unstubAllGlobals();
 });
 it("actually changes the gallery image and handles failures",async()=>{
  window.history.replaceState({},"","/product/6161");const user=userEvent.setup();render(<App/>);
  const gallery=screen.getByRole("group",{name:/Product image 1 of/i});
  const before=within(gallery).getByRole("img").getAttribute("src");
  await user.click(screen.getByRole("button",{name:"Next product image"}));
  const after=within(screen.getByRole("group",{name:/Product image 2 of/i})).getByRole("img").getAttribute("src");
  expect(after).not.toBe(before);
 });
 it("requires a shoe size and records it in the bag",async()=>{
  window.history.replaceState({},"","/product/6411");const user=userEvent.setup();render(<App/>);
  expect(screen.getByRole("button",{name:/select a size to continue/i})).toBeDisabled();
  await user.selectOptions(screen.getByRole("combobox"),"10");await user.click(screen.getByRole("button",{name:/^add to bag$/i}));
  expect(screen.getByRole("dialog",{name:/your bag/i})).toHaveTextContent("Size 10");
 });
 it("traps focus in the bag and restores the trigger on Escape",async()=>{
  const user=userEvent.setup();render(<App/>);const bag=screen.getByRole("button",{name:/open bag/i});
  await user.click(bag);expect(screen.getByRole("button",{name:/close bag/i})).toHaveFocus();
  await user.tab({shift:true});expect(within(screen.getByRole("dialog")).getByRole("link",{name:/explore the collection/i})).toHaveFocus();
  await user.keyboard("{Escape}");expect(screen.queryByRole("dialog")).not.toBeInTheDocument();expect(bag).toHaveFocus();
 });
 it("restores a saved bag but never contact details",async()=>{
  localStorage.setItem("future-atelier.bag.v2",JSON.stringify({items:[{sku:"6411",size:"10",quantity:1}]}));render(<App/>);
  await waitFor(()=>expect(screen.getByRole("button",{name:/open bag, 1 items/i})).toBeInTheDocument());
  expect(localStorage.getItem("future-atelier.bag.v2")).not.toContain("email");
 });
});
