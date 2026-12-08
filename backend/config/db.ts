import crypto from 'crypto';
import fs from 'fs';
import mongoose, { type Model } from 'mongoose';
import path from 'path';
import {
  FoundItemModel,
  LostItemModel,
  NotificationModel,
  RecoveryRequestModel,
  UserModel,
} from '../models/mongooseModels.ts';
import {
  type IFoundItem,
  type ILostItem,
  type INotification,
  type IRecoveryRequest,
  type IUser,
} from '../types.ts';
import { checkSupabaseTablesReady, getSupabaseClient } from './supabase.ts';

interface LocalDatabaseState {
  users: IUser[];
  lostItems: ILostItem[];
  foundItems: IFoundItem[];
  recoveryRequests: IRecoveryRequest[];
  notifications: INotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'campus-recovery.json');

export type DbMode = 'supabase' | 'mongodb' | 'local';

let dbMode: DbMode = 'local';
let lastSupabaseCheckMs = 0;
let supabaseLastError = '';
let promotingPromise: Promise<boolean> | null = null;

let localState: LocalDatabaseState = {
  users: [],
  lostItems: [],
  foundItems: [],
  recoveryRequests: [],
  notifications: [],
};

function generateObjectId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function loadLocalFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(LOCAL_DB_PATH)) {
    try {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      localState = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        lostItems: Array.isArray(parsed.lostItems) ? parsed.lostItems : [],
        foundItems: Array.isArray(parsed.foundItems) ? parsed.foundItems : [],
        recoveryRequests: Array.isArray(parsed.recoveryRequests) ? parsed.recoveryRequests : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
    } catch {
      localState = {
        users: [],
        lostItems: [],
        foundItems: [],
        recoveryRequests: [],
        notifications: [],
      };
    }
  }
}

function persistLocalFile(): void {
  if (dbMode !== 'local') return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(localState, null, 2), 'utf-8');
  fs.renameSync(tmpPath, LOCAL_DB_PATH);
}

function serializeDoc<T>(doc: unknown): T {
  const plain =
    doc && typeof (doc as { toObject?: () => unknown }).toObject === 'function'
      ? (doc as { toObject: () => Record<string, unknown> }).toObject()
      : (doc as Record<string, unknown>);
  return JSON.parse(
    JSON.stringify(plain, (_key, value) => {
      if (value && typeof value === 'object' && value.constructor?.name === 'ObjectId') {
        return String(value);
      }
      return value;
    })
  ) as T;
}

const FIELD_TO_SNAKE: Record<string, string> = {
  _id: 'id',
  fullName: 'full_name',
  studentId: 'student_id',
  email: 'email',
  department: 'department',
  yearOfStudy: 'year_of_study',
  phone: 'phone',
  passwordHash: 'password_hash',
  role: 'role',
  isActive: 'is_active',
  resetTokenHash: 'reset_token_hash',
  resetTokenExpires: 'reset_token_expires',
  itemName: 'item_name',
  category: 'category',
  description: 'description',
  lastSeenLocation: 'last_seen_location',
  dateLost: 'date_lost',
  approximateTime: 'approximate_time',
  imageUrl: 'image_url',
  contactInfo: 'contact_info',
  status: 'status',
  reportedBy: 'reported_by',
  reporterName: 'reporter_name',
  foundLocation: 'found_location',
  dateFound: 'date_found',
  foundTime: 'found_time',
  additionalInfo: 'additional_info',
  foundItemId: 'found_item_id',
  lostItemId: 'lost_item_id',
  claimantId: 'claimant_id',
  proofOfOwnership: 'proof_of_ownership',
  additionalDetails: 'additional_details',
  adminNotes: 'admin_notes',
  reviewedBy: 'reviewed_by',
  userId: 'user_id',
  type: 'type',
  title: 'title',
  message: 'message',
  relatedItemId: 'related_item_id',
  relatedItemType: 'related_item_type',
  isRead: 'is_read',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

const SNAKE_TO_CAMEL: Record<string, string> = Object.fromEntries(
  Object.entries(FIELD_TO_SNAKE).map(([camel, snake]) => [snake, camel])
);

function toSupabaseRow(obj: Record<string, unknown>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    const snakeKey = FIELD_TO_SNAKE[key] || key;
    row[snakeKey] = value;
  }
  return row;
}

function fromSupabaseRow<T>(row: Record<string, unknown>): T {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = SNAKE_TO_CAMEL[key] || key;
    obj[camelKey] = value === null ? undefined : value;
  }
  return obj as T;
}

class Repository<T extends { _id: string; createdAt: string; updatedAt: string }> {
  private readonly key: keyof LocalDatabaseState;
  private readonly tableName: string;
  private readonly model: Model<T>;

  constructor(key: keyof LocalDatabaseState, tableName: string, model: Model<T>) {
    this.key = key;
    this.tableName = tableName;
    this.model = model;
  }

  private get collection(): T[] {
    return localState[this.key] as unknown as T[];
  }

