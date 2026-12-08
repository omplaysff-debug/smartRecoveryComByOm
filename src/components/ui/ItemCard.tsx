import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import React from 'react';
import { Link } from '../../context/RouterContext';
import type { FoundItem, LostItem } from '../../types';
import { ItemVisual } from './ItemVisual';
import { StatusText } from './StatusText';

export function ItemCard({
  item,
  type,
}: {
  item: LostItem | FoundItem;
  type: 'lost' | 'found';
}) {
  const location =
    type === 'lost'
      ? (item as LostItem).lastSeenLocation
      : (item as FoundItem).foundLocation;
  const date =
    type === 'lost' ? (item as LostItem).dateLost : (item as FoundItem).dateFound;

  return (
    <article className="group flex flex-col rounded-xl bg-white border border-slate-200 overflow-hidden transition-colors hover:border-blue-300">
      <ItemVisual
        src={item.imageUrl}
        alt={item.itemName}
        category={item.category}
        className="w-full h-48"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-medium text-slate-600">
            {type === 'lost' ? 'Lost Report' : 'Found Report'} · {item.category}
          </span>
          <StatusText status={item.status} />
        </div>

        <h3 className="mt-2 text-base font-semibold text-slate-900 leading-snug line-clamp-1">
          {item.itemName}
        </h3>

        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed line-clamp-2 flex-1">
          {item.description}
        </p>

        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{location}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{date}</span>
            </span>
          </div>
        </div>

        <div className="mt-4">
          <Link
            to={`/items/${type}/${item._id}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50/70 hover:bg-blue-600 hover:text-white rounded-lg transition-colors whitespace-nowrap"
          >
            <span>View Details</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
