export const ITEM_CATEGORIES = [
  'Electronics',
  'Books and Notes',
  'ID Cards',
  'Wallets',
  'Keys',
  'Bags',
  'Accessories',
  'Clothing',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CAMPUS_LOCATIONS = [
  'Main Library',
  'Science & Engineering Hall',
  'Student Union Commons',
  'North Dining Hall',
  'Recreation Center',
  'Humanities Quad',
  'Innovation Lab',
  'Campus Shuttle Stop',
  'West Residence Hall',
] as const;

export type CampusLocation = (typeof CAMPUS_LOCATIONS)[number];

export type UserRole = 'student' | 'admin';

export type ItemReportStatus =
  | 'Pending Review'
  | 'Active'
  | 'Matched'
  | 'Recovered'
  | 'Rejected';

export type RecoveryStatus =
  | 'Pending'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Recovered';

export type NotificationType =
  | 'match_found'
  | 'recovery_submitted'
  | 'recovery_updated'
  | 'item_status_changed';

export interface IUser {
  _id: string;
  fullName: string;
  studentId: string;
  email: string;
  department: string;
  yearOfStudy: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  resetTokenHash?: string;
  resetTokenExpires?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ILostItem {
  _id: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  lastSeenLocation: string;
  dateLost: string;
  approximateTime: string;
  imageUrl: string;
  contactInfo: string;
  status: ItemReportStatus;
  reportedBy: string;
  reporterName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IFoundItem {
  _id: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  foundLocation: string;
  dateFound: string;
  foundTime: string;
  imageUrl: string;
  additionalInfo: string;
  status: ItemReportStatus;
  reportedBy: string;
  reporterName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IRecoveryRequest {
  _id: string;
  foundItemId: string;
  lostItemId?: string;
  claimantId: string;
  proofOfOwnership: string;
  additionalDetails: string;
  status: RecoveryStatus;
  adminNotes?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface INotification {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedItemId?: string;
  relatedItemType?: 'lost' | 'found' | 'recovery';
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MatchScoreBreakdown {
  nameScore: number;
  categoryScore: number;
  keywordScore: number;
  locationScore: number;
  dateScore: number;
}

export interface SmartMatchResult {
  candidateItem: IFoundItem | ILostItem;
  candidateType: 'found' | 'lost';
  confidenceScore: number;
  confidenceLabel: 'High Similarity' | 'Moderate Similarity' | 'Low Similarity';
  breakdown: MatchScoreBreakdown;
  matchedKeywords: string[];
  disclaimer: string;
}
