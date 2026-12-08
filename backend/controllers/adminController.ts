import type { Request, Response } from 'express';
import { db } from '../config/db.ts';
import { type AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { ITEM_CATEGORIES, type ItemReportStatus } from '../types.ts';

function asStr(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export async function getPublicOverview(_req: Request, res: Response): Promise<void> {
  try {
    const [lostItems, foundItems, requests, users] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
      db.recoveryRequests.findAll(),
      db.users.findAll(),
    ]);

    const visibleLost = lostItems.filter((i) => i.status !== 'Rejected');
    const visibleFound = foundItems.filter((i) => i.status !== 'Rejected');
    const recoveredCount =
      visibleLost.filter((i) => i.status === 'Recovered').length +
      visibleFound.filter((i) => i.status === 'Recovered').length +
      requests.filter((r) => r.status === 'Recovered').length;

    const activeTotal = visibleLost.length + visibleFound.length;
    const recoveryRate =
      activeTotal > 0 ? Math.min(98, Math.round((recoveredCount / Math.max(1, visibleLost.length)) * 100)) : 0;

    res.json({
      stats: {
        totalLost: visibleLost.length,
        totalFound: visibleFound.length,
        recoveredCount,
        registeredStudents: users.filter((u) => u.role === 'student').length,
        recoveryRate,
      },
      recentFound: visibleFound
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 4),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load campus overview.' });
  }
}

export async function getAdminDashboard(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const [users, lostItems, foundItems, recoveryRequests] = await Promise.all([
      db.users.findAll(),
      db.lostItems.findAll(),
      db.foundItems.findAll(),
      db.recoveryRequests.findAll(),
    ]);

    const students = users.filter((u) => u.role === 'student');
    const recoveredItems =
      lostItems.filter((i) => i.status === 'Recovered').length +
      foundItems.filter((i) => i.status === 'Recovered').length;
    const pendingReports =
      lostItems.filter((i) => i.status === 'Pending Review').length +
      foundItems.filter((i) => i.status === 'Pending Review').length;
    const pendingRequests = recoveryRequests.filter(
      (r) => r.status === 'Pending' || r.status === 'Under Review'
    ).length;

    res.json({
      stats: {
        totalStudents: students.length,
        totalLostItems: lostItems.length,
        totalFoundItems: foundItems.length,
        totalRecoveryRequests: recoveryRequests.length,
        recoveredItems,
        pendingReports,
        pendingRequests,
      },
      recentRequests: recoveryRequests
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5)
        .map((r) => {
          const found = foundItems.find((f) => f._id === r.foundItemId);
          const claimant = users.find((u) => u._id === r.claimantId);
          return {
            _id: r._id,
            itemName: found?.itemName || 'Unknown Item',
            claimantName: claimant?.fullName || 'Student',
            status: r.status,
            createdAt: r.createdAt,
          };
        }),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load admin dashboard.' });
  }
}

export async function getAdminUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const search = asStr(req.query.search).toLowerCase();
    const users = await db.users.findAll();
    const [lostItems, foundItems, requests] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
      db.recoveryRequests.findAll(),
    ]);

    const students = users
      .filter((u) => u.role === 'student')
      .filter((u) => {
        if (!search) return true;
        return `${u.fullName} ${u.studentId} ${u.email} ${u.department}`
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map((u) => ({
        _id: u._id,
        fullName: u.fullName,
        studentId: u.studentId,
        email: u.email,
        department: u.department,
        yearOfStudy: u.yearOfStudy,
        phone: u.phone,
        isActive: u.isActive,
        createdAt: u.createdAt,
        reportsCount:
          lostItems.filter((l) => l.reportedBy === u._id).length +
          foundItems.filter((f) => f.reportedBy === u._id).length,
        requestsCount: requests.filter((r) => r.claimantId === u._id).length,
      }));

    res.json({ users: students });
  } catch {
    res.status(500).json({ error: 'Unable to load student directory.' });
  }
}

export async function toggleUserStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = asStr(req.params.id);
    const target = await db.users.findById(id);
    if (!target || target.role === 'admin') {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }
    const isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : !target.isActive;
    const updated = await db.users.updateById(id, { isActive });
    res.json({
      user: updated
        ? {
            _id: updated._id,
            fullName: updated.fullName,
            isActive: updated.isActive,
          }
        : null,
    });
  } catch {
    res.status(500).json({ error: 'Unable to update student account status.' });
  }
}

export async function getAdminReports(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const typeFilter = asStr(req.query.type);
    const statusFilter = asStr(req.query.status);
    const search = asStr(req.query.search).toLowerCase();

    const [lostItems, foundItems] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
    ]);

    const combined = [
      ...lostItems.map((l) => ({
        _id: l._id,
        reportType: 'lost' as const,
        itemName: l.itemName,
        category: l.category,
        location: l.lastSeenLocation,
        date: l.dateLost,
        status: l.status,
        reporterName: l.reporterName || 'Student',
        imageUrl: l.imageUrl,
        description: l.description,
        createdAt: l.createdAt,
      })),
      ...foundItems.map((f) => ({
        _id: f._id,
        reportType: 'found' as const,
        itemName: f.itemName,
        category: f.category,
        location: f.foundLocation,
        date: f.dateFound,
        status: f.status,
        reporterName: f.reporterName || 'Student',
        imageUrl: f.imageUrl,
        description: f.description,
        createdAt: f.createdAt,
      })),
    ]
      .filter((r) => !typeFilter || typeFilter === 'all' || r.reportType === typeFilter)
      .filter((r) => !statusFilter || statusFilter === 'All' || r.status === statusFilter)
      .filter((r) => {
        if (!search) return true;
        return `${r.itemName} ${r.category} ${r.location} ${r.reporterName}`
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    res.json({ reports: combined });
  } catch {
    res.status(500).json({ error: 'Unable to fetch reports.' });
  }
}

