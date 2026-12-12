import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowClockwise, ArrowRight, DownloadSimple, LockKey, Package, X } from "@phosphor-icons/react";
import { api } from "../commerce/api";
import { formatUsd } from "../catalogue/catalogue";
import { mediaUrl } from "../catalogue/media";
import { CustomerDraftEditor } from "../components/CustomerDraftEditor";
import { useCatalogue } from "../catalogue/LiveCatalogue";

const statuses = ["requested", "quoted", "confirmed", "paid", "shipped", "delivered", "cancelled", "refunded"];
const label = (value) => value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
const date = (value) => (value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");
const amount = (cents) => (cents === null || cents === undefined ? "" : (cents / 100).toFixed(2));
const toCents = (value) => (value === "" ? null : Math.round(Number(value) * 100));

export function AdminPage() {
  const [session, setSession] = useState(null);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [data, setData] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [invQuery, setInvQuery] = useState("");
  const [invDrafts, setInvDrafts] = useState({});
  const [settings, setSettings] = useState(null);
  const [endpoint, setEndpoint] = useState("");
  const [filters, setFilters] = useState({ status: "all", q: "", archived: false, offset: 0 });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [draftDirty, setDraftDirty] = useState(false);

  const catalogue = useCatalogue();
  const latestLoad = useRef(0);
  const detailVersion = useRef(0);

  const refreshOrders = useCallback(async () => {
    const version = ++latestLoad.current;
    const next = await api("/api/admin/orders?" + new URLSearchParams({ ...filters, archived: String(filters.archived) }));
    if (version === latestLoad.current) setData(next);
  }, [filters]);

  const refreshInventory = useCallback(async () => {
    const res = await api("/api/admin/inventory");
    setInventory(res.items || []);
    setInvDrafts(Object.fromEntries((res.items || []).map((i) => [i.sku, String(i.stock)])));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api("/api/session", { signal: controller.signal })
      .then(setSession)
      .catch((error) => {
        if (!controller.signal.aborted) setFailure(error.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!session?.isAdmin) return;
    let active = true;
    api("/api/admin/settings")
      .then((value) => {
        if (active) {
          setSettings(value);
          setEndpoint(value.formspreeEndpoint);
        }
      })
      .catch((error) => {
        if (active) setFailure(error.message);
      });
    api("/api/admin/inventory")
      .then((res) => {
        if (active) {
          setInventory(res.items || []);
          setInvDrafts(Object.fromEntries((res.items || []).map((i) => [i.sku, String(i.stock)])));
        }
      })
      .catch((error) => {
        if (active) setFailure(error.message);
      });
    return () => {
      active = false;
    };
  }, [session?.isAdmin, refreshInventory]);

  useEffect(() => {
    if (!session?.isAdmin) return;
    refreshOrders().catch((error) => setFailure(error.message));
    const id = setInterval(() => {
      if (!document.hidden) refreshOrders().catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, [session?.isAdmin, refreshOrders]);

  async function action(fn, message) {
    if (busy) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      await fn();
      if (message) setNotice(message);
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function choose(id) {
    if (draftDirty) {
      setFailure("Save your customer draft before opening another reservation.");
      return;
    }
    const version = ++detailVersion.current;
    await action(async () => {
      const order = await api("/api/admin/orders/" + id);
      if (version === detailVersion.current) setSelected(order);
    });
  }

  async function saveStock(sku) {
    const raw = invDrafts[sku];
    if (!/^\d+$/.test(String(raw ?? "").trim())) {
      setFailure(`Enter a whole non-negative stock number for SKU ${sku}.`);
      return;
    }
    const stock = Number(raw);
    await action(async () => {
      await api(`/api/admin/inventory/${sku}`, { method: "PATCH", body: { stock } });
      await refreshInventory();
      await catalogue.refresh();
    }, `On-hand stock for SKU ${sku} updated to ${stock}.`);
  }

  async function saveSettings(event) {
    event.preventDefault();
    await action(async () => {
      setSettings(await api("/api/admin/settings", { method: "POST", body: { formspreeEndpoint: endpoint.trim() } }));
    }, "Email notification connection saved.");
  }

  const changeFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, offset: 0 }));
  const filteredInventory = inventory.filter((item) => {
    const q = invQuery.trim().toLowerCase();
    if (!q) return true;
    return [item.sku, item.name, item.brand, item.silhouetteName, item.variantLabel].join(" ").toLowerCase().includes(q);
  });

  return (
    <main id="main-content" className="atelier-page" tabIndex="-1">
      <header className="atelier-heading">
        <div>
          <p className="eyebrow eyebrow--gold">
            <LockKey aria-hidden="true" /> Private watch desk
          </p>
          <h1>
            Vault &amp; <em>reservations.</em>
          </h1>
          <p>Manage direct buyer reservations, on-hand watch counts, customer quotes, and shipments.</p>
        </div>
        <Link className="text-link" to="/shop">
          View storefront <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      {failure && (
        <div className="form-errors" role="alert">
          {failure}
        </div>
      )}
      {notice && (
        <p className="atelier-notice" role="status">
          {notice}
        </p>
      )}

      {!session ? (
        <p role="status">Checking your access…</p>
      ) : !session.isAdmin ? (
        <section className="atelier-signin">
          <LockKey size={36} aria-hidden="true" />
          <h2>For the vault owner.</h2>
          <p>
            {session.authenticated
              ? "You are signed in, but this account does not own the atelier. Sign in with the owner account."
              : "Customer details and live inventory controls stay private. Sign in with the owner account to manage reservations."}
          </p>
          <a className="button button--gold" href={session.signInUrl} target="_top">
            Sign in <ArrowRight aria-hidden="true" />
          </a>
        </section>
      ) : (
        <>
          {session.development && (
            <p className="atelier-notice">
              Local preview · reservations and stock edits stay in local SQLite on this machine.
            </p>
          )}

          <section className="atelier-metrics" aria-label="Order overview">
            {[
              ["New reservations", data?.totals.new_requests ?? 0],
              ["Active orders", data?.totals.total ?? 0],
              ["Active order volume", formatUsd(data?.totals.merchandise_cents ?? 0)],
              ["Recorded payments", formatUsd(data?.totals.received_commission_cents ?? 0)],
            ].map(([title, value]) => (
              <article key={title}>
                <p>{title}</p>
                <strong>{value}</strong>
              </article>
            ))}
          </section>

          <p className="atelier-caption">
            Reservations atomically hold on-hand inventory. Setting an order to Cancelled or Refunded automatically
            restores its held timepiece count once.
          </p>

          <section className="atelier-inbox">
            <header>
              <div>
                <p className="eyebrow">Direct client reservations</p>
                <h2>Watch reservations</h2>
              </div>
              <div className="atelier-actions">
                <button
                  className="button button--outline"
                  disabled={busy}
                  onClick={() => action(async () => { await refreshOrders(); await refreshInventory(); }, "Inbox and inventory refreshed.")}
                >
                  <ArrowClockwise aria-hidden="true" /> Refresh
                </button>
                <a className="button button--outline" href="/api/admin/export" download>
                  <DownloadSimple aria-hidden="true" /> Export CSV
                </a>
              </div>
            </header>

            <div className="atelier-filters">
              <label className="request-field">
                <span>Find a reservation</span>
                <input
                  type="search"
                  value={filters.q}
                  onChange={(e) => changeFilter("q", e.target.value)}
                  placeholder="Name, email or reference"
                />
              </label>
              <label className="request-field">
                <span>Status</span>
                <select
                  aria-label="Filter requests by status"
                  value={filters.status}
                  onChange={(e) => changeFilter("status", e.target.value)}
                >
                  <option value="all">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {label(status)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="atelier-checkbox">
                <input
                  type="checkbox"
                  checked={filters.archived}
                  onChange={(e) => changeFilter("archived", e.target.checked)}
                />{" "}
                Show archived reservations
              </label>
            </div>

            {!data ? (
              <p role="status">Loading reservations…</p>
            ) : !data.orders.length ? (
              <div className="atelier-empty">
                <h3>
                  {filters.q || filters.status !== "all"
                    ? "No matching reservations."
                    : filters.archived
                    ? "Nothing archived."
                    : "Ready for your first buyer."}
                </h3>
                <p>Submitted watch reservations will appear here with SKUs, held stock status, and client details.</p>
              </div>
            ) : (
              <div className="atelier-table-wrap" role="region" aria-label="Order requests table" tabIndex="0">
                <table className="atelier-table">
                  <thead>
                    <tr>
                      <th>Reservation / client</th>
                      <th>Status</th>
                      <th>Order subtotal</th>
                      <th>Email alert</th>
                      <th>
                        <span className="sr-only">Open reservation</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders.map((order) => (
                      <tr key={order.id}>
                        <th scope="row">
                          <button className="text-button" disabled={busy} onClick={() => choose(order.id)}>
                            {order.reference}
                          </button>
                          <span>{order.customer.name}</span>
                          <small>{date(order.createdAt)}</small>
                        </th>
                        <td>
                          <span className={"order-status order-status--" + order.status}>{label(order.status)}</span>
                          <small>{order.stockHeld ? "Stock held" : "Stock released"}</small>
                        </td>
                        <td>{formatUsd(order.subtotalCents)}</td>
                        <td>
                          {order.notification.status === "sent"
                            ? "Provider accepted · inbox unverified"
                            : label(order.notification.status)}
                        </td>
                        <td>
                          <button
                            className="round-action"
                            disabled={busy}
                            onClick={() => choose(order.id)}
                            aria-label={"Open request " + order.reference}
                          >
                            <ArrowRight aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="atelier-pagination">
              <button
                className="text-button"
                disabled={!filters.offset || busy}
                onClick={() => setFilters({ ...filters, offset: Math.max(0, filters.offset - 50) })}
              >
                Previous page
              </button>
              <span>Page {Math.floor(filters.offset / 50) + 1}</span>
              <button
                className="text-button"
                disabled={!data?.hasMore || busy}
                onClick={() => setFilters({ ...filters, offset: filters.offset + 50 })}
              >
                Next page
              </button>
            </div>
          </section>

          {selected && (
            <OrderEditor
              key={selected.id + ":" + selected.revision}
              order={selected}
              busy={busy}
              draftDirty={draftDirty}
              onDirtyChange={setDraftDirty}
              close={() => {
                detailVersion.current++;
                setSelected(null);
              }}
              save={async (body) =>
                action(async () => {
                  setSelected(await api("/api/admin/orders/" + selected.id, { method: "PATCH", body }));
                  await refreshOrders();
                  await refreshInventory();
                  await catalogue.refresh();
                }, "Request updated.")
              }
              retry={() =>
                action(async () => {
                  const result = await api("/api/admin/orders/" + selected.id + "/notify", {
                    method: "POST",
                    body: {
                      resendAccepted: selected.notification.status === "sent",
                      expectedAttempts: selected.notification.attempts,
                    },
                  });
                  setSelected(await api("/api/admin/orders/" + selected.id));
                  await refreshOrders();
                  if (!result.sent) {
                    throw new Error(
                      !result.configured
                        ? "Connect Formspree below before retrying."
                        : "No new alert was sent. Check Formspree status and retry.",
                    );
                  }
                }, "Email accepted by the notification provider.")
              }
            />
          )}

          {/* Live On-Hand Watch Inventory Editor */}
          <section className="atelier-inventory" aria-labelledby="inventory-editor-title">
            <header>
              <div>
                <p className="eyebrow eyebrow--gold">
                  <Package aria-hidden="true" /> Live D1 inventory ({inventory.length} references)
                </p>
                <h2 id="inventory-editor-title">On-hand watch stock</h2>
              </div>
              <label className="request-field atelier-inventory__search">
                <span>Filter watches</span>
                <input
                  type="search"
                  value={invQuery}
                  onChange={(e) => setInvQuery(e.target.value)}
                  placeholder="SKU, silhouette or colour"
                />
              </label>
            </header>

            <div className="atelier-table-wrap atelier-inventory__table" role="region" aria-label="On-hand watch stock table" tabIndex="0">
              <table className="atelier-table">
                <thead>
                  <tr>
                    <th>SKU / Watch</th>
                    <th>Price (USD)</th>
                    <th>On-hand count</th>
                    <th>Update</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInventory.map((item) => (
                    <tr key={item.sku}>
                      <th scope="row">
                        <span>
                          {item.brand} · {item.name}
                        </span>
                        <small>SKU {item.sku}</small>
                      </th>
                      <td>{formatUsd(item.usdCents)}</td>
                      <td>
                        <input
                          className="stock-input"
                          type="number"
                          min="0"
                          max="999"
                          aria-label={`Stock count for SKU ${item.sku}`}
                          value={invDrafts[item.sku] ?? String(item.stock)}
                          onChange={(e) => setInvDrafts((cur) => ({ ...cur, [item.sku]: e.target.value }))}
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="button button--outline stock-save-btn"
                          disabled={busy || String(item.stock) === String(invDrafts[item.sku] ?? item.stock)}
                          onClick={() => saveStock(item.sku)}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="atelier-settings">
            <div>
              <p className="eyebrow">Offline-first catalogue</p>
              <h2>Zero upstream dependency.</h2>
              <p>
                The storefront serves your cleaned 49-watch catalogue merged with live D1 inventory—so buyer checkout
                never fails if external supplier APIs go offline. Run <code>npm run refresh:catalogue</code> from the
                CLI whenever you want to audit DesignerMall USD price parity.
              </p>
              <p>Price parity verified: {date(catalogue.capturedAt)}</p>
            </div>

            <form onSubmit={saveSettings}>
              <h3>Automatic order emails</h3>
              <p className="connection-status">
                {settings?.notificationConfigured ? "Connected to Formspree" : "Not connected yet"}
              </p>
              <p>
                Destination: {settings?.recipient ?? "alinojoumi8@gmail.com"}. Changes to the receiving email must also be
                configured in Formspree.
              </p>
              <label className="request-field">
                <span>Formspree form endpoint</span>
                <input
                  type="url"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder="https://formspree.io/f/yourform"
                />
              </label>
              <button className="button button--gold" disabled={busy || !settings}>
                Save connection
              </button>
              <p className="atelier-caption">
                Reservations stay safely saved in D1 even if an email fails. Provider acceptance does not confirm inbox
                delivery.
              </p>
            </form>
          </section>
        </>
      )}
    </main>
  );
}

function OrderEditor({ order, busy, close, save, retry, draftDirty, onDirtyChange }) {
  const [form, setForm] = useState({
    status: order.status,
    notes: order.notes,
    tracking: order.tracking,
    quote: amount(order.quotedTotalCents),
    payment: amount(order.paymentReceivedCents ?? order.commissionReceivedCents),
    archived: order.archived,
  });
  const [error, setError] = useState("");
  const [resendConfirmed, setResendConfirmed] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, []);

  function submit(event) {
    event.preventDefault();
    if (
      [form.quote, form.payment].some(
        (value) => value !== "" && (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > 10000000),
      )
    ) {
      setError("Enter non-negative USD amounts with at most two decimal places.");
      return;
    }
    setError("");
    save({
      revision: order.revision,
      status: form.status,
      notes: form.notes,
      tracking: form.tracking,
      archived: form.archived,
      quotedTotalCents: toCents(form.quote),
      paymentReceivedCents: toCents(form.payment),
    });
  }

  const field = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <section className="atelier-order" ref={ref} tabIndex="-1" aria-label={"Manage " + order.reference}>
      <header>
        <div>
          <p className="eyebrow">Reservation details</p>
          <h2>{order.reference}</h2>
          <p>
            {date(order.createdAt)} · revision {order.revision} · {order.stockHeld ? "Stock held" : "Stock released"}
          </p>
        </div>
        <button className="icon-button" disabled={draftDirty} onClick={close} aria-label="Close order details">
          <X aria-hidden="true" />
        </button>
      </header>

      <div className="atelier-order-grid">
        <div>
          <h3>{order.customer.name}</h3>
          <a
            className="inline-link"
            href={"mailto:" + order.customer.email + "?subject=" + encodeURIComponent("Your Future Atelier reservation " + order.reference)}
          >
            {order.customer.email}
          </a>
          <p>
            {order.customer.city}, {order.customer.country} {order.customer.postal}
          </p>
          <p className="pre-wrap">{order.customer.notes || "No customer notes."}</p>
          <ul className="atelier-items">
            {order.lines.map((line) => (
              <li key={line.sku + ":" + line.size}>
                <img src={mediaUrl(line.image)} alt="" width="80" height="80" />
                <div>
                  <strong>{line.name}</strong>
                  <p>
                    SKU {line.sku} · Qty {line.quantity}
                  </p>
                  <p>{formatUsd(line.unitPriceCents)} USD each</p>
                </div>
              </li>
            ))}
          </ul>
          <p>
            Order subtotal: <strong>{formatUsd(order.subtotalCents)} USD</strong>
          </p>
          <div className="atelier-email">
            <p>
              Email notification:{" "}
              <strong>
                {order.notification.status === "sent"
                  ? "Provider accepted · inbox unverified"
                  : label(order.notification.status)}
              </strong>
              <br />
              {order.notification.sentAt ? date(order.notification.sentAt) : "No provider confirmation yet."}
            </p>
            <p className="atelier-caption">Attempts: {order.notification.attempts}.</p>
            {order.notification.status === "sent" && (
              <label className="atelier-checkbox">
                <input
                  type="checkbox"
                  checked={resendConfirmed}
                  onChange={(e) => setResendConfirmed(e.target.checked)}
                />{" "}
                Send another owner alert even though the provider accepted the last one.
              </label>
            )}
            <button
              className="button button--outline"
              disabled={
                busy ||
                draftDirty ||
                order.archived ||
                ["cancelled", "refunded"].includes(order.status) ||
                (order.notification.status === "sent" && !resendConfirmed)
              }
              onClick={() => {
                setResendConfirmed(false);
                retry();
              }}
            >
              {order.notification.status === "sent" ? "Resend owner alert" : "Retry email notification"}
            </button>
          </div>
        </div>

        <form onSubmit={submit}>
          {error && (
            <p className="form-errors" role="alert">
              {error}
            </p>
          )}
          <div className="request-fields">
            <label className="request-field">
              <span>Order status</span>
              <select aria-label="Order status" value={form.status} onChange={(e) => field("status", e.target.value)}>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {label(status)}
                  </option>
                ))}
              </select>
            </label>
            <label className="request-field">
              <span>Final quote total · USD</span>
              <input
                inputMode="decimal"
                value={form.quote}
                onChange={(e) => field("quote", e.target.value)}
                placeholder="Not quoted yet"
              />
            </label>
            <label className="request-field">
              <span>Payment received · USD</span>
              <input
                inputMode="decimal"
                value={form.payment}
                onChange={(e) => field("payment", e.target.value)}
                placeholder="Not received yet"
              />
            </label>
            <label className="request-field">
              <span>Carrier / tracking reference</span>
              <input maxLength={240} value={form.tracking} onChange={(e) => field("tracking", e.target.value)} />
            </label>
            <label className="request-field request-field--wide">
              <span>Private fulfilment notes</span>
              <textarea
                rows="5"
                maxLength={4000}
                value={form.notes}
                onChange={(e) => field("notes", e.target.value)}
                placeholder="Box check, wrist video sent, shipping details. Never store payment credentials."
              />
            </label>
          </div>
          <label className="atelier-checkbox">
            <input type="checkbox" checked={form.archived} onChange={(e) => field("archived", e.target.checked)} /> Archive
            this reservation (can be restored)
          </label>
          <button className="button button--gold" disabled={busy || draftDirty}>
            Save request
          </button>
          <p className="atelier-caption">
            Changing status to Cancelled or Refunded automatically returns held stock to available inventory once.
          </p>
          <details>
            <summary>Request history</summary>
            <ol className="atelier-history">
              {order.history.map((event, index) => (
                <li key={index}>
                  <small>{date(event.createdAt)}</small>
                  <p>{event.detail}</p>
                </li>
              ))}
            </ol>
          </details>
        </form>
      </div>
      <CustomerDraftEditor order={order} onDirtyChange={onDirtyChange} />
    </section>
  );
}
