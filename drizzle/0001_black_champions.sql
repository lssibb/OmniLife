CREATE TABLE `collector_checkpoints` (
	`collector_id` text PRIMARY KEY NOT NULL,
	`checkpoint` integer NOT NULL,
	`updated_at` integer NOT NULL
);
