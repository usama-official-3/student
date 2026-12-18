-- Phase 11: study plans & sessions

CREATE TABLE `study_plans` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `week_start` DATE NOT NULL,
    `generated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `algorithm_version` VARCHAR(32) NOT NULL,
    `user_edited` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `study_sessions` (
    `id` VARCHAR(191) NOT NULL,
    `plan_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `course_id` VARCHAR(191) NULL,
    `title` VARCHAR(200) NOT NULL,
    `topic` VARCHAR(120) NULL,
    `scheduled_date` DATE NOT NULL,
    `start_minute` INTEGER NOT NULL,
    `duration_minutes` INTEGER NOT NULL,
    `priority_score` DECIMAL(10, 4) NOT NULL,
    `source` VARCHAR(16) NOT NULL DEFAULT 'auto',
    `status` VARCHAR(16) NOT NULL DEFAULT 'planned',
    `sort_order` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `study_plans_user_id_week_start_idx` ON `study_plans`(`user_id`, `week_start`);
CREATE INDEX `study_sessions_plan_id_sort_order_idx` ON `study_sessions`(`plan_id`, `sort_order`);
CREATE INDEX `study_sessions_user_id_scheduled_date_idx` ON `study_sessions`(`user_id`, `scheduled_date`);

ALTER TABLE `study_plans` ADD CONSTRAINT `study_plans_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `study_sessions` ADD CONSTRAINT `study_sessions_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `study_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `study_sessions` ADD CONSTRAINT `study_sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `study_sessions` ADD CONSTRAINT `study_sessions_course_id_fkey` FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
