import mongoose, { Schema, type Model } from 'mongoose';
import {
  ITEM_CATEGORIES,
  type IFoundItem,
  type ILostItem,
  type INotification,
  type IRecoveryRequest,
  type IUser,
} from '../types.ts';

const UserSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    department: { type: String, required: true, trim: true },
    yearOfStudy: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    isActive: { type: Boolean, default: true },
    resetTokenHash: { type: String },
    resetTokenExpires: { type: String },
  },
  { timestamps: true }
);

const LostItemSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true },
    lastSeenLocation: { type: String, required: true, trim: true },
    dateLost: { type: String, required: true },
    approximateTime: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    contactInfo: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Pending Review', 'Active', 'Matched', 'Recovered', 'Rejected'],
      default: 'Active',
    },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reporterName: { type: String },
  },
  { timestamps: true }
);

const FoundItemSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true },
    foundLocation: { type: String, required: true, trim: true },
    dateFound: { type: String, required: true },
    foundTime: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    additionalInfo: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Pending Review', 'Active', 'Matched', 'Recovered', 'Rejected'],
      default: 'Active',
    },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reporterName: { type: String },
  },
  { timestamps: true }
);

const RecoveryRequestSchema = new Schema(
  {
    foundItemId: { type: Schema.Types.ObjectId, ref: 'FoundItem', required: true },
    lostItemId: { type: Schema.Types.ObjectId, ref: 'LostItem' },
    claimantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    proofOfOwnership: { type: String, required: true, trim: true },
    additionalDetails: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Under Review', 'Approved', 'Rejected', 'Recovered'],
      default: 'Pending',
    },
    adminNotes: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['match_found', 'recovery_submitted', 'recovery_updated', 'item_status_changed'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedItemId: { type: String },
    relatedItemType: { type: String, enum: ['lost', 'found', 'recovery'] },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', UserSchema);

export const LostItemModel: Model<ILostItem> =
  (mongoose.models.LostItem as Model<ILostItem>) ||
  mongoose.model<ILostItem>('LostItem', LostItemSchema);

export const FoundItemModel: Model<IFoundItem> =
  (mongoose.models.FoundItem as Model<IFoundItem>) ||
  mongoose.model<IFoundItem>('FoundItem', FoundItemSchema);

export const RecoveryRequestModel: Model<IRecoveryRequest> =
  (mongoose.models.RecoveryRequest as Model<IRecoveryRequest>) ||
  mongoose.model<IRecoveryRequest>('RecoveryRequest', RecoveryRequestSchema);

export const NotificationModel: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  mongoose.model<INotification>('Notification', NotificationSchema);
