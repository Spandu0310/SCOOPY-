import { useState } from 'react';
import { Sparkles } from 'lucide-react';

export function ProductGallery({ images = [], productName = 'Product' }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = images[selectedIdx] || images[0] || null;

  return (
    <div className="space-y-3">
      <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-brand-border bg-brand-paleBlush shadow-card">
        {current ? (
          <img
            src={current.image_url}
            alt={current.alt_text || productName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-paleBlush to-brand-peach text-brand-pinkDeep">
            <Sparkles className="h-12 w-12 opacity-80" aria-hidden="true" />
            <span className="mt-2 font-heading text-sm font-semibold">{productName}</span>
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                idx === selectedIdx
                  ? 'border-brand-pinkDeep shadow-card'
                  : 'border-brand-border opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={img.image_url}
                alt={img.alt_text || `${productName} ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
