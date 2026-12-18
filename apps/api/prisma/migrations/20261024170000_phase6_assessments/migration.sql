-- Phase 6: assessments for grades / GPA

CREATE TABLE `assessments` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `course_id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `type` VARCHAR(32) NOT NULL,
    `weight_pct` DECIMAL(5, 2) NOT NULL,
    `max_score` DECIMAL(8, 2) NOT NULL,
    `score` DECIMAL(8, 2) NULL,
    `grade_label` VARCHAR(16) NULL,
    `grade_points` DECIMAL(4, 2) NULL,
    `is_excluded` BOOLEAN NOT NULL DEFAULT false,
    `due_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `assessments_user_id_course_id_idx` ON `assessments`(`user_id`, `course_id`);

ALTER TABLE `assessments` ADD CONSTRAINT `assessments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `assessments` ADD CONSTRAINT `assessments_course_id_fkey` FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
