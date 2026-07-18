CREATE TABLE `metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`value_type` text NOT NULL,
	`unit` text,
	`enum_options` text,
	`source` text NOT NULL,
	`aggregation` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `observations` (
	`id` text PRIMARY KEY NOT NULL,
	`metric_id` text NOT NULL,
	`timestamp` integer NOT NULL,
	`value` real,
	`text_value` text,
	`meta` text,
	`created_at` integer NOT NULL,
	`deleted_at` integer
);
--> statement-breakpoint
CREATE INDEX `observations_metric_timestamp` ON `observations` (`metric_id`,`timestamp`);--> statement-breakpoint
CREATE INDEX `observations_created_at` ON `observations` (`created_at`);