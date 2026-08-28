import { getProduct } from "../catalogue/catalogue";

export const initialCartState = Object.freeze({ quantities: {} });

export function cartReducer(state, action) {
  const quantities = { ...state.quantities };
  switch (action.type) {
    case "add": {
      const sku = String(action.sku);
      quantities[sku] = (quantities[sku] ?? 0) + Math.max(1, Number(action.quantity ?? 1));
      return { quantities };
    }
    case "set": {
      const sku = String(action.sku);
      const quantity = Math.max(0, Math.trunc(Number(action.quantity) || 0));
      if (quantity === 0) delete quantities[sku];
      else quantities[sku] = quantity;
      return { quantities };
    }
    case "remove": {
      delete quantities[String(action.sku)];
      return { quantities };
    }
    case "clear":
      return { quantities: {} };
    default:
      return state;
  }
}

export function getCartLines(state) {
  return Object.entries(state.quantities)
    .map(([sku, quantity]) => ({ product: getProduct(sku), quantity }))
    .filter((line) => line.product && line.quantity > 0);
}

export function getCartCount(state) {
  return Object.values(state.quantities).reduce((total, quantity) => total + quantity, 0);
}

export function getCartTotals(state) {
  return getCartLines(state).reduce(
    (totals, { product, quantity }) => ({
      exitTenThousandths: totals.exitTenThousandths + product.exitTenThousandths * quantity,
      usdCents: totals.usdCents + product.usdCents * quantity,
    }),
    { exitTenThousandths: 0, usdCents: 0 },
  );
}
