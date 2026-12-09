CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`tour_slug` text NOT NULL,
	`tour_title` text NOT NULL,
	`date` text NOT NULL,
	`pax` integer NOT NULL,
	`unit_amount` integer NOT NULL,
	`total_amount` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`customer_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text NOT NULL,
	`country` text,
	`hotel_pickup` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`paid_at` integer,
	FOREIGN KEY (`tour_slug`) REFERENCES `tours`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `bookings_status_idx` ON `bookings` (`status`);--> statement-breakpoint
CREATE INDEX `bookings_tour_date_idx` ON `bookings` (`tour_slug`,`date`);--> statement-breakpoint
CREATE TABLE `categories` (
	`slug` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`tagline` text,
	`description` text,
	`hero_image` text,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`provider` text DEFAULT 'xendit' NOT NULL,
	`provider_ref` text,
	`external_id` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`checkout_url` text,
	`raw_payload` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `payments_booking_idx` ON `payments` (`booking_id`);--> statement-breakpoint
CREATE TABLE `tour_availability` (
	`tour_slug` text NOT NULL,
	`date` text NOT NULL,
	`capacity_override` integer,
	`price_override` integer,
	`is_blackout` integer DEFAULT false NOT NULL,
	PRIMARY KEY(`tour_slug`, `date`),
	FOREIGN KEY (`tour_slug`) REFERENCES `tours`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tour_day_inventory` (
	`tour_slug` text NOT NULL,
	`date` text NOT NULL,
	`booked` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`tour_slug`, `date`),
	FOREIGN KEY (`tour_slug`) REFERENCES `tours`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `tours` (
	`slug` text PRIMARY KEY NOT NULL,
	`category_slug` text NOT NULL,
	`title` text NOT NULL,
	`overview` text DEFAULT '' NOT NULL,
	`highlights` text DEFAULT '[]' NOT NULL,
	`includes` text DEFAULT '[]' NOT NULL,
	`excludes` text DEFAULT '[]' NOT NULL,
	`price_idr` integer NOT NULL,
	`price_unit` text DEFAULT 'person' NOT NULL,
	`duration_hours` text,
	`max_per_day` integer DEFAULT 20 NOT NULL,
	`lead_time_hours` integer DEFAULT 24 NOT NULL,
	`hero_image` text,
	`images` text DEFAULT '[]' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`category_slug`) REFERENCES `categories`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `tours_category_idx` ON `tours` (`category_slug`);