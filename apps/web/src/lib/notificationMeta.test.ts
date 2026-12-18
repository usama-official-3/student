import { describe, expect, it } from 'vitest';
import {
  formatNotificationTime,
  notificationCategoryLabel,
  streamStatusLabel,
} from './notificationMeta';

describe('notificationMeta', () => {
  it('labels only existing notification types', () => {
    expect(notificationCategoryLabel('welcome')).toBe('Welcome');
    expect(notificationCategoryLabel('assignment_due')).toBe('Assignment reminder');
    expect(notificationCategoryLabel('assignment_created')).toBe('Assignment');
    expect(notificationCategoryLabel('semester_created')).toBe('Semester');
    expect(notificationCategoryLabel('course_created')).toBe('Course');
    expect(notificationCategoryLabel('grade_posted')).toBe('Notification');
  });

  it('describes stream status without claiming push', () => {
    expect(streamStatusLabel('connecting')).toBe('Connecting…');
    expect(streamStatusLabel('live')).toBe('Live');
    expect(streamStatusLabel('reconnecting')).toBe('Reconnecting…');
  });

  it('formats relative timestamps', () => {
    const now = Date.parse('2026-12-07T08:00:00.000Z');
    expect(formatNotificationTime('2026-12-07T07:58:00.000Z', now).relative).toBe('2m ago');
    expect(formatNotificationTime('not-a-date', now).relative).toBe('Just now');
  });
});
