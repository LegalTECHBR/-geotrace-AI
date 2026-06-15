ALTER TABLE `audit_logs` ADD `deviceModel` varchar(128);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `isHosting` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `gpsLatitude` decimal(10,7);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `gpsLongitude` decimal(10,7);--> statement-breakpoint
ALTER TABLE `audit_logs` ADD `gpsAccuracy` int;