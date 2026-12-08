import {
  Backpack,
  BookOpen,
  CreditCard,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Wallet,
  Watch,
} from 'lucide-react';
import React, { useState } from 'react';
import type { ItemCategory } from '../../types';

function isAllowedImageSrc(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/') || url.startsWith('blob:')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Electronics':
      return Laptop;
    case 'Books and Notes':
      return BookOpen;
    case 'ID Cards':
      return CreditCard;
    case 'Wallets':
      return Wallet;
    case 'Keys':
      return KeyRound;
    case 'Bags':
      return Backpack;
    case 'Accessories':
      return Watch;
    case 'Clothing':
      return Shirt;
    default:
      return Package;
  }
}

export function ItemVisual({
  src,
  alt,
  category,
  className = 'w-full h-48',
}: {
  src?: string;
  alt: string;
  category: ItemCategory | string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(category);
  const validSrc = src && isAllowedImageSrc(src) && !failed;

  if (!validSrc) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-slate-100 via-blue-50/70 to-violet-50/80 flex flex-col items-center justify-center text-slate-500 select-none border-b border-slate-100`}
      >
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center mb-2 shadow-xs">
          <Icon className="w-6 h-6 text-blue-700" strokeWidth={1.75} />
        </div>
        <span className="text-xs font-medium text-slate-600">{category}</span>
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden bg-slate-100`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
