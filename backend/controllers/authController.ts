import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { Request, Response } from 'express';
import { db } from '../config/db.ts';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.ts';
import { type IUser } from '../types.ts';

function sanitizeUser(user: IUser) {
  return {
    _id: user._id,
    fullName: user.fullName,
    studentId: user.studentId,
    email: user.email,
    department: user.department,
    yearOfStudy: user.yearOfStudy,
    phone: user.phone,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function asTrimmedString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function registerStudent(req: Request, res: Response): Promise<void> {
  try {
    const fullName = asTrimmedString(req.body?.fullName);
    const studentId = asTrimmedString(req.body?.studentId);
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const department = asTrimmedString(req.body?.department);
    const yearOfStudy = asTrimmedString(req.body?.yearOfStudy);
    const phone = asTrimmedString(req.body?.phone);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (
      !fullName ||
      !studentId ||
      !email ||
      !department ||
      !yearOfStudy ||
      !phone ||
      !password
    ) {
      res.status(400).json({ error: 'All registration fields are required.' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid college email address.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    if (confirmPassword && password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existingEmail = await db.users.findOne((u) => u.email === email, { email });
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this college email already exists.' });
      return;
    }

    const existingStudentId = await db.users.findOne(
      (u) => u.studentId.toLowerCase() === studentId.toLowerCase(),
      { studentId }
    );
    if (existingStudentId) {
      res.status(409).json({ error: 'This Student ID is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.users.create({
      fullName,
      studentId,
      email,
      department,
      yearOfStudy,
      phone,
      passwordHash,
      role: 'student',
      isActive: true,
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
}

export async function loginStudent(req: Request, res: Response): Promise<void> {
  try {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await db.users.findOne((u) => u.email === email, { email });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in.' });
  }
}

export async function demoStudentLogin(_req: Request, res: Response): Promise<void> {
  try {
    const user = await db.users.findOne(
      (u) => u.email === 'maya.lin@campus.edu' && u.role === 'student',
      { email: 'maya.lin@campus.edu', role: 'student' }
    );
    if (!user || !user.isActive) {
      res.status(404).json({ error: 'Demo student profile is unavailable. Please register a new student account.' });
      return;
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Demo student login error:', err);
    res.status(500).json({ error: 'Unable to open demo student workspace.' });
  }
}

export async function getAdminStatus(_req: Request, res: Response): Promise<void> {
  try {
    const allUsers = await db.users.findAll();
    const hasAdminClaimed = allUsers.some((u) => u.role === 'admin');
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({ hasAdminClaimed, envPasscodeConfigured });
  } catch {
    res.status(500).json({ error: 'Unable to verify admin portal status.' });
  }
}

export async function claimAdminAccount(req: Request, res: Response): Promise<void> {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Administrator passcode is configured via environment secrets. Please sign in directly.',
      });
      return;
    }

    const allUsers = await db.users.findAll();
    if (allUsers.some((u) => u.role === 'admin')) {
      res.status(409).json({
        error: 'An administrator account has already been claimed. Please sign in with your credentials.',
      });
      return;
    }

    const fullName = asTrimmedString(req.body?.fullName) || 'Campus Recovery Administrator';
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid administrator email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters long.' });
      return;
    }
    if (confirmPassword && password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existingEmail = await db.users.findOne((u) => u.email === email, { email });
    if (existingEmail) {
      res.status(409).json({ error: 'This email is already registered to another account.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const adminUser = await db.users.create({
      fullName,
      studentId: `ADM-${Date.now().toString().slice(-6)}`,
      email,
      department: 'Campus Safety & Administration',
      yearOfStudy: 'Staff',
      phone: '+1 (555) 100-0001',
      passwordHash,
      role: 'admin',
      isActive: true,
    });

    const token = signAuthToken(adminUser);
    setAuthCookie(res, token);
    res.status(201).json({
      token,
      user: sanitizeUser(adminUser),
    });
  } catch (err) {
    console.error('Admin claim error:', err);
    res.status(500).json({ error: 'Unable to claim administrator account.' });
  }
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  try {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Administrator email and password are required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let adminUser = await db.users.findOne(
      (u) => u.email === email && u.role === 'admin',
      { email, role: 'admin' }
    );

    if (envPasscode && password === envPasscode) {
      if (!adminUser) {
        const existingNonAdmin = await db.users.findOne((u) => u.email === email, { email });
        if (existingNonAdmin) {
          res.status(403).json({ error: 'Email belongs to a student account.' });
          return;
        }
        const passwordHash = await bcrypt.hash(envPasscode, 10);
        adminUser = await db.users.create({
          fullName: 'Campus Administrator',
          studentId: `ADM-${Date.now().toString().slice(-6)}`,
          email,
          department: 'Campus Safety & Administration',
          yearOfStudy: 'Staff',
          phone: '+1 (555) 100-0001',
          passwordHash,
          role: 'admin',
          isActive: true,
        });
      }
      const token = signAuthToken(adminUser);
      setAuthCookie(res, token);
      res.json({ token, user: sanitizeUser(adminUser) });
      return;
    }

    if (!adminUser) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const valid = await bcrypt.compare(password, adminUser.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signAuthToken(adminUser);
    setAuthCookie(res, token);
    res.json({
      token,
      user: sanitizeUser(adminUser),
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Unable to sign in as administrator.' });
  }
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  try {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = await db.users.findOne((u) => u.email === email, { email });
    if (!user) {
      res.json({
        message: 'If an account matches that email, a password reset code has been generated.',
      });
      return;
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await db.users.updateById(user._id, {
      resetTokenHash,
      resetTokenExpires,
    });

    res.json({
      message: 'Password reset token generated. Enter it on the Reset Password screen within 15 minutes.',
      previewResetToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    });
  } catch {
    res.status(500).json({ error: 'Unable to process password reset request.' });
  }
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  try {
    const token = asTrimmedString(req.body?.token);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!token || !newPassword) {
      res.status(400).json({ error: 'Reset token and new password are required.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await db.users.findOne(
      (u) => u.resetTokenHash === tokenHash,
      { resetTokenHash: tokenHash }
    );

    if (!user || !user.resetTokenExpires || Date.parse(user.resetTokenExpires) < Date.now()) {
      res.status(400).json({ error: 'Reset token is invalid or has expired.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.users.updateById(user._id, {
      passwordHash,
      resetTokenHash: '',
      resetTokenExpires: '',
    });

    res.json({ message: 'Your password has been updated. You may now sign in.' });
  } catch {
    res.status(500).json({ error: 'Unable to reset password.' });
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  res.json({ user: sanitizeUser(req.user) });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const fullName = asTrimmedString(req.body?.fullName) || req.user.fullName;
    const department = asTrimmedString(req.body?.department) || req.user.department;
    const yearOfStudy = asTrimmedString(req.body?.yearOfStudy) || req.user.yearOfStudy;
    const phone = asTrimmedString(req.body?.phone) || req.user.phone;

    const updated = await db.users.updateById(req.user._id, {
      fullName,
      department,
      yearOfStudy,
      phone,
    });
    if (!updated) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch {
    res.status(500).json({ error: 'Unable to update profile.' });
  }
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current password and new password are required.' });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters long.' });
      return;
    }
    if (confirmPassword && newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New passwords do not match.' });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.users.updateById(req.user._id, { passwordHash });
    res.json({ message: 'Password updated successfully.' });
  } catch {
    res.status(500).json({ error: 'Unable to update password.' });
  }
}
