CREATE TABLE `lead_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`requestType` enum('quote','visit') NOT NULL,
	`projectType` text,
	`category` text,
	`location` text,
	`size` text,
	`plans` text,
	`start` text,
	`budget` text,
	`name` text NOT NULL,
	`contact` text NOT NULL,
	`reason` text,
	`preferredDate` text,
	`summary` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lead_submissions_id` PRIMARY KEY(`id`)
);
