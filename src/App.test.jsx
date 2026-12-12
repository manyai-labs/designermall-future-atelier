import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";

describe("watches-only direct boutique journey", () => {
  it("moves from watch PDP through Campaign/Macro toggle, Wrist Fit, bag, validated reservation and saved receipt", async () => {
    window.history.replaceState({}, "", "/product/6161");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) =>
        url === "/api/orders"
          ? new Response(
              JSON.stringify({
                status: "received",
                reference: "FA-TEST-1234567890",
                subtotalCents: 385767,
                receivedAt: new Date().toISOString(),
                reserved: true,
              }),
              { status: 201 },
            )
          : new Response("{}", { status: 503 }),
      ),
    );
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole("heading", { name: /conquest automatic watch/i })).toBeInTheDocument();
    // Toggle from Styled Campaign Ad to Unedited Macro
    const macroBtn = screen.getByRole("button", { name: /unedited macro/i });
    await user.click(macroBtn);
    expect(macroBtn).toHaveAttribute("aria-pressed", "true");

    // True-to-Wrist Visualizer present
    expect(screen.getByRole("heading", { name: /wears on your wrist/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add to bag & hold/i }));
    await user.click(screen.getByRole("link", { name: /reserve your timepiece/i }));
    await user.click(screen.getByRole("button", { name: /review reservation/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^your name$/i), "Ari Vale");
    await user.type(screen.getByLabelText(/^email address$/i), "client@example.com");
    await user.type(screen.getByLabelText(/^delivery country$/i), "Canada");
    await user.type(screen.getByLabelText(/^city or region$/i), "Toronto");
    await user.click(screen.getByRole("button", { name: /review reservation/i }));
    expect(screen.getByRole("button", { name: /confirm & hold timepiece/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm & hold timepiece/i }));
    expect(await screen.findByText("Request FA-TEST-1234567890")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open bag, 0 items/i })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("switches gallery images and exposes Isabel set upgrade pairing cleanly", async () => {
    window.history.replaceState({}, "", "/product/7921");
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole("link", { name: /upgrade to set/i })).toHaveAttribute("href", "/product/7412");
    const gallery = screen.getByRole("group", { name: /Product image 1 of/i });
    const before = within(gallery).getByRole("img").getAttribute("src");
    await user.click(screen.getByRole("button", { name: "Next product image" }));
    const after = within(screen.getByRole("group", { name: /Product image 2 of/i })).getByRole("img").getAttribute("src");
    expect(after).not.toBe(before);
  });

  it("supports Guided Watch Matcher and 1:1 Scale Comparer routes", async () => {
    window.history.replaceState({}, "", "/matcher");
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("heading", { name: /three tailored timepieces/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /petite/i }));
    await user.click(screen.getByRole("button", { name: /compare all 3 side-by-side/i }));
    expect(await screen.findByRole("heading", { name: /actual millimeter scale/i })).toBeInTheDocument();
  });

  it("traps focus in the bag and restores the trigger on Escape", async () => {
    window.history.replaceState({}, "", "/");
    const user = userEvent.setup();
    render(<App />);
    const bag = screen.getByRole("button", { name: /open bag/i });
    await user.click(bag);
    expect(screen.getByRole("button", { name: /close bag/i })).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(screen.getByRole("dialog")).getByRole("link", { name: /explore the collection/i })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(bag).toHaveFocus();
  });

  it("restores a saved watch bag but never contact details", async () => {
    localStorage.setItem("future-atelier.bag.v2", JSON.stringify({ items: [{ sku: "7918", size: "", quantity: 1 }] }));
    window.history.replaceState({}, "", "/");
    render(<App />);
    await waitFor(() => expect(screen.getByRole("button", { name: /open bag, 1 items/i })).toBeInTheDocument());
    expect(localStorage.getItem("future-atelier.bag.v2")).not.toContain("email");
  });

  it("renders SKU 6163 gallery and related watch images with eager loading and synchronous decoding", () => {
    window.history.replaceState({}, "", "/product/6163");
    const { container } = render(<App />);

    const mainImage = container.querySelector(".product-gallery__main .product-stage img.is-original");
    expect(mainImage).toBeInTheDocument();
    expect(mainImage).toHaveAttribute("loading", "eager");
    expect(mainImage).toHaveAttribute("decoding", "sync");

    const relatedImages = Array.from(container.querySelectorAll(".related-grid .product-stage img.is-campaign"));
    expect(relatedImages).toHaveLength(2);
    for (const img of relatedImages) {
      expect(img).toHaveAttribute("loading", "eager");
      expect(img).toHaveAttribute("decoding", "sync");
    }
  });
});
