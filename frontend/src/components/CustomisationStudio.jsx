import React, { useRef, useState } from 'react';
import {
  ImagePlus,
  Move,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import api from '../api/client.js';
import {
  CUSTOM_ART_PRICE,
  CUSTOM_BUNDLE_PRICE,
  CUSTOM_TEXT_PRICE,
  FALLBACK_IMG_SVG,
  SAMPLE_ARTWORK_SVG,
  formatINR,
} from '../data/catalogMeta.js';
import { useToast } from '../context/ToastContext.jsx';

const INK_SWATCHES = [
  { name: 'Void Ink', hex: '#0B1F3A' },
  { name: 'Lagoon Teal', hex: '#157A74' },
  { name: 'Paper White', hex: '#FFFDF9' },
  { name: 'Studio Ochre', hex: '#D99B26' },
];

const FONT_STYLES = [
  { id: 'bold', label: 'Bold', className: 'font-display font-black uppercase tracking-tight' },
  { id: 'clean', label: 'Clean', className: 'font-sans font-bold tracking-wide' },
  { id: 'mono', label: 'Mono', className: 'font-mono font-bold uppercase tracking-[0.14em]' },
];

export default function CustomisationStudio({ product, value, onChange }) {
  const { showToast } = useToast();
  const stageRef = useRef(null);
  const fileInputRef = useRef(null);

  const [dragging, setDragging] = useState(null); // 'text' | 'art' | null
  const [uploading, setUploading] = useState(false);

  const state = value;

  const update = (patch) => {
    onChange({ ...state, ...patch });
  };

  const hasText = Boolean(state.text && state.text.trim());
  const hasArt = Boolean(state.artUrl && state.artUrl.trim());
  const addOnCost =
    hasText && hasArt
      ? CUSTOM_BUNDLE_PRICE
      : hasArt
      ? CUSTOM_ART_PRICE
      : hasText
      ? CUSTOM_TEXT_PRICE
      : 0;

  const getRelativePercent = (clientX, clientY) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    const x = Math.round(Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(92, Math.max(8, ((clientY - rect.top) / rect.height) * 100)));
    return { x, y };
  };

  const handlePointerDown = (target) => (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(target);
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const { x, y } = getRelativePercent(e.clientX, e.clientY);
    if (dragging === 'text') {
      update({ textX: x, textY: y });
    } else if (dragging === 'art') {
      update({ artX: x, artY: y });
    }
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) {
      showToast('Allowed formats: PNG, JPG, WEBP, SVG.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Artwork must be under 5MB.', 'error');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('artwork', file);
      const res = await api.upload('/upload/artwork', formData);
      update({ artUrl: res.url, artPublicId: res.publicId || '' });
      showToast('Artwork uploaded to Cloudinary!', 'success');
    } catch (err) {
      showToast(
        err.message || 'Upload failed. Check Cloudinary credentials or use the Sample Graphic.',
        'error',
        4500
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUseSample = () => {
    update({ artUrl: SAMPLE_ARTWORK_SVG, artPublicId: 'sample-studio-01' });
    showToast('Sample studio graphic placed on preview.', 'success');
  };

  const handleReset = () => {
    onChange({
      text: '',
      font: 'bold',
      finish: 'stamp',
      color: '#0B1F3A',
      textSize: 18,
      textX: 50,
      textY: 64,
      artUrl: '',
      artPublicId: '',
      artScale: 100,
      artX: 50,
      artY: 40,
    });
  };

  const activeFont = FONT_STYLES.find((f) => f.id === state.font) || FONT_STYLES[0];

  return (
    <div className="bg-surface border-2 border-ink shadow-brutal-md overflow-hidden mt-8">
      {/* Studio Header */}
      <div className="bg-ink text-canvas px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em]">
            Customisation Studio
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] bg-accent text-white px-2.5 py-0.5">
            {addOnCost > 0 ? `+${formatINR(addOnCost)} Add-On` : 'Live Preview'}
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="font-mono text-[10px] uppercase tracking-wider text-line hover:text-white flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Drag-and-Drop Preview Stage */}
        <div className="lg:col-span-6 p-5 bg-rail border-b-2 lg:border-b-0 lg:border-r-2 border-ink flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-secondary flex items-center gap-1.5">
              <Move className="w-3 h-3 text-accent" />
              Drag text or artwork to position
            </span>
            <span className="font-mono text-[9px] uppercase text-ink-muted">
              Touch + Mouse
            </span>
          </div>

          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="relative aspect-square w-full bg-subtle border-2 border-ink overflow-hidden select-none touch-none"
          >
            <img
              src={product.img}
              alt={`${product.name} customisation preview`}
              draggable={false}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMG_SVG;
              }}
              className="w-full h-full object-cover pointer-events-none"
            />

            {/* Uploaded / Sample Artwork Layer */}
            {hasArt && (
              <div
                onPointerDown={handlePointerDown('art')}
                style={{
                  left: `${state.artX}%`,
                  top: `${state.artY}%`,
                  transform: `translate(-50%, -50%) scale(${state.artScale / 100})`,
                }}
                className={`absolute w-28 h-28 cursor-grab active:cursor-grabbing z-10 p-1 border-2 border-dashed transition-colors ${
                  dragging === 'art'
                    ? 'border-accent bg-accent/10'
                    : 'border-transparent hover:border-accent/80'
                }`}
              >
                <img
                  src={state.artUrl}
                  alt="Custom artwork overlay"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                />
              </div>
            )}

            {/* Custom Text / Monogram Layer */}
            {hasText && (
              <div
                onPointerDown={handlePointerDown('text')}
                style={{
                  left: `${state.textX}%`,
                  top: `${state.textY}%`,
                  transform: 'translate(-50%, -50%)',
                  fontSize: `${state.textSize}px`,
                  color: state.color,
                  ...(state.finish === 'stamp'
                    ? {
                        backgroundColor: state.color === '#FFFDF9' ? '#0B1F3A' : '#FFFDF9',
                        border: `2px solid ${state.color === '#FFFDF9' ? '#FFFDF9' : '#0B1F3A'}`,
                        padding: '4px 10px',
                        boxShadow: '3px 3px 0 #0B1F3A',
                      }
                    : {
                        textShadow:
                          state.color === '#FFFDF9'
                            ? '0 1px 4px rgba(11,31,58,0.65)'
                            : '0 1px 3px rgba(255,255,255,0.45)',
                      }),
                }}
                className={`absolute z-20 cursor-grab active:cursor-grabbing whitespace-nowrap max-w-[90%] truncate ${activeFont.className} ${
                  dragging === 'text' ? 'ring-2 ring-accent' : ''
                }`}
              >
                {state.text}
              </div>
            )}

            {!hasText && !hasArt && (
              <div className="absolute bottom-3 left-3 right-3 bg-canvas/90 border-2 border-ink px-3 py-2 text-center pointer-events-none">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-secondary">
                  Add monogram text or upload artwork →
                </p>
              </div>
            )}
          </div>

          {/* Live Coordinates Readout */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-surface border-2 border-ink px-3 py-2 font-mono text-[10px]">
            <span className="text-ink-secondary">
              TEXT: <strong className="text-ink">({state.textX}%, {state.textY}%)</strong>
            </span>
            <span className="text-ink-secondary">
              ART: <strong className="text-ink">({state.artX}%, {state.artY}%)</strong>
            </span>
          </div>
        </div>

        {/* Studio Controls */}
        <div className="lg:col-span-6 p-5 space-y-6">
          {/* 1. Custom Print Text / Monogram */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-accent" />
                1. Custom Print Text
              </label>
              <span className="font-mono text-[10px] font-bold text-accent">
                +{formatINR(CUSTOM_TEXT_PRICE)}
              </span>
            </div>

            <div className="relative">
              <input
                type="text"
                maxLength={28}
                value={state.text}
                onChange={(e) => update({ text: e.target.value })}
                placeholder="e.g. STUDIO 04 / YOUR NAME"
                className="w-full h-11 px-3 pr-14 bg-canvas border-2 border-ink font-mono text-xs focus:outline-none focus:border-accent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-ink-muted">
                {state.text.length}/28
              </span>
            </div>

            {/* Typography & Finish */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted mb-1.5">
                  Typography
                </span>
                <div className="grid grid-cols-3 border-2 border-ink">
                  {FONT_STYLES.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => update({ font: f.id })}
                      className={`py-1.5 font-mono text-[10px] font-bold uppercase transition-colors ${
                        i > 0 ? 'border-l-2 border-ink' : ''
                      } ${
                        state.font === f.id
                          ? 'bg-ink text-canvas'
                          : 'bg-surface text-ink hover:bg-subtle'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted mb-1.5">
                  Print Finish
                </span>
                <div className="grid grid-cols-2 border-2 border-ink">
                  <button
                    type="button"
                    onClick={() => update({ finish: 'stamp' })}
                    className={`py-1.5 font-mono text-[10px] font-bold uppercase transition-colors ${
                      state.finish === 'stamp'
                        ? 'bg-ink text-canvas'
                        : 'bg-surface text-ink hover:bg-subtle'
                    }`}
                  >
                    Box Stamp
                  </button>
                  <button
                    type="button"
                    onClick={() => update({ finish: 'direct' })}
                    className={`py-1.5 font-mono text-[10px] font-bold uppercase border-l-2 border-ink transition-colors ${
                      state.finish === 'direct'
                        ? 'bg-ink text-canvas'
                        : 'bg-surface text-ink hover:bg-subtle'
                    }`}
                  >
                    Direct Ink
                  </button>
                </div>
              </div>
            </div>

            {/* Ink Colors & Text Size */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="block font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted mb-1.5">
                  Ink Color
                </span>
                <div className="flex items-center gap-2">
                  {INK_SWATCHES.map((swatch) => {
                    const active = state.color === swatch.hex;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => update({ color: swatch.hex })}
                        title={swatch.name}
                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                          active
                            ? 'border-accent ring-2 ring-accent/40 scale-110'
                            : 'border-ink hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                        aria-label={`Ink color ${swatch.name}`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 min-w-[140px]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    Text Size
                  </span>
                  <span className="font-mono text-[10px] font-bold">{state.textSize}px</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={28}
                  value={state.textSize}
                  onChange={(e) => update({ textSize: Number(e.target.value) })}
                  className="w-full accent-[#157A74]"
                />
              </div>
            </div>
          </div>

          <hr className="border-t-2 border-ink/15" />

          {/* 2. Upload Custom Artwork (Cloudinary) */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5 text-accent" />
                2. Custom Artwork (Cloudinary)
              </label>
              <span className="font-mono text-[10px] font-bold text-accent">
                +{formatINR(CUSTOM_ART_PRICE)}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileUpload}
              className="hidden"
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 h-10 px-4 bg-ink text-canvas font-mono text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-2 brutal-btn disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
              </button>
              <button
                type="button"
                onClick={handleUseSample}
                className="h-10 px-3.5 bg-surface text-ink font-mono text-[10px] font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 brutal-btn hover:bg-subtle"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                Use Sample Graphic
              </button>
            </div>
            <p className="font-mono text-[9px] text-ink-muted">
              PNG, JPG, WEBP, SVG · Max 5MB · Saved via Cloudinary CDN
            </p>

            {hasArt && (
              <div className="bg-subtle border-2 border-ink p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase">
                    Artwork Scale: {state.artScale}%
                  </span>
                  <button
                    type="button"
                    onClick={() => update({ artUrl: '', artPublicId: '' })}
                    className="font-mono text-[10px] font-bold uppercase text-accent flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>
                <input
                  type="range"
                  min={50}
                  max={160}
                  value={state.artScale}
                  onChange={(e) => update({ artScale: Number(e.target.value) })}
                  className="w-full accent-[#157A74]"
                />
              </div>
            )}
          </div>

          {/* Bundle Pricing Callout */}
          <div className="bg-canvas border-2 border-ink p-3 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                Bundle Pricing
              </p>
              <p className="font-sans text-xs text-ink-secondary">
                Text (+₹149) · Artwork (+₹249) · Both (+₹349, save ₹49)
              </p>
            </div>
            <span className="font-display font-black text-base text-accent tabular-nums shrink-0">
              +{formatINR(addOnCost)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
