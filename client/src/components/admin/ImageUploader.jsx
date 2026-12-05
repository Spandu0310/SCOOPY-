import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { validateImageFile } from '../../utils/validators';
import { Button } from '../ui/Button';

export function ImageUploader({
  imageUrl,
  onUpload,
  onRemove,
  allowSvg = false,
  label = 'Image',
  helperText = 'JPEG, PNG or WebP up to 5 MB.',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationErr = validateImageFile(file, { allowSvg });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setError('');
    setUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-brand-chocolate">{label}</label>
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-brand-border bg-brand-cream/60 p-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-white">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin text-brand-pinkDeep" aria-hidden="true" />
          ) : imageUrl ? (
            <img src={imageUrl} alt={label} className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-6 w-6 text-brand-taupe" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept={allowSvg ? 'image/jpeg,image/png,image/webp,image/svg+xml' : 'image/jpeg,image/png,image/webp'}
            onChange={handleFileChange}
            className="sr-only"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {imageUrl ? 'Replace Image' : 'Upload Image'}
            </Button>
            {imageUrl && onRemove && (
              <Button variant="ghost" size="sm" onClick={onRemove} disabled={uploading}>
                <Trash2 className="h-4 w-4 text-brand-error" aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-brand-taupe">{helperText}</p>
          {error && <p className="text-xs font-medium text-brand-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}
