CREATE TABLE `visualisations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text DEFAULT 'Untitled' NOT NULL,
	`tree_json` text NOT NULL,
	`question_id` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `dsa_questions`(`id`) ON UPDATE no action ON DELETE no action
);
