import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { App } from "../App";
import { getProduct } from "../catalogue/catalogue";

async function prepare(fetcher) {
  localStorage.setItem("future-atelier.bag.v2", JSON.stringify({ items: [{ sku: "6161", size: "", quantity: 1 }] }));
  window.history.replaceState({}, "", "/checkout");
  vi.stubGlobal("fetch", vi.fn(fetcher));
  const user = userEvent.setup();
  render(<App />);
  await screen.findByLabelText("Your name");
  for (const [label, value] of [
    ["Your name", "Test Buyer"],
    ["Email address", "test@example.com"],
    ["Delivery country", "Canada"],
    ["City or region", "Toronto"],
  ]) {
    await user.type(screen.getByLabelText(label, { exact: true }), value);
  }
  await user.click(screen.getByRole("button", { name: /review reservation/i }));
  return user;
}

it("retains the bag and contact details on failure and reuses the idempotency key on retry", async () => {
  const keys = [];
  let attempts = 0;
  const user = await prepare(async (url, options) => {
    if (url !== "/api/orders") return new Response("{}", { status: 503 });
    keys.push(options.headers["Idempotency-Key"]);
    attempts++;
    if (attempts === 1) throw new Error("Network offline");
    return Response.json({
      status: "received",
      reference: "FA-RETRY-1234567890",
      subtotalCents: getProduct("6161").usdCents,
      receivedAt: new Date().toISOString(),
      reserved: true,
    });
  });

  await user.click(screen.getByRole("button", { name: /confirm & hold timepiece/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your bag and details are still here.");
  expect(screen.getByRole("main")).toHaveTextContent("test@example.com");
  expect(screen.getByRole("button", { name: "Open bag, 1 items" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /retry reservation/i }));
  expect(await screen.findByText("Request FA-RETRY-1234567890")).toBeInTheDocument();
  expect(keys[0]).toBe(keys[1]);
  expect(sessionStorage.getItem("future-atelier.request-attempt.v1")).toBeNull();
});

it("still allows idempotent receipt recovery after an uncertain failure even if live stock refreshes to 0", async () => {
  const keys = [];
  let orderAttempts = 0;
  let serverCommitted = false;
  const user = await prepare(async (url, options) => {
    if (url === "/api/catalogue") {
      const cat = await import("../data/catalogue.snapshot.json");
      return Response.json({
        ...cat.default,
        products: cat.default.products.map((p) => (p.sku === "6161" ? { ...p, stock: serverCommitted ? 0 : 1 } : p)),
      });
    }
    if (url !== "/api/orders") return new Response("{}", { status: 503 });
    keys.push(options.headers["Idempotency-Key"]);
    orderAttempts++;
    if (orderAttempts === 1) {
      serverCommitted = true;
      throw new Error("Connection dropped after server saved reservation");
    }
    return Response.json({
      status: "received",
      reference: "FA-RECOVER-0001",
      subtotalCents: getProduct("6161").usdCents,
      receivedAt: new Date().toISOString(),
      reserved: true,
    });
  });

  await user.click(screen.getByRole("button", { name: /confirm & hold timepiece/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your bag and details are still here.");

  // Simulate user switching tabs and returning, triggering LiveCatalogue visibility refresh -> stock 0 for SKU 6161
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  document.dispatchEvent(new Event("visibilitychange"));
  await waitFor(() => expect(screen.getByRole("button", { name: /retry reservation/i })).toBeEnabled());

  await user.click(screen.getByRole("button", { name: /retry reservation/i }));
  expect(await screen.findByText("Request FA-RECOVER-0001")).toBeInTheDocument();
  expect(keys[0]).toBe(keys[1]);
});

it("double-clicking the submission button starts only one reservation", async () => {
  let calls = 0;
  let finish;
  const user = await prepare(async (url) => {
    if (url !== "/api/orders") return new Response("{}", { status: 503 });
    calls++;
    return new Promise((resolve) => {
      finish = resolve;
    });
  });
  await user.dblClick(screen.getByRole("button", { name: /confirm & hold timepiece/i }));
  await waitFor(() => expect(calls).toBe(1));
  expect(screen.getByRole("button", { name: /holding your timepiece/i })).toBeDisabled();
  finish(
    Response.json({
      status: "received",
      reference: "FA-ONCE-1234567890",
      subtotalCents: 385767,
      receivedAt: new Date().toISOString(),
      reserved: true,
    }),
  );
  expect(await screen.findByText("Request FA-ONCE-1234567890")).toBeInTheDocument();
});

it("shows the sign-in boundary without fetching private orders or inventory for anonymous visitors", async () => {
  window.history.replaceState({}, "", "/atelier");
  const paths = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
      paths.push(url);
      return url === "/api/session"
        ? Response.json({ authenticated: false, isAdmin: false, signInUrl: "/signin-with-chatgpt?return_to=%2Fatelier" })
        : new Response("{}", { status: 503 });
    }),
  );
  render(<App />);
  expect(await screen.findByRole("link", { name: /sign in/i })).toHaveAttribute("href", "/signin-with-chatgpt?return_to=%2Fatelier");
  expect(paths.some((path) => path.startsWith("/api/admin"))).toBe(false);
});
