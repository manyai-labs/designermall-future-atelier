import { sqliteTable, text, integer, index, uniqueIndex, check } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const orderRequests = sqliteTable("order_requests", {
  id: text("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  requestHash: text("request_hash").notNull(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerJson: text("customer_json").notNull(),
  linesJson: text("lines_json").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  commissionBps: integer("commission_bps").notNull().default(0),
  commissionReceivedCents: integer("commission_received_cents"),
  quotedTotalCents: integer("quoted_total_cents"),
  status: text("status").notNull().default("requested"),
  stockHeld: integer("stock_held").notNull().default(1),
  notes: text("notes").notNull().default(""),
  tracking: text("tracking").notNull().default(""),
  archived: integer("archived").notNull().default(0),
  revision: integer("revision").notNull().default(1),
  lastChangeId: text("last_change_id"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  catalogueCheckedAt: text("catalogue_checked_at").notNull(),
  notificationStatus: text("notification_status").notNull().default("pending"),
  notificationAttempts: integer("notification_attempts").notNull().default(0),
  notificationLeaseUntil: integer("notification_lease_until").notNull().default(0),
  notificationNextAttempt: integer("notification_next_attempt").notNull().default(0),
  notificationError: text("notification_error"),
  notifiedAt: text("notified_at"),
}, (table) => [
  index("orders_created_idx").on(table.createdAt),
  index("orders_status_idx").on(table.archived, table.status),
  index("orders_notification_idx").on(table.notificationStatus, table.notificationNextAttempt),
]);

export const inventory = sqliteTable("inventory", {
  sku: text("sku").primaryKey(),
  stock: integer("stock").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  check("inventory_stock_non_negative", sql`${table.stock} >= 0`),
]);

export const orderEvents = sqliteTable("order_events", {
  id: text("id").primaryKey(),
  orderId: text("order_id").notNull().references(() => orderRequests.id),
  actorId: text("actor_id").notNull(),
  detail: text("detail").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [index("order_events_order_idx").on(table.orderId)]);

export const customerDrafts = sqliteTable("customer_drafts", {
  id: text("id").primaryKey(),
  orderId: text("order_id").notNull().references(() => orderRequests.id),
  kind: text("kind").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  revision: integer("revision").notNull().default(1),
  orderRevision: integer("order_revision").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("customer_drafts_order_kind_idx").on(table.orderId, table.kind)]);

export const settings = sqliteTable("commerce_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const catalogueCache = sqliteTable("catalogue_cache", {
  key: text("key").primaryKey(),
  data: text("data").notNull(),
  refreshToken: text("refresh_token"),
  leaseUntil: integer("lease_until").notNull().default(0),
  nextAttempt: integer("next_attempt").notNull().default(0),
  lastError: text("last_error"),
});

export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, (table) => [uniqueIndex("rate_limits_key_idx").on(table.key)]);
