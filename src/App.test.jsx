import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("primary prototype journey", () => {
  it("moves from the hero through product, bag, checkout, and local confirmation", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("heading", { name: /rare design/i })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: /discover the timepiece/i }));
    expect(await screen.findByRole("heading", { name: /conquest automatic watch/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add to private bag/i }));
    expect(screen.getByRole("dialog", { name: /your bag/i })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: /continue to demo checkout/i }));

    await user.click(screen.getByRole("button", { name: /continue to currency/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/review the highlighted details/i);

    const deliveryFields = {
      email: screen.getByLabelText(/email address/i),
      firstName: screen.getByLabelText(/^first name$/i),
      lastName: screen.getByLabelText(/^last name$/i),
      address: screen.getByLabelText(/^address$/i),
      city: screen.getByLabelText(/^city$/i),
      province: screen.getByLabelText(/province/i),
      postal: screen.getByLabelText(/postal/i),
    };
    await user.type(deliveryFields.email, "client@example.com");
    await user.type(deliveryFields.firstName, "Ari");
    await user.type(deliveryFields.lastName, "Vale");
    await user.type(deliveryFields.address, "1 Atelier Lane");
    await user.type(deliveryFields.city, "Toronto");
    await user.type(deliveryFields.province, "Ontario");
    await user.type(deliveryFields.postal, "M5V 2T6");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /continue to currency/i }));

    await user.click(screen.getByLabelText(/usdt/i));
    await user.click(screen.getByRole("button", { name: /review selection/i }));
    await user.click(screen.getByRole("button", { name: /place demo order/i }));

    expect(screen.getByRole("heading", { name: /private edit is reserved, ari/i })).toBeInTheDocument();
    expect(screen.getByText(/no order was created and no funds were transferred/i)).toBeInTheDocument();
  });
});

describe("modal keyboard behavior", () => {
  it("traps focus and restores it after closing a prototype modal", async () => {
    const user = userEvent.setup();
    render(<App />);
    const account = screen.getByRole("button", { name: /account/i });

    await user.click(account);
    const close = screen.getByRole("button", { name: /^close$/i });
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: /return to the atelier/i })).toHaveFocus();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(account).toHaveFocus();
  });

  it("restores focus to the bag trigger after Escape", async () => {
    const user = userEvent.setup();
    render(<App />);
    const bag = screen.getByRole("button", { name: /open bag/i });

    await user.click(bag);
    expect(screen.getByRole("button", { name: /close bag/i })).toHaveFocus();
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog", { name: /your bag/i })).not.toBeInTheDocument();
    expect(bag).toHaveFocus();
  });
});
