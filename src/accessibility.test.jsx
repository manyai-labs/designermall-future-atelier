import axe from "axe-core";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

async function expectNoStructuralViolations(container) {
  const results = await axe.run(container, {
    rules: {
      // jsdom has no layout engine, so contrast is verified in the real browser.
      "color-contrast": { enabled: false },
    },
  });
  const summary = results.violations
    .map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`)
    .join("\n");

  expect(results.violations, summary).toEqual([]);
}

describe("structural accessibility", () => {
  it.each(["/", "/product/6161", "/checkout"])(
    "has no axe violations on %s",
    async (path) => {
      window.history.replaceState({}, "", path);
      const { container } = render(<App />);

      await expectNoStructuralViolations(container);
    },
  );
});
