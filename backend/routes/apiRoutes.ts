import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { ensureSupabaseActive, getSupabaseRuntimeStatus } from '../config/db.ts';
import { SUPABASE_PROJECT_ID } from '../config/supabase.ts';
import {
  getAdminAnalytics,
  getAdminDashboard,
  getAdminReports,
  getAdminUsers,
  getPublicOverview,
  moderateReport,
  toggleUserStatus,
} from '../controllers/adminController.ts';
import {
  changePassword,
  claimAdminAccount,
  demoStudentLogin,
  forgotPassword,
  getAdminStatus,
  getMe,
  loginAdmin,
  loginStudent,
  logout,
  registerStudent,
  resetPassword,
  updateProfile,
} from '../controllers/authController.ts';
import {
  createFoundItem,
  createLostItem,
  deleteFoundItem,
  deleteLostItem,
  getFoundItemById,
  getFoundItems,
  getLostItemById,
  getLostItems,
  getStudentDashboardSummary,
  updateFoundItem,
  updateLostItem,
} from '../controllers/itemController.ts';
import {
  getMatchesForItem,
  getMySmartMatches,
} from '../controllers/matchingController.ts';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.ts';
import {
  createRecoveryRequest,
  getAllRecoveryRequests,
  getMyRecoveryRequests,
  updateRecoveryStatus,
} from '../controllers/recoveryController.ts';
import { authenticate, requireRole } from '../middleware/authMiddleware.ts';

const uploadsDir = path.resolve(process.cwd(), 'backend', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME[file.mimetype] || '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images up to 5MB are allowed.'));
    }
  },
});

export function createApiRouter(): express.Router {
  const router = express.Router();

  // Promote automatically to Supabase if tables were created after server startup
  router.use(async (_req, _res, next) => {
    try {
      await ensureSupabaseActive();
    } catch {
      // Keep current storage mode if check fails
    }
    next();
  });

  // Public overview & Supabase connection status
  router.get('/public/overview', getPublicOverview);
  router.get('/public/supabase-status', async (_req, res) => {
    await ensureSupabaseActive(true);
    res.json({
      projectId: SUPABASE_PROJECT_ID,
      ...getSupabaseRuntimeStatus(),
    });
  });

  // Auth routes
  router.post('/auth/register', registerStudent);
  router.post('/auth/login', loginStudent);
  router.post('/auth/demo-student', demoStudentLogin);
  router.get('/auth/admin/status', getAdminStatus);
  router.post('/auth/admin/claim', claimAdminAccount);
  router.post('/auth/admin/login', loginAdmin);
  router.post('/auth/forgot-password', forgotPassword);
  router.post('/auth/reset-password', resetPassword);
  router.post('/auth/logout', logout);
  router.get('/auth/me', authenticate, getMe);
  router.put('/auth/profile', authenticate, updateProfile);
  router.put('/auth/change-password', authenticate, changePassword);

  // File upload route (authenticated)
  router.post('/upload', authenticate, (req, res) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Image upload failed.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
    });
  });

  // Student dashboard
  router.get('/dashboard/student', authenticate, getStudentDashboardSummary);

  // Lost Items
  router.get('/lost', getLostItems);
  router.get('/lost/:id', getLostItemById);
  router.post('/lost', authenticate, createLostItem);
  router.put('/lost/:id', authenticate, updateLostItem);
  router.delete('/lost/:id', authenticate, deleteLostItem);

  // Found Items
  router.get('/found', getFoundItems);
  router.get('/found/:id', getFoundItemById);
  router.post('/found', authenticate, createFoundItem);
  router.put('/found/:id', authenticate, updateFoundItem);
  router.delete('/found/:id', authenticate, deleteFoundItem);

  // Recovery Requests
  router.post('/recovery', authenticate, createRecoveryRequest);
  router.get('/recovery/my-requests', authenticate, getMyRecoveryRequests);
  router.get('/recovery', authenticate, requireRole('admin'), getAllRecoveryRequests);
  router.put('/recovery/:id/status', authenticate, requireRole('admin'), updateRecoveryStatus);

  // Smart Matching
  router.get('/matches/my-matches', authenticate, getMySmartMatches);
  router.get('/matches/:itemId', getMatchesForItem);

  // Notifications
  router.get('/notifications', authenticate, getNotifications);
  router.put('/notifications/read-all', authenticate, markAllNotificationsRead);
  router.put('/notifications/:id/read', authenticate, markNotificationRead);

  // Admin routes
  router.get('/admin/dashboard', authenticate, requireRole('admin'), getAdminDashboard);
  router.get('/admin/users', authenticate, requireRole('admin'), getAdminUsers);
  router.put('/admin/users/:id/status', authenticate, requireRole('admin'), toggleUserStatus);
  router.get('/admin/reports', authenticate, requireRole('admin'), getAdminReports);
  router.put('/admin/items/:type/:id/moderate', authenticate, requireRole('admin'), moderateReport);
  router.get('/admin/analytics', authenticate, requireRole('admin'), getAdminAnalytics);

  return router;
}
