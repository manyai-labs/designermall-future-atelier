CREATE TABLE `catalogue_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`refresh_token` text,
	`lease_until` integer DEFAULT 0 NOT NULL,
	`next_attempt` integer DEFAULT 0 NOT NULL,
	`last_error` text
);
--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`actor_id` text NOT NULL,
	`detail` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `order_requests`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `order_events_order_idx` ON `order_events` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`request_hash` text NOT NULL,
	`customer_name` text NOT NULL,
	`customer_email` text NOT NULL,
	`customer_json` text NOT NULL,
	`lines_json` text NOT NULL,
	`subtotal_cents` integer NOT NULL,
	`commission_bps` integer DEFAULT 3000 NOT NULL,
	`commission_received_cents` integer,
	`quoted_total_cents` integer,
	`status` text DEFAULT 'requested' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`tracking` text DEFAULT '' NOT NULL,
	`archived` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`last_change_id` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`catalogue_checked_at` text NOT NULL,
	`notification_status` text DEFAULT 'pending' NOT NULL,
	`notification_attempts` integer DEFAULT 0 NOT NULL,
	`notification_lease_until` integer DEFAULT 0 NOT NULL,
	`notification_next_attempt` integer DEFAULT 0 NOT NULL,
	`notification_error` text,
	`notified_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `order_requests_reference_unique` ON `order_requests` (`reference`);--> statement-breakpoint
CREATE UNIQUE INDEX `order_requests_idempotency_key_unique` ON `order_requests` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `orders_created_idx` ON `order_requests` (`created_at`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `order_requests` (`archived`,`status`);--> statement-breakpoint
CREATE INDEX `orders_notification_idx` ON `order_requests` (`notification_status`,`notification_next_attempt`);--> statement-breakpoint
CREATE TABLE `rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rate_limits_key_idx` ON `rate_limits` (`key`);--> statement-breakpoint
CREATE TABLE `commerce_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` text NOT NULL
);
