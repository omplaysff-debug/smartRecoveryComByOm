import type { Response } from 'express';
import { db } from '../config/db.ts';
import { type AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { type RecoveryStatus } from '../types.ts';

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

const VALID_STATUSES: RecoveryStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Rejected',
  'Recovered',
];

export async function createRecoveryRequest(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const foundItemId = asStr(req.body?.foundItemId);
    const lostItemId = asStr(req.body?.lostItemId);
    const proofOfOwnership = asStr(req.body?.proofOfOwnership);
    const additionalDetails = asStr(req.body?.additionalDetails);

    if (!foundItemId || !proofOfOwnership) {
      res.status(400).json({
        error: 'Found item selection and proof of ownership are required.',
      });
      return;
    }

    const foundItem = await db.foundItems.findById(foundItemId);
    if (!foundItem) {
      res.status(404).json({ error: 'Found item not found.' });
      return;
    }

    if (foundItem.status === 'Recovered' || foundItem.status === 'Rejected') {
      res.status(400).json({ error: 'This found item is no longer open for recovery claims.' });
      return;
    }

    const allRequests = await db.recoveryRequests.findAll();
    const duplicate = allRequests.find(
      (r) =>
        r.foundItemId === foundItemId &&
        r.claimantId === req.user!._id &&
        r.status !== 'Rejected'
    );
    if (duplicate) {
      res.status(409).json({
        error: 'You already have an active recovery request for this item.',
      });
      return;
    }

    const created = await db.recoveryRequests.create({
      foundItemId,
      lostItemId: lostItemId || undefined,
      claimantId: req.user._id,
      proofOfOwnership,
      additionalDetails,
      status: 'Pending',
    });

    // Notify finder if different user
    if (foundItem.reportedBy && foundItem.reportedBy !== req.user._id) {
      await db.notifications.create({
        userId: foundItem.reportedBy,
        type: 'recovery_submitted',
        title: `New recovery claim on "${foundItem.itemName}"`,
        message: `${req.user.fullName} submitted an ownership claim for the item you reported at ${foundItem.foundLocation}.`,
        relatedItemId: foundItem._id,
        relatedItemType: 'found',
        isRead: false,
      });
    }

    // Notify admins
    const users = await db.users.findAll();
    for (const admin of users.filter((u) => u.role === 'admin')) {
      await db.notifications.create({
        userId: admin._id,
        type: 'recovery_submitted',
        title: `Recovery verification needed: "${foundItem.itemName}"`,
        message: `${req.user.fullName} (${req.user.studentId}) submitted a claim awaiting staff review.`,
        relatedItemId: created._id,
        relatedItemType: 'recovery',
        isRead: false,
      });
    }

    res.status(201).json({ request: created });
  } catch (err) {
    console.error('Create recovery error:', err);
    res.status(500).json({ error: 'Unable to submit recovery request.' });
  }
}

export async function getMyRecoveryRequests(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const [requests, foundItems, lostItems] = await Promise.all([
      db.recoveryRequests.findAll(),
      db.foundItems.findAll(),
      db.lostItems.findAll(),
    ]);

    const mine = requests
      .filter((r) => r.claimantId === req.user!._id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((r) => ({
        ...r,
        foundItem: foundItems.find((f) => f._id === r.foundItemId) || null,
        lostItem: r.lostItemId ? lostItems.find((l) => l._id === r.lostItemId) || null : null,
      }));

    res.json({ requests: mine });
  } catch {
    res.status(500).json({ error: 'Unable to fetch your recovery requests.' });
  }
}

export async function getAllRecoveryRequests(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const statusFilter = asStr(req.query.status);
    const [requests, foundItems, lostItems, users] = await Promise.all([
      db.recoveryRequests.findAll(),
      db.foundItems.findAll(),
      db.lostItems.findAll(),
      db.users.findAll(),
    ]);

    const enriched = requests
      .filter((r) => !statusFilter || statusFilter === 'All' || r.status === statusFilter)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((r) => {
        const claimant = users.find((u) => u._id === r.claimantId);
        return {
          ...r,
          foundItem: foundItems.find((f) => f._id === r.foundItemId) || null,
          lostItem: r.lostItemId ? lostItems.find((l) => l._id === r.lostItemId) || null : null,
          claimant: claimant
            ? {
                _id: claimant._id,
                fullName: claimant.fullName,
                studentId: claimant.studentId,
                email: claimant.email,
                department: claimant.department,
                phone: claimant.phone,
              }
            : null,
        };
      });

    res.json({ requests: enriched });
  } catch {
    res.status(500).json({ error: 'Unable to fetch recovery requests.' });
  }
}

export async function updateRecoveryStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const id = asStr(req.params.id);
    const status = asStr(req.body?.status) as RecoveryStatus;
    const adminNotes = asStr(req.body?.adminNotes);

    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid recovery status value.' });
      return;
    }

    const existing = await db.recoveryRequests.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Recovery request not found.' });
      return;
    }

    const updated = await db.recoveryRequests.updateById(id, {
      status,
      adminNotes: adminNotes || existing.adminNotes || '',
      reviewedBy: req.user._id,
    });

    const foundItem = await db.foundItems.findById(existing.foundItemId);
    if (foundItem) {
      if (status === 'Recovered') {
        await db.foundItems.updateById(foundItem._id, { status: 'Recovered' });
        if (existing.lostItemId) {
          await db.lostItems.updateById(existing.lostItemId, { status: 'Recovered' });
        }
      } else if (status === 'Approved') {
        await db.foundItems.updateById(foundItem._id, { status: 'Matched' });
      }
    }

    await db.notifications.create({
      userId: existing.claimantId,
      type: 'recovery_updated',
      title: `Recovery request ${status}`,
      message: foundItem
        ? `Your claim for "${foundItem.itemName}" is now ${status}.${adminNotes ? ` Note: ${adminNotes}` : ''}`
        : `Your recovery request status was updated to ${status}.`,
      relatedItemId: existing.foundItemId,
      relatedItemType: 'found',
      isRead: false,
    });

    res.json({ request: updated });
  } catch {
    res.status(500).json({ error: 'Unable to update recovery status.' });
  }
}
