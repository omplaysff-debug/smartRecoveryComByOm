import type { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { type AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  findMatchesForFoundItem,
  findMatchesForLostItem,
} from '../services/matchingService.ts';

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export async function getMatchesForItem(req: Request, res: Response): Promise<void> {
  try {
    const itemId = asStr(req.params.itemId);
    const typeHint = asStr(req.query.type);

    const [lostItems, foundItems] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
    ]);

    if (typeHint !== 'found') {
      const lost = lostItems.find((i) => i._id === itemId);
      if (lost) {
        const matches = findMatchesForLostItem(lost, foundItems, 25);
        res.json({ sourceType: 'lost', sourceItem: lost, matches });
        return;
      }
    }

    if (typeHint !== 'lost') {
      const found = foundItems.find((i) => i._id === itemId);
      if (found) {
        const matches = findMatchesForFoundItem(found, lostItems, 25);
        res.json({ sourceType: 'found', sourceItem: found, matches });
        return;
      }
    }

    res.status(404).json({ error: 'Source item not found for matching.' });
  } catch {
    res.status(500).json({ error: 'Unable to compute smart matches.' });
  }
}

export async function getMySmartMatches(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const [lostItems, foundItems] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
    ]);

    const myLost = lostItems.filter(
      (i) => i.reportedBy === req.user!._id && i.status !== 'Recovered' && i.status !== 'Rejected'
    );

    const grouped = myLost.map((lostItem) => ({
      lostItem,
      matches: findMatchesForLostItem(lostItem, foundItems, 30).slice(0, 5),
    }));

    // Also include top campus-wide pairs when user has no personal lost reports yet
    const campusSuggestedPairs = lostItems
      .filter((i) => i.status !== 'Recovered' && i.status !== 'Rejected')
      .slice(0, 5)
      .map((lostItem) => ({
        lostItem,
        matches: findMatchesForLostItem(lostItem, foundItems, 45).slice(0, 3),
      }))
      .filter((entry) => entry.matches.length > 0);

    res.json({
      myMatches: grouped,
      campusSuggestedPairs,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load smart matching suggestions.' });
  }
}
