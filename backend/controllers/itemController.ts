import type { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { type AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  findMatchesForFoundItem,
  findMatchesForLostItem,
} from '../services/matchingService.ts';
import {
  ITEM_CATEGORIES,
  type IFoundItem,
  type ILostItem,
  type ItemCategory,
} from '../types.ts';

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateCategory(cat: string): ItemCategory {
  if ((ITEM_CATEGORIES as readonly string[]).includes(cat)) {
    return cat as ItemCategory;
  }
  return 'Other';
}

function filterAndPaginate<T extends { createdAt: string; category: string; status: string; itemName: string; description: string }>(
  items: T[],
  req: Request,
  getLocation: (item: T) => string,
  getDate: (item: T) => string
) {
  const search = asStr(req.query.search).toLowerCase();
  const category = asStr(req.query.category);
  const location = asStr(req.query.location);
  const status = asStr(req.query.status);
  const dateFrom = asStr(req.query.dateFrom);
  const dateTo = asStr(req.query.dateTo);
  const mine = asStr(req.query.mine) === 'true';
  const sort = asStr(req.query.sort) === 'oldest' ? 'oldest' : 'newest';
  const page = Math.max(1, parseInt(asStr(req.query.page) || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(asStr(req.query.limit) || '9', 10) || 9));
  const authReq = req as AuthenticatedRequest;

  const filtered = items.filter((item) => {
    if (item.status === 'Rejected' && authReq.user?.role !== 'admin') {
      const reporter = (item as unknown as { reportedBy?: string }).reportedBy;
      if (!authReq.user || reporter !== authReq.user._id) return false;
    }
    if (mine && authReq.user) {
      const reporter = (item as unknown as { reportedBy?: string }).reportedBy;
      if (reporter !== authReq.user._id) return false;
    }
    if (search) {
      const haystack = `${item.itemName} ${item.description} ${getLocation(item)} ${item.category}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    if (category && category !== 'All' && item.category !== category) return false;
    if (location && location !== 'All' && getLocation(item) !== location) return false;
    if (status && status !== 'All' && item.status !== status) return false;
    const itemDate = getDate(item);
    if (dateFrom && itemDate < dateFrom) return false;
    if (dateTo && itemDate > dateTo) return false;
    return true;
  });

  filtered.sort((a, b) => {
    const tA = Date.parse(getDate(a)) || Date.parse(a.createdAt);
    const tB = Date.parse(getDate(b)) || Date.parse(b.createdAt);
    return sort === 'oldest' ? tA - tB : tB - tA;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    items: data,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
    },
  };
}

export async function createLostItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const itemName = asStr(req.body?.itemName);
    const category = validateCategory(asStr(req.body?.category));
    const description = asStr(req.body?.description);
    const lastSeenLocation = asStr(req.body?.lastSeenLocation);
    const dateLost = asStr(req.body?.dateLost);
    const approximateTime = asStr(req.body?.approximateTime) || '12:00';
    const imageUrl = asStr(req.body?.imageUrl);
    const contactInfo = asStr(req.body?.contactInfo) || req.user.email;

    if (!itemName || !description || !lastSeenLocation || !dateLost) {
      res.status(400).json({ error: 'Please complete all required item fields.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL format.' });
      return;
    }

    const created = await db.lostItems.create({
      itemName,
      category,
      description,
      lastSeenLocation,
      dateLost,
      approximateTime,
      imageUrl,
      contactInfo,
      status: 'Active',
      reportedBy: req.user._id,
      reporterName: req.user.fullName,
    });

    // Run smart matching automatically and notify reporter if strong leads exist
    const foundItems = await db.foundItems.findAll();
    const matches = findMatchesForLostItem(created, foundItems, 55);
    if (matches.length > 0) {
      const top = matches[0];
      const topFound = top.candidateItem as IFoundItem;
      await db.lostItems.updateById(created._id, { status: 'Matched' });
      await db.notifications.create({
        userId: req.user._id,
        type: 'match_found',
        title: `Potential match found (${top.confidenceScore}% similarity)`,
        message: `Found report "${topFound.itemName}" at ${topFound.foundLocation} shares ${top.confidenceScore}% similarity with your lost "${created.itemName}".`,
        relatedItemId: created._id,
        relatedItemType: 'lost',
        isRead: false,
      });
      created.status = 'Matched';
    }

    res.status(201).json({ item: created, matchesCount: matches.length });
  } catch (err) {
    console.error('Create lost item error:', err);
    res.status(500).json({ error: 'Unable to submit lost item report.' });
  }
}

export async function getLostItems(req: Request, res: Response): Promise<void> {
  try {
    const all = await db.lostItems.findAll();
    const result = filterAndPaginate(
      all,
      req,
      (item) => item.lastSeenLocation,
      (item) => item.dateLost
    );
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Unable to fetch lost items.' });
  }
}

export async function getLostItemById(req: Request, res: Response): Promise<void> {
  try {
    const id = asStr(req.params.id);
    const item = await db.lostItems.findById(id);
    if (!item) {
      res.status(404).json({ error: 'Lost item report not found.' });
      return;
    }
    res.json({ item });
  } catch {
    res.status(500).json({ error: 'Unable to load lost item.' });
  }
}

export async function updateLostItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = asStr(req.params.id);
    const existing = await db.lostItems.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Lost item not found.' });
      return;
    }
    if (existing.reportedBy !== req.user._id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to edit this report.' });
      return;
    }

    const patch: Partial<ILostItem> = {};
    if (req.body?.itemName !== undefined) patch.itemName = asStr(req.body.itemName);
    if (req.body?.category !== undefined) patch.category = validateCategory(asStr(req.body.category));
    if (req.body?.description !== undefined) patch.description = asStr(req.body.description);
    if (req.body?.lastSeenLocation !== undefined) patch.lastSeenLocation = asStr(req.body.lastSeenLocation);
    if (req.body?.dateLost !== undefined) patch.dateLost = asStr(req.body.dateLost);
    if (req.body?.approximateTime !== undefined) patch.approximateTime = asStr(req.body.approximateTime);
    if (req.body?.contactInfo !== undefined) patch.contactInfo = asStr(req.body.contactInfo);
    if (req.body?.imageUrl !== undefined) {
      const url = asStr(req.body.imageUrl);
      if (!isSafeImageUrl(url)) {
        res.status(400).json({ error: 'Invalid image URL.' });
        return;
      }
      patch.imageUrl = url;
    }
    if (req.body?.status !== undefined && req.user.role === 'admin') {
      patch.status = asStr(req.body.status) as ILostItem['status'];
    }

    const updated = await db.lostItems.updateById(id, patch);
    if (updated && patch.status && patch.status !== existing.status) {
      await db.notifications.create({
        userId: existing.reportedBy,
        type: 'item_status_changed',
        title: `Lost report status changed to ${patch.status}`,
        message: `Your report for "${existing.itemName}" is now marked as ${patch.status}.`,
        relatedItemId: existing._id,
        relatedItemType: 'lost',
        isRead: false,
      });
    }
    res.json({ item: updated });
  } catch {
    res.status(500).json({ error: 'Unable to update lost item.' });
  }
}

export async function deleteLostItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = asStr(req.params.id);
    const existing = await db.lostItems.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Lost item not found.' });
      return;
    }
    if (existing.reportedBy !== req.user._id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to delete this report.' });
      return;
    }
    await db.lostItems.deleteById(id);
    res.json({ message: 'Lost item report deleted.' });
  } catch {
    res.status(500).json({ error: 'Unable to delete lost item.' });
  }
}

export async function createFoundItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const itemName = asStr(req.body?.itemName);
    const category = validateCategory(asStr(req.body?.category));
    const description = asStr(req.body?.description);
    const foundLocation = asStr(req.body?.foundLocation);
    const dateFound = asStr(req.body?.dateFound);
    const foundTime = asStr(req.body?.foundTime) || '12:00';
    const imageUrl = asStr(req.body?.imageUrl);
    const additionalInfo = asStr(req.body?.additionalInfo);

    if (!itemName || !description || !foundLocation || !dateFound) {
      res.status(400).json({ error: 'Please complete all required found item fields.' });
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Invalid image URL format.' });
      return;
    }

    const created = await db.foundItems.create({
      itemName,
      category,
      description,
      foundLocation,
      dateFound,
      foundTime,
      imageUrl,
      additionalInfo,
      status: 'Active',
      reportedBy: req.user._id,
      reporterName: req.user.fullName,
    });

    // Notify owners of matching lost items
    const lostItems = await db.lostItems.findAll();
    const matches = findMatchesForFoundItem(created, lostItems, 55);
    for (const match of matches.slice(0, 3)) {
      const lost = match.candidateItem as ILostItem;
      if (lost.reportedBy !== req.user._id) {
        await db.notifications.create({
          userId: lost.reportedBy,
          type: 'match_found',
          title: `Potential match found for "${lost.itemName}"`,
          message: `A newly reported found item "${created.itemName}" at ${created.foundLocation} scored ${match.confidenceScore}% similarity.`,
          relatedItemId: lost._id,
          relatedItemType: 'lost',
          isRead: false,
        });
      }
    }

    res.status(201).json({ item: created, potentialMatchesNotified: matches.length });
  } catch (err) {
    console.error('Create found item error:', err);
    res.status(500).json({ error: 'Unable to submit found item report.' });
  }
}

export async function getFoundItems(req: Request, res: Response): Promise<void> {
  try {
    const all = await db.foundItems.findAll();
    const result = filterAndPaginate(
      all,
      req,
      (item) => item.foundLocation,
      (item) => item.dateFound
    );
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Unable to fetch found items.' });
  }
}

export async function getFoundItemById(req: Request, res: Response): Promise<void> {
  try {
    const id = asStr(req.params.id);
    const item = await db.foundItems.findById(id);
    if (!item) {
      res.status(404).json({ error: 'Found item report not found.' });
      return;
    }
    res.json({ item });
  } catch {
    res.status(500).json({ error: 'Unable to load found item.' });
  }
}

export async function updateFoundItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = asStr(req.params.id);
    const existing = await db.foundItems.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Found item not found.' });
      return;
    }
    if (existing.reportedBy !== req.user._id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to edit this report.' });
      return;
    }

    const patch: Partial<IFoundItem> = {};
    if (req.body?.itemName !== undefined) patch.itemName = asStr(req.body.itemName);
    if (req.body?.category !== undefined) patch.category = validateCategory(asStr(req.body.category));
    if (req.body?.description !== undefined) patch.description = asStr(req.body.description);
    if (req.body?.foundLocation !== undefined) patch.foundLocation = asStr(req.body.foundLocation);
    if (req.body?.dateFound !== undefined) patch.dateFound = asStr(req.body.dateFound);
    if (req.body?.foundTime !== undefined) patch.foundTime = asStr(req.body.foundTime);
    if (req.body?.additionalInfo !== undefined) patch.additionalInfo = asStr(req.body.additionalInfo);
    if (req.body?.imageUrl !== undefined) {
      const url = asStr(req.body.imageUrl);
      if (!isSafeImageUrl(url)) {
        res.status(400).json({ error: 'Invalid image URL.' });
        return;
      }
      patch.imageUrl = url;
    }
    if (req.body?.status !== undefined && req.user.role === 'admin') {
      patch.status = asStr(req.body.status) as IFoundItem['status'];
    }

    const updated = await db.foundItems.updateById(id, patch);
    if (updated && patch.status && patch.status !== existing.status) {
      await db.notifications.create({
        userId: existing.reportedBy,
        type: 'item_status_changed',
        title: `Found report status changed to ${patch.status}`,
        message: `Your found report "${existing.itemName}" is now marked as ${patch.status}.`,
        relatedItemId: existing._id,
        relatedItemType: 'found',
        isRead: false,
      });
    }
    res.json({ item: updated });
  } catch {
    res.status(500).json({ error: 'Unable to update found item.' });
  }
}

export async function deleteFoundItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const id = asStr(req.params.id);
    const existing = await db.foundItems.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Found item not found.' });
      return;
    }
    if (existing.reportedBy !== req.user._id && req.user.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to delete this report.' });
      return;
    }
    await db.foundItems.deleteById(id);
    res.json({ message: 'Found item report deleted.' });
  } catch {
    res.status(500).json({ error: 'Unable to delete found item.' });
  }
}

export async function getStudentDashboardSummary(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const [lostItems, foundItems, recoveryRequests, notifications] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
      db.recoveryRequests.findAll(),
      db.notifications.findAll(),
    ]);

    const visibleLost = lostItems.filter((i) => i.status !== 'Rejected');
    const visibleFound = foundItems.filter((i) => i.status !== 'Rejected');
    const myLost = lostItems.filter((i) => i.reportedBy === req.user!._id);
    const myFound = foundItems.filter((i) => i.reportedBy === req.user!._id);
    const myRequests = recoveryRequests.filter((r) => r.claimantId === req.user!._id);
    const myUnreadNotifications = notifications.filter(
      (n) => n.userId === req.user!._id && !n.isRead
    ).length;

    const recoveredItems =
      visibleLost.filter((i) => i.status === 'Recovered').length +
      visibleFound.filter((i) => i.status === 'Recovered').length;

    const pendingRequests = myRequests.filter(
      (r) => r.status === 'Pending' || r.status === 'Under Review'
    ).length;

    const recentActivity = [
      ...myLost.map((i) => ({
        id: i._id,
        type: 'lost' as const,
        title: i.itemName,
        location: i.lastSeenLocation,
        status: i.status,
        date: i.createdAt,
      })),
      ...myFound.map((i) => ({
        id: i._id,
        type: 'found' as const,
        title: i.itemName,
        location: i.foundLocation,
        status: i.status,
        date: i.createdAt,
      })),
      ...myRequests.map((r) => {
        const found = foundItems.find((f) => f._id === r.foundItemId);
        return {
          id: r._id,
          type: 'recovery' as const,
          title: found ? `Claim: ${found.itemName}` : 'Recovery Request',
          location: found?.foundLocation || 'Campus Desk',
          status: r.status,
          date: r.createdAt,
        };
      }),
    ]
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 6);

    res.json({
      stats: {
        totalLostItems: visibleLost.length,
        totalFoundItems: visibleFound.length,
        myReports: myLost.length + myFound.length,
        recoveredItems,
        pendingRequests,
        unreadNotifications: myUnreadNotifications,
      },
      recentActivity,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load dashboard summary.' });
  }
}
