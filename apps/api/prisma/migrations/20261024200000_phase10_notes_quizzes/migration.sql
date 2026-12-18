-- Phase 10: lecture notes, quizzes, attempts, topic scores

CREATE TABLE `lecture_notes` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `course_id` VARCHAR(191) NULL,
    `title` VARCHAR(200) NOT NULL,
    `content_text` MEDIUMTEXT NOT NULL,
    `topic_tags_json` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `quizzes` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `lecture_note_id` VARCHAR(191) NOT NULL,
    `course_id` VARCHAR(191) NULL,
    `title` VARCHAR(200) NOT NULL,
    `provider` VARCHAR(32) NOT NULL,
    `model` VARCHAR(64) NOT NULL,
    `prompt_version` VARCHAR(32) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'ready',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `quiz_questions` (
    `id` VARCHAR(191) NOT NULL,
    `quiz_id` VARCHAR(191) NOT NULL,
    `ordinal` INTEGER NOT NULL,
    `topic` VARCHAR(120) NOT NULL,
    `difficulty` VARCHAR(16) NOT NULL,
    `stem` TEXT NOT NULL,
    `options_json` JSON NOT NULL,
    `correct_index` INTEGER NOT NULL,
    `explanation` TEXT NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `quiz_attempts` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `quiz_id` VARCHAR(191) NOT NULL,
    `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completed_at` DATETIME(3) NULL,
    `score_pct` DECIMAL(5, 2) NULL,
    `correct_count` INTEGER NULL,
    `total_count` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `attempt_answers` (
    `id` VARCHAR(191) NOT NULL,
    `attempt_id` VARCHAR(191) NOT NULL,
    `question_id` VARCHAR(191) NOT NULL,
    `selected_index` INTEGER NULL,
    `is_correct` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `topic_scores` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `course_id` VARCHAR(191) NULL,
    `topic` VARCHAR(120) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `correct` INTEGER NOT NULL DEFAULT 0,
    `mastery_pct` DECIMAL(5, 2) NOT NULL DEFAULT 0,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `lecture_notes_user_id_updated_at_idx` ON `lecture_notes`(`user_id`, `updated_at`);
CREATE INDEX `lecture_notes_user_id_course_id_idx` ON `lecture_notes`(`user_id`, `course_id`);
CREATE INDEX `quizzes_user_id_created_at_idx` ON `quizzes`(`user_id`, `created_at`);
CREATE INDEX `quizzes_lecture_note_id_idx` ON `quizzes`(`lecture_note_id`);
CREATE INDEX `quiz_questions_quiz_id_ordinal_idx` ON `quiz_questions`(`quiz_id`, `ordinal`);
CREATE INDEX `quiz_attempts_user_id_completed_at_idx` ON `quiz_attempts`(`user_id`, `completed_at`);
CREATE INDEX `quiz_attempts_quiz_id_idx` ON `quiz_attempts`(`quiz_id`);
CREATE UNIQUE INDEX `attempt_answers_attempt_id_question_id_key` ON `attempt_answers`(`attempt_id`, `question_id`);
CREATE UNIQUE INDEX `topic_scores_user_id_course_id_topic_key` ON `topic_scores`(`user_id`, `course_id`, `topic`);
CREATE INDEX `topic_scores_user_id_mastery_pct_idx` ON `topic_scores`(`user_id`, `mastery_pct`);

ALTER TABLE `lecture_notes` ADD CONSTRAINT `lecture_notes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `lecture_notes` ADD CONSTRAINT `lecture_notes_course_id_fkey` FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_lecture_note_id_fkey` FOREIGN KEY (`lecture_note_id`) REFERENCES `lecture_notes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `quizzes` ADD CONSTRAINT `quizzes_course_id_fkey` FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `quiz_questions` ADD CONSTRAINT `quiz_questions_quiz_id_fkey` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `quiz_attempts` ADD CONSTRAINT `quiz_attempts_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `quiz_attempts` ADD CONSTRAINT `quiz_attempts_quiz_id_fkey` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_attempt_id_fkey` FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `attempt_answers` ADD CONSTRAINT `attempt_answers_question_id_fkey` FOREIGN KEY (`question_id`) REFERENCES `quiz_questions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `topic_scores` ADD CONSTRAINT `topic_scores_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `topic_scores` ADD CONSTRAINT `topic_scores_course_id_fkey` FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
