import React, { useEffect, useRef, useState } from 'react';
import { X, Save, Upload, Loader2, Trash2 } from 'lucide-react';
import adminApi from '../../api/adminClient.js';
import { FALLBACK_IMG_SVG } from '../../data/catalogMeta.js';

const EMPTY_PRODUCT = {
  name: '',
  slug: '',
  category: 'Apparel',
  filterCat: 'Apparel',
  productType: 'Graphic Tees',
  sublabel: '',
  price: '',
  mrp: '',
  discount: '',
  stock: 25,
  style: 'Editorial',
  spec: '',
  printSpec: '',
  desc: '',
  img: '',
  sizesText: 'S, M, L, XL',
  colorsText: 'Navy:#0B1F3A, Stone:#F7F4EE',
  customisable: false,
  featured: false,
  bestseller: false,
  isNewArrival: false,
};

const CATEGORIES = ['Apparel', 'Drinkware', 'Wall Art', 'Accessories', 'Home & Living', 'Gifts'];

const parseColors = (text) =>
  String(text || '')
    .split(',')
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const [name, hex] = pair.split(':').map((s) => s.trim());
      return { name: name || 'Default', hex: hex || '#0B1F3A' };
    });

export default function AdminProductModal({ product, onClose, onSave, saving }) {
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageFile = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await adminApi.upload('/admin/products/upload-image', fd);
      if (res?.url) {
        setForm((prev) => ({ ...prev, img: res.url }));
      }
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        slug: product.slug || '',
        category: product.category || 'Apparel',
        filterCat: product.filterCat || product.category || 'Apparel',
        productType: product.productType || '',
        sublabel: product.sublabel || '',
        price: product.price ?? '',
        mrp: product.mrp ?? '',
        discount: product.discount || '',
        stock: product.stock ?? 0,
        style: product.style || 'Editorial',
        spec: product.spec || '',
        printSpec: product.printSpec || '',
        desc: product.desc || '',
        img: product.img || '',
        sizesText: (product.sizes || []).join(', '),
        colorsText: (product.colors || []).map((c) => `${c.name}:${c.hex}`).join(', '),
        customisable: Boolean(product.customisable),
        featured: Boolean(product.featured),
        bestseller: Boolean(product.bestseller),
        isNewArrival: Boolean(product.isNewArrival ?? product.isNew),
      });
    } else {
      setForm(EMPTY_PRODUCT);
    }
  }, [product]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      category: form.category.trim(),
      filterCat: form.filterCat.trim() || form.category.trim(),
      productType: form.productType.trim(),
      sublabel: form.sublabel.trim(),
      price: Number(form.price),
      mrp: Number(form.mrp || 0),
      discount: form.discount.trim(),
      stock: Number(form.stock || 0),
      style: form.style.trim(),
      spec: form.spec.trim(),
      printSpec: form.printSpec.trim(),
      desc: form.desc.trim(),
      img: form.img.trim(),
      sizes: form.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: parseColors(form.colorsText),
      customisable: form.customisable,
      featured: form.featured,
      bestseller: form.bestseller,
      isNewArrival: form.isNewArrival,
    };
    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-surface border-2 border-ink shadow-brutal-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-ink text-canvas border-b-2 border-ink shrink-0">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-accent">
              Catalog Editor
            </p>
            <h2 className="font-display font-black uppercase text-lg">
              {product ? 'Edit Product' : 'New Product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 border border-canvas/40 flex items-center justify-center hover:bg-accent hover:border-accent transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Product Name *
              </span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Slug (auto if blank)
              </span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="brutalist-arch-tee"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Category *
              </span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value, filterCat: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Product Type *
              </span>
              <input
                type="text"
                required
                value={form.productType}
                onChange={(e) => setForm({ ...form, productType: e.target.value })}
                placeholder="Graphic Tees"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Sublabel (optional)
              </span>
              <input
                type="text"
                value={form.sublabel}
                onChange={(e) => setForm({ ...form, sublabel: e.target.value })}
                placeholder="tote-bags / phone-cases"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Price (₹) *
              </span>
              <input
                type="number"
                required
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                MRP (₹)
              </span>
              <input
                type="number"
                min={0}
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Discount Badge
              </span>
              <input
                type="text"
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
                placeholder="20% OFF"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Stock *
              </span>
              <input
                type="number"
                required
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block">
              Product Image * (Upload via Cloudinary or paste URL)
            </span>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageFile(file);
              }}
              className={`border-2 border-dashed p-3.5 flex flex-col sm:flex-row items-center gap-4 transition-colors ${
                dragOver ? 'border-accent bg-accent/10' : 'border-ink bg-canvas'
              }`}
            >
              {form.img ? (
                <div className="relative w-20 h-20 border-2 border-ink bg-surface shrink-0 overflow-hidden">
                  <img
                    src={form.img}
                    alt="Product preview"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMG_SVG;
                    }}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, img: '' }))}
                    className="absolute top-0.5 right-0.5 w-6 h-6 bg-ink text-canvas flex items-center justify-center hover:bg-accent"
                    aria-label="Clear image"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 border-2 border-ink bg-surface shrink-0 flex items-center justify-center text-ink-muted">
                  <Upload className="w-6 h-6" />
                </div>
              )}

              <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                <p className="font-sans text-xs text-ink-secondary">
                  Drag &amp; drop a PNG, JPG, WEBP, or SVG (max 5MB), or click below to upload straight to Cloudinary.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-3.5 bg-pop text-ink font-mono text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 brutal-btn disabled:opacity-60"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      {form.img ? 'Replace Image' : 'Upload Image'}
                    </>
                  )}
                </button>
                {uploadError && (
                  <p className="font-mono text-[10px] font-bold text-red-700">{uploadError}</p>
                )}
              </div>
            </div>

            <input
              type="url"
              required
              value={form.img}
              onChange={(e) => setForm({ ...form, img: e.target.value })}
              placeholder="Or paste image URL (https://...)"
              className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Sizes (comma-separated)
              </span>
              <input
                type="text"
                value={form.sizesText}
                onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                placeholder="S, M, L, XL"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Colors (Name:#Hex, ...)
              </span>
              <input
                type="text"
                value={form.colorsText}
                onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                placeholder="Navy:#0B1F3A, Stone:#F7F4EE"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Style
              </span>
              <input
                type="text"
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value })}
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
                Spec / Print Spec
              </span>
              <input
                type="text"
                value={form.printSpec}
                onChange={(e) => setForm({ ...form, printSpec: e.target.value })}
                placeholder="240 GSM French Terry · DTG Archival"
                className="w-full h-10 px-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
              />
            </label>
          </div>

          <label className="block">
            <span className="font-mono text-[10px] font-bold uppercase text-ink-secondary block mb-1">
              Description
            </span>
            <textarea
              rows={3}
              value={form.desc}
              onChange={(e) => setForm({ ...form, desc: e.target.value })}
              className="w-full p-3 bg-canvas border-2 border-ink font-sans text-sm focus:outline-none focus:border-accent"
            />
          </label>

          <div className="flex flex-wrap gap-4 pt-1">
            {[
              { key: 'customisable', label: 'Customisable' },
              { key: 'featured', label: 'Featured' },
              { key: 'bestseller', label: 'Bestseller' },
              { key: 'isNewArrival', label: 'New Arrival' },
            ].map((flag) => (
              <label key={flag.key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form[flag.key]}
                  onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                  className="filter-checkbox"
                />
                <span className="font-mono text-[10px] font-bold uppercase">{flag.label}</span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-ink">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 bg-canvas text-ink font-mono text-[11px] font-bold uppercase border-2 border-ink hover:bg-subtle"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-10 px-5 bg-accent text-white font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-2 brutal-btn disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