  async findAll(): Promise<T[]> {
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const { data, error } = await client.from(this.tableName).select('*');
      if (error) throw new Error(error.message);
      return (data || []).map((row) => fromSupabaseRow<T>(row as Record<string, unknown>));
    }
    if (dbMode === 'mongodb') {
      const docs = await this.model.find().lean().exec();
      return docs.map((d) => serializeDoc<T>(d));
    }
    return this.collection.map((item) => ({ ...item }));
  }

  async findById(id: string): Promise<T | null> {
    if (typeof id !== 'string' || !id) return null;
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const { data, error } = await client
        .from(this.tableName)
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? fromSupabaseRow<T>(data as Record<string, unknown>) : null;
    }
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await this.model.findById(id).lean().exec();
      return doc ? serializeDoc<T>(doc) : null;
    }
    const found = this.collection.find((item) => item._id === id);
    return found ? { ...found } : null;
  }

  async findOne(
    predicate: (item: T) => boolean,
    mongoFilter?: Record<string, unknown>
  ): Promise<T | null> {
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      if (mongoFilter && Object.keys(mongoFilter).length > 0) {
        let query = client.from(this.tableName).select('*');
        for (const [k, v] of Object.entries(mongoFilter)) {
          const col = FIELD_TO_SNAKE[k] || k;
          if (k === 'studentId' && typeof v === 'string') {
            query = query.ilike(col, v);
          } else {
            query = query.eq(col, v);
          }
        }
        const { data, error } = await query.limit(1).maybeSingle();
        if (error) throw new Error(error.message);
        return data ? fromSupabaseRow<T>(data as Record<string, unknown>) : null;
      }
      const all = await this.findAll();
      return all.find(predicate) || null;
    }
    if (dbMode === 'mongodb' && mongoFilter) {
      const doc = await this.model.findOne(mongoFilter).lean().exec();
      return doc ? serializeDoc<T>(doc) : null;
    }
    const found = this.collection.find(predicate);
    return found ? { ...found } : null;
  }

  async create(data: Omit<T, '_id' | 'createdAt' | 'updatedAt'> & { _id?: string }): Promise<T> {
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const now = new Date().toISOString();
      const id = data._id || generateObjectId();
      const row = toSupabaseRow({
        ...(data as Record<string, unknown>),
        _id: id,
        createdAt: now,
        updatedAt: now,
      });
      const { data: inserted, error } = await client
        .from(this.tableName)
        .insert(row)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return fromSupabaseRow<T>(inserted as Record<string, unknown>);
    }
    if (dbMode === 'mongodb') {
      const created = await (
        this.model as unknown as { create: (doc: unknown) => Promise<unknown> }
      ).create(data);
      return serializeDoc<T>(created);
    }
    const now = new Date().toISOString();
    const record = {
      ...data,
      _id: data._id || generateObjectId(),
      createdAt: now,
      updatedAt: now,
    } as T;
    this.collection.push(record);
    persistLocalFile();
    return { ...record };
  }

  async updateById(id: string, patch: Partial<T>): Promise<T | null> {
    if (typeof id !== 'string' || !id) return null;
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const row = toSupabaseRow({
        ...(patch as Record<string, unknown>),
        updatedAt: new Date().toISOString(),
      });
      delete row.id;
      const { data: updated, error } = await client
        .from(this.tableName)
        .update(row)
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (error) throw new Error(error.message);
      return updated ? fromSupabaseRow<T>(updated as Record<string, unknown>) : null;
    }
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const updated = await this.model
        .findByIdAndUpdate(id, { $set: patch }, { new: true })
        .lean()
        .exec();
      return updated ? serializeDoc<T>(updated) : null;
    }
    const idx = this.collection.findIndex((item) => item._id === id);
    if (idx === -1) return null;
    const updated = {
      ...this.collection[idx],
      ...patch,
      _id: this.collection[idx]._id,
      updatedAt: new Date().toISOString(),
    } as T;
    this.collection[idx] = updated;
    persistLocalFile();
    return { ...updated };
  }

  async updateMany(
    predicate: (item: T) => boolean,
    patch: Partial<T>,
    mongoFilter?: Record<string, unknown>
  ): Promise<number> {
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const row = toSupabaseRow({
        ...(patch as Record<string, unknown>),
        updatedAt: new Date().toISOString(),
      });
      delete row.id;
      if (mongoFilter && Object.keys(mongoFilter).length > 0) {
        let query = client.from(this.tableName).update(row);
        for (const [k, v] of Object.entries(mongoFilter)) {
          query = query.eq(FIELD_TO_SNAKE[k] || k, v);
        }
        const { data, error } = await query.select('id');
        if (error) throw new Error(error.message);
        return data?.length || 0;
      }
      const all = await this.findAll();
      const ids = all.filter(predicate).map((x) => x._id);
      if (ids.length === 0) return 0;
      const { data, error } = await client
        .from(this.tableName)
        .update(row)
        .in('id', ids)
        .select('id');
      if (error) throw new Error(error.message);
      return data?.length || 0;
    }
    if (dbMode === 'mongodb' && mongoFilter) {
      const res = await this.model.updateMany(mongoFilter, { $set: patch }).exec();
      return res.modifiedCount;
    }
    let count = 0;
    const now = new Date().toISOString();
    for (let i = 0; i < this.collection.length; i++) {
      if (predicate(this.collection[i])) {
        this.collection[i] = {
          ...this.collection[i],
          ...patch,
          updatedAt: now,
        } as T;
        count++;
      }
    }
    if (count > 0) persistLocalFile();
    return count;
  }

  async deleteById(id: string): Promise<boolean> {
    if (typeof id !== 'string' || !id) return false;
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const { data, error } = await client
        .from(this.tableName)
        .delete()
        .eq('id', id)
        .select('id');
      if (error) throw new Error(error.message);
      return (data?.length || 0) > 0;
    }
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const res = await this.model.findByIdAndDelete(id).exec();
      return Boolean(res);
    }
    const idx = this.collection.findIndex((item) => item._id === id);
    if (idx === -1) return false;
    this.collection.splice(idx, 1);
    persistLocalFile();
    return true;
  }

  async count(): Promise<number> {
    if (dbMode === 'supabase') {
      const client = getSupabaseClient()!;
      const { count, error } = await client
        .from(this.tableName)
        .select('id', { count: 'exact', head: true });
      if (error) throw new Error(error.message);
      return count || 0;
    }
    if (dbMode === 'mongodb') {
      return this.model.countDocuments().exec();
    }
    return this.collection.length;
  }
}

