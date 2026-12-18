-- Phase 12: recommendation logs

CREATE TABLE `recommendation_logs` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `facts_json` JSON NOT NULL,
    `output_json` JSON NOT NULL,
    `provider` VARCHAR(32) NOT NULL,
    `model` VARCHAR(64) NOT NULL,
    `prompt_version` VARCHAR(32) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `recommendation_logs_user_id_created_at_idx` ON `recommendation_logs`(`user_id`, `created_at`);

ALTER TABLE `recommendation_logs` ADD CONSTRAINT `recommendation_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
