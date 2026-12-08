import { ImagePlus, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../types';

export function ReportItemPage({ mode }: { mode: 'lost' | 'found' }) {
  const { user, refreshUnreadCount } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  const today = new Date().toISOString().split('T')[0];

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('12:00');
  const [contactOrExtra, setContactOrExtra] = useState(
    mode === 'lost' ? user?.email || '' : ''
  );
  const [imageUrl, setImageUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const localPreview = URL.createObjectURL(file);
      setPreviewUrl(localPreview);
      const res = await api.uploadImage(file);
      setImageUrl(res.imageUrl);
      showToast('Item image uploaded.', 'success');
    } catch (err) {
      setPreviewUrl('');
      setImageUrl('');
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'lost') {
        const res = await api.createLostItem({
          itemName,
          category,
          description,
          lastSeenLocation: location,
          dateLost: date,
          approximateTime: time,
          imageUrl,
          contactInfo: contactOrExtra,
        });
        await refreshUnreadCount();
        showToast(
          res.matchesCount > 0
            ? `Lost report saved — ${res.matchesCount} potential match(es) detected!`
            : 'Lost item report published.',
          'success'
        );
        navigate(`/items/lost/${res.item._id}`);
      } else {
        const res = await api.createFoundItem({
          itemName,
          category,
          description,
          foundLocation: location,
          dateFound: date,
          foundTime: time,
          imageUrl,
          additionalInfo: contactOrExtra,
        });
        showToast('Found item report published to campus catalog.', 'success');
        navigate(`/items/found/${res.item._id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLost = mode === 'lost';

  return (
    <DashboardLayout
      title={isLost ? 'Report Lost Item' : 'Report Found Item'}
      breadcrumb={`Reports / ${isLost ? 'Lost Intake' : 'Found Intake'}`}
    >
      <div className="max-w-3xl">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">
            {isLost ? 'Lost Item Details' : 'Found Item Details'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isLost
              ? 'Provide accurate details so our matching engine and fellow students can identify your item.'
              : 'Log found property so verified owners can locate it and submit an ownership claim.'}
          </p>

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder={isLost ? 'e.g., Silver Laptop 14-inch' : 'e.g., Black Wireless Headphones'}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include color, brand, stickers, case details, or distinguishing marks..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isLost ? 'Last Seen Location' : 'Found Location'}
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isLost ? 'Date Lost' : 'Date Found'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  max={today}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {isLost ? 'Approximate Time' : 'Found Time'}
                </label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {isLost ? 'Contact Information' : 'Additional Information / Drop-off Desk'}
              </label>
              <input
                type="text"
                required={isLost}
                value={contactOrExtra}
                onChange={(e) => setContactOrExtra(e.target.value)}
                placeholder={
                  isLost
                    ? 'College email or phone number'
                    : 'e.g., Turned in to Main Library Circulation Desk'
                }
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Image Upload & Preview */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Item Image Upload (Optional, JPG/PNG/WebP up to 5MB)
              </label>
              {!previewUrl && !imageUrl ? (
                <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-blue-50/40 hover:border-blue-300 px-6 py-8 cursor-pointer transition-colors">
                  <ImagePlus className="w-7 h-7 text-blue-600" />
                  <span className="mt-2 text-sm font-medium text-slate-700">
                    {uploading ? 'Uploading image...' : 'Click to upload an item photo'}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    Helps campus staff and students visually verify matches
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <img
                    src={previewUrl || imageUrl}
                    alt="Uploaded item preview"
                    className="w-full max-h-64 object-cover"
                  />
                  <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? 'Uploading...' : 'Image ready'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl('');
                        setImageUrl('');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Submitting Report...'
                  : isLost
                    ? 'Submit Lost Report'
                    : 'Submit Found Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
