const money = cents => "$" + (cents / 100).toFixed(2) + " USD";
// Prevent copied customer or supplier text from introducing header-like lines.
// eslint-disable-next-line no-control-regex
const oneLine = value => String(value ?? "").replace(/[\r\n\x00-\x1f\x7f]/g, " ");

export function createCustomerDraft(order, kind) {
  const items = order.lines.map(line => `${oneLine(line.name)} · SKU ${line.sku}${line.size ? " · Size " + oneLine(line.size) : ""} · Qty ${line.quantity}`).join("\n");
  const intro = `Hello ${oneLine(order.customer.name)},\n\nRegarding your Future Atelier request ${order.reference}:\n\n${items}\n\n`;
  const body = kind === "shipping"
    ? intro + `Shipping update: [Confirm dispatch status and date]\nCarrier / tracking: ${order.tracking ? oneLine(order.tracking) : "[Add carrier and tracking reference]"}\nExpected delivery: [Add confirmed estimate]\n\nPlease reply if you need help with delivery.\n\nFuture Atelier`
    : intro + `Final total: ${order.quotedTotalCents === null ? "[Add confirmed final total in USD]" : money(order.quotedTotalCents)}\nStock and selected size: [Confirm availability]\nShipping, taxes and duties: [State what the total includes and any charges due separately]\nDelivery estimate: [Add confirmed estimate]\nPayment method: [Add agreed payment instructions; never request card details by email]\nCancellation and returns: [Add applicable terms]\nQuote valid until: [Add expiry]\n\nPlease reply to confirm these details before we arrange payment and place the order.\n\nFuture Atelier`;
  return { kind, subject: `Your Future Atelier ${kind === "shipping" ? "shipping update" : "quote"} · ${order.reference}`, body, revision: 0, orderRevision: order.revision };
}

export function draftMailto(email, draft) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
}
