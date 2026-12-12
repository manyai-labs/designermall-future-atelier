import axe from "axe-core";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

async function expectNoStructuralViolations(container) {
  const results = await axe.run(container, {
    rules: {
      // jsdom has no layout engine, so contrast is verified in real Chromium & WebKit browsers.
      "color-contrast": { enabled: false },
    },
  });
  const summary = results.violations
    .map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`)
    .join("\n");

  expect(results.violations, summary).toEqual([]);
}

describe("structural accessibility across watch routes", () => {
  it.each(["/", "/shop", "/product/6161", "/compare", "/matcher", "/checkout"])(
    "has no axe violations on %s",
    async (path) => {
      window.history.replaceState({}, "", path);
      const { container } = render(<App />);

      await expectNoStructuralViolations(container);
    },
  );
});
