import type { Response } from 'express';
import { db } from '../config/db.ts';
import { type AuthenticatedRequest } from '../middleware/authMiddleware.ts';

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export async function getNotifications(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const all = await db.notifications.findAll();
    const mine = all
      .filter((n) => n.userId === req.user!._id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const unreadCount = mine.filter((n) => !n.isRead).length;
    res.json({ notifications: mine, unreadCount });
  } catch {
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
}

export async function markNotificationRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = asStr(req.params.id);
    const existing = await db.notifications.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (existing.userId !== req.user._id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const updated = await db.notifications.updateById(id, { isRead: true });
    res.json({ notification: updated });
  } catch {
    res.status(500).json({ error: 'Unable to update notification.' });
  }
}

export async function markAllNotificationsRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const updatedCount = await db.notifications.updateMany(
      (n) => n.userId === req.user!._id && !n.isRead,
      { isRead: true },
      { userId: req.user._id, isRead: false }
    );
    res.json({ updatedCount });
  } catch {
    res.status(500).json({ error: 'Unable to mark notifications as read.' });
  }
}