async function migrateLocalStateToSupabaseIfEmpty(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { count: existingUsers } = await client
    .from('users')
    .select('id', { count: 'exact', head: true });

  if ((existingUsers || 0) > 0) return;

  if (localState.users.length > 0) {
    await client
      .from('users')
      .upsert(localState.users.map((u) => toSupabaseRow(u as unknown as Record<string, unknown>)), {
        onConflict: 'id',
      });
  }
  if (localState.lostItems.length > 0) {
    await client
      .from('lost_items')
      .upsert(
        localState.lostItems.map((l) => toSupabaseRow(l as unknown as Record<string, unknown>)),
        { onConflict: 'id' }
      );
  }
  if (localState.foundItems.length > 0) {
    await client
      .from('found_items')
      .upsert(
        localState.foundItems.map((f) => toSupabaseRow(f as unknown as Record<string, unknown>)),
        { onConflict: 'id' }
      );
  }
  if (localState.recoveryRequests.length > 0) {
    await client
      .from('recovery_requests')
      .upsert(
        localState.recoveryRequests.map((r) =>
          toSupabaseRow(r as unknown as Record<string, unknown>)
        ),
        { onConflict: 'id' }
      );
  }
  if (localState.notifications.length > 0) {
    await client
      .from('notifications')
      .upsert(
        localState.notifications.map((n) =>
          toSupabaseRow(n as unknown as Record<string, unknown>)
        ),
        { onConflict: 'id' }
      );
  }
}

export async function ensureSupabaseActive(force = false): Promise<boolean> {
  if (dbMode === 'supabase') return true;
  if (dbMode === 'mongodb') return false;

  const now = Date.now();
  if (!force && now - lastSupabaseCheckMs < 5000) {
    return false;
  }
  if (promotingPromise) return promotingPromise;

  promotingPromise = (async () => {
    lastSupabaseCheckMs = now;
    const probe = await checkSupabaseTablesReady();
    if (!probe.ready) {
      supabaseLastError = probe.reason || 'Supabase tables not ready.';
      return false;
    }

    supabaseLastError = '';
    await migrateLocalStateToSupabaseIfEmpty();
    dbMode = 'supabase';
    console.log('Promoted database backend to Supabase.');
    return true;
  })().finally(() => {
    promotingPromise = null;
  });

  return promotingPromise;
}

export function getSupabaseRuntimeStatus() {
  return {
    mode: dbMode,
    connected: dbMode === 'supabase',
    lastError: supabaseLastError || undefined,
  };
}

export const db = {
  get mode() {
    return dbMode;
  },
  users: new Repository<IUser>('users', 'users', UserModel),
  lostItems: new Repository<ILostItem>('lostItems', 'lost_items', LostItemModel),
  foundItems: new Repository<IFoundItem>('foundItems', 'found_items', FoundItemModel),
  recoveryRequests: new Repository<IRecoveryRequest>(
    'recoveryRequests',
    'recovery_requests',
    RecoveryRequestModel
  ),
  notifications: new Repository<INotification>(
    'notifications',
    'notifications',
    NotificationModel
  ),
};

export async function connectDatabase(): Promise<void> {
  const probe = await checkSupabaseTablesReady();
  if (probe.ready) {
    dbMode = 'supabase';
    supabaseLastError = '';
    console.log('Connected to Supabase PostgreSQL backend.');
    return;
  }
  supabaseLastError = probe.reason || '';

  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      dbMode = 'mongodb';
      console.log('Connected to MongoDB via Mongoose.');
      return;
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local persistent storage:', err);
    }
  }

  dbMode = 'local';
  loadLocalFile();
  console.log(
    `Database initialized with local storage (${probe.reason || 'Supabase schema not yet applied'}).`
  );
}
