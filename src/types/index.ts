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

export const DEPARTMENTS = [
  'Computer Science',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Applied Physics',
  'Business & Economics',
  'Architecture & Design',
  'Life Sciences',
  'Humanities & Arts',
] as const;

export const STUDY_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Graduate',
] as const;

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

export interface User {
  _id: string;
  fullName: string;
  studentId: string;
  email: string;
  department: string;
  yearOfStudy: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface LostItem {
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

export interface FoundItem {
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

export interface RecoveryRequest {
  _id: string;
  foundItemId: string;
  lostItemId?: string;
  claimantId: string;
  proofOfOwnership: string;
  additionalDetails: string;
  status: RecoveryStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
  foundItem?: FoundItem | null;
  lostItem?: LostItem | null;
  claimant?: {
    _id: string;
    fullName: string;
    studentId: string;
    email: string;
    department: string;
    phone: string;
  } | null;
}

export interface AppNotification {
  _id: string;
  userId: string;
  type: 'match_found' | 'recovery_submitted' | 'recovery_updated' | 'item_status_changed';
  title: string;
  message: string;
  relatedItemId?: string;
  relatedItemType?: 'lost' | 'found' | 'recovery';
  isRead: boolean;
  createdAt: string;
}

export interface SmartMatchResult {
  candidateItem: FoundItem | LostItem;
  candidateType: 'found' | 'lost';
  confidenceScore: number;
  confidenceLabel: 'High Similarity' | 'Moderate Similarity' | 'Low Similarity';
  breakdown: {
    nameScore: number;
    categoryScore: number;
    keywordScore: number;
    locationScore: number;
    dateScore: number;
  };
  matchedKeywords: string[];
  disclaimer: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminAnalyticsData {
  summary: {
    totalLost: number;
    totalFound: number;
    totalRecovered: number;
    totalMatches: number;
    recoverySuccessRate: number;
    totalRequests: number;
    approvedRequests: number;
  };
  monthlySeries: {
    month: string;
    lost: number;
    found: number;
    recovered: number;
  }[];
  categoryStats: {
    category: string;
    lostCount: number;
    foundCount: number;
    recoveredCount: number;
  }[];
  locationHotspots: {
    location: string;
    lost: number;
    found: number;
  }[];
}
