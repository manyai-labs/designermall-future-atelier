CREATE TABLE `inventory` (
	`sku` text PRIMARY KEY NOT NULL,
	`stock` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "inventory_stock_non_negative" CHECK("inventory"."stock" >= 0)
);
--> statement-breakpoint
ALTER TABLE `order_requests` ADD `stock_held` integer DEFAULT 1 NOT NULL;