export async function moderateReport(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const reportType = asStr(req.params.type);
    const id = asStr(req.params.id);
    const status = asStr(req.body?.status) as ItemReportStatus;

    const allowed: ItemReportStatus[] = [
      'Pending Review',
      'Active',
      'Matched',
      'Recovered',
      'Rejected',
    ];
    if (!allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid moderation status.' });
      return;
    }

    if (reportType === 'lost') {
      const item = await db.lostItems.findById(id);
      if (!item) {
        res.status(404).json({ error: 'Lost report not found.' });
        return;
      }
      const updated = await db.lostItems.updateById(id, { status });
      await db.notifications.create({
        userId: item.reportedBy,
        type: 'item_status_changed',
        title: `Report "${item.itemName}" ${status}`,
        message: `Campus administration updated your lost report status to ${status}.`,
        relatedItemId: id,
        relatedItemType: 'lost',
        isRead: false,
      });
      res.json({ item: updated });
      return;
    }

    if (reportType === 'found') {
      const item = await db.foundItems.findById(id);
      if (!item) {
        res.status(404).json({ error: 'Found report not found.' });
        return;
      }
      const updated = await db.foundItems.updateById(id, { status });
      await db.notifications.create({
        userId: item.reportedBy,
        type: 'item_status_changed',
        title: `Found report "${item.itemName}" ${status}`,
        message: `Campus administration updated your found report status to ${status}.`,
        relatedItemId: id,
        relatedItemType: 'found',
        isRead: false,
      });
      res.json({ item: updated });
      return;
    }

    res.status(400).json({ error: 'Invalid report type.' });
  } catch {
    res.status(500).json({ error: 'Unable to moderate item report.' });
  }
}

export async function getAdminAnalytics(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const [lostItems, foundItems, requests] = await Promise.all([
      db.lostItems.findAll(),
      db.foundItems.findAll(),
      db.recoveryRequests.findAll(),
    ]);

    // 1. Category breakdown
    const categoryStats = ITEM_CATEGORIES.map((category) => ({
      category,
      lostCount: lostItems.filter((l) => l.category === category).length,
      foundCount: foundItems.filter((f) => f.category === category).length,
      recoveredCount:
        lostItems.filter((l) => l.category === category && l.status === 'Recovered').length +
        foundItems.filter((f) => f.category === category && f.status === 'Recovered').length,
    })).sort((a, b) => b.lostCount + b.foundCount - (a.lostCount + a.foundCount));

    // 2. Monthly trends (last 6 months dynamically anchored to current date)
    const now = new Date();
    const monthlySeries: {
      month: string;
      lost: number;
      found: number;
      recovered: number;
    }[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });

      const lostInMonth = lostItems.filter((l) => (l.dateLost || l.createdAt).startsWith(key)).length;
      const foundInMonth = foundItems.filter((f) => (f.dateFound || f.createdAt).startsWith(key)).length;
      const recoveredInMonth =
        requests.filter((r) => r.status === 'Recovered' && r.updatedAt.startsWith(key)).length +
        foundItems.filter((f) => f.status === 'Recovered' && (f.dateFound || f.createdAt).startsWith(key)).length;

      monthlySeries.push({
        month: label,
        lost: lostInMonth,
        found: foundInMonth,
        recovered: recoveredInMonth,
      });
    }

    // 3. Recovery rate & status distribution
    const totalLost = lostItems.length;
    const totalFound = foundItems.length;
    const totalRecovered =
      lostItems.filter((l) => l.status === 'Recovered').length +
      foundItems.filter((f) => f.status === 'Recovered').length;
    const totalMatches =
      lostItems.filter((l) => l.status === 'Matched').length +
      foundItems.filter((f) => f.status === 'Matched').length;

    const recoverySuccessRate =
      totalLost + totalFound > 0
        ? Math.round((totalRecovered / Math.max(1, totalLost + totalFound)) * 100)
        : 0;

    // 4. Location hotspots
    const locationMap = new Map<string, { location: string; lost: number; found: number }>();
    for (const l of lostItems) {
      const cur = locationMap.get(l.lastSeenLocation) || {
        location: l.lastSeenLocation,
        lost: 0,
        found: 0,
      };
      cur.lost += 1;
      locationMap.set(l.lastSeenLocation, cur);
    }
    for (const f of foundItems) {
      const cur = locationMap.get(f.foundLocation) || {
        location: f.foundLocation,
        lost: 0,
        found: 0,
      };
      cur.found += 1;
      locationMap.set(f.foundLocation, cur);
    }
    const locationHotspots = Array.from(locationMap.values())
      .sort((a, b) => b.lost + b.found - (a.lost + a.found))
      .slice(0, 6);

    res.json({
      summary: {
        totalLost,
        totalFound,
        totalRecovered,
        totalMatches,
        recoverySuccessRate,
        totalRequests: requests.length,
        approvedRequests: requests.filter((r) => r.status === 'Approved' || r.status === 'Recovered').length,
      },
      monthlySeries,
      categoryStats,
      locationHotspots,
    });
  } catch {
    res.status(500).json({ error: 'Unable to compute analytics.' });
  }
}
