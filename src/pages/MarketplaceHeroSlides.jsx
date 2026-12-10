import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clsx } from 'clsx';
import {
  AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Images, Layers, Loader2, PenLine, Plus, Trash2, Upload, X,
} from 'lucide-react';
import { GradientButton, RefreshButton, StatCard } from '../components/MarketplaceKit.jsx';
import { ConfirmModal } from '../components/Modal.jsx';
import {
  clearUploadStatus, createMarketplaceHeroSlide, deleteMarketplaceHeroSlide, fetchMarketplaceHeroSlides,
  updateMarketplaceHeroSlide, uploadHeroSlideImage,
} from '../store/marketplaceHeroSlidesSlice.js';
import { formatDate } from '../utils/helpers.jsx';

const EMPTY_FORM = { title: '', description: '', isActive: true };

const SlideFormModal = ({ open, slide, onClose, onSaved }) => {
  const dispatch = useDispatch();
  const { uploadStatus, uploadError } = useSelector((s) => ({
    uploadStatus: s.marketplaceHeroSlides.uploadStatus,
    uploadError: s.marketplaceHeroSlides.uploadError,
  }));
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null); // { fileName, fileUrl, preview }
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isEdit = !!slide?._id;

  useEffect(() => {
    if (!open) return;
    setError('');
    dispatch(clearUploadStatus());
    if (slide) {
      setForm({ title: slide.title || '', description: slide.description || '', isActive: slide.isActive !== false });
      setImage(slide.image?.fileUrl ? { fileName: slide.image.fileName, fileUrl: slide.image.fileUrl, preview: slide.image.fileUrl } : null);
    } else {
      setForm(EMPTY_FORM);
      setImage(null);
    }
  }, [open, slide, dispatch]);

  if (!open) return null;

  const handleFiles = (files) => {
    const file = Array.from(files).find((f) => f.type.startsWith('image/'));
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setImage({ fileName: '', fileUrl: '', preview });
    dispatch(uploadHeroSlideImage(file)).then((result) => {
      if (uploadHeroSlideImage.fulfilled.match(result)) {
        setImage({ fileName: result.payload.fileName, fileUrl: result.payload.fileUrl, preview });
      }
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (!image?.fileUrl) { setError('A background image is required.'); return; }
    setBusy(true);
    setError('');
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        isActive: form.isActive,
        image: { fileName: image.fileName, fileUrl: image.fileUrl },
      };
      if (isEdit) {
        await dispatch(updateMarketplaceHeroSlide({ id: slide._id, ...body })).unwrap();
      } else {
        await dispatch(createMarketplaceHeroSlide(body)).unwrap();
      }
      onSaved(isEdit ? 'Slide updated' : 'Slide created');
      onClose();
    } catch (msg) {
      setError(typeof msg === 'string' ? msg : 'Failed to save');
    } finally {
      setBusy(false);
    }
  };

  const label = 'mb-1.5 block text-[10.5px] font-bold uppercase tracking-wide text-neutral-700';
  const field = 'h-10 w-full rounded-lg border border-transparent bg-[#F1F3FC] px-3 text-[13px] text-neutral-900 outline-none transition focus:border-[#E8194E]/40 focus:bg-white focus:ring-2 focus:ring-[#E8194E]/10';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#1B1530]/45 backdrop-blur-sm" />
      <form onSubmit={submit} className="relative flex max-h-[92vh] w-full max-w-[560px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#E8194E] to-[#8E35B5]" />
        <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-[19px] font-bold text-neutral-900">
              <PenLine className="h-5 w-5 text-[#C81345]" />{isEdit ? `Edit "${slide.title}"` : 'New Hero Slide'}
            </h2>
            <p className="text-[12.5px] text-neutral-500">Shown in the rotating banner at the top of the marketplace.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-5">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{error}</div>}

          <div>
            <label className={label}>Background Image <span className="text-rose-500">*</span></label>
            {image?.preview ? (
              <div className="relative w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                <div className="aspect-[16/7] w-full">
                  <img src={image.preview} alt="preview" className="h-full w-full object-cover" />
                </div>
                {uploadStatus === 'loading' && <div className="absolute inset-0 flex items-center justify-center bg-black/40"><Loader2 className="h-6 w-6 animate-spin text-white" /></div>}
                {uploadStatus === 'succeeded' && <div className="absolute right-2 top-2 flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white"><CheckCircle2 className="h-3 w-3" /> Uploaded</div>}
                {uploadStatus === 'failed' && <div className="absolute right-2 top-2 flex items-center gap-1.5 rounded-lg bg-red-500 px-2 py-1 text-[11px] font-bold text-white"><AlertCircle className="h-3 w-3" /> Upload failed</div>}
                <button type="button" onClick={() => { setImage(null); dispatch(clearUploadStatus()); }} className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"><X className="h-3 w-3" /></button>
              </div>
            ) : (
              <label
                onDragEnter={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
                className={clsx('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-9 transition-colors',
                  isDragging ? 'border-[#E8194E] bg-[#E8194E]/5' : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300')}
              >
                <Upload className="h-5 w-5 text-neutral-400" />
                <p className="text-[12.5px] font-semibold text-neutral-600">Drop image here or <span className="text-[#C81345] underline underline-offset-2">browse</span></p>
                <p className="text-[11px] text-neutral-400">Wide landscape photos work best — the carousel is ~16:7.</p>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
              </label>
            )}
            {uploadError && uploadStatus === 'failed' && <p className="mt-1 text-[11px] text-red-500">{uploadError}</p>}
          </div>

          <div>
            <label className={label}>Title <span className="text-rose-500">*</span></label>
            <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={100} placeholder="e.g. Discover products & services from creators" className={field} />
          </div>

          <div>
            <label className={label}>Description <span className="font-normal normal-case text-neutral-400">(optional)</span></label>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={200} rows={3} placeholder="e.g. Exclusive digital drops, masterclasses, physical merchandise..." className={clsx(field, 'h-auto resize-none py-2')} />
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#F6F7FD] px-3.5 py-3">
            <span>
              <span className="block text-[13px] font-bold text-neutral-900">{form.isActive ? 'Active' : 'Inactive'}</span>
              <span className="block text-[11.5px] text-neutral-500">{form.isActive ? 'Shown in the carousel now.' : 'Hidden from the carousel, but not deleted.'}</span>
            </span>
            <button type="button" role="switch" aria-checked={form.isActive} onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))} className={clsx('relative h-6 w-11 flex-shrink-0 rounded-full transition', form.isActive ? 'bg-[#E8194E]' : 'bg-neutral-300')}>
              <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', form.isActive ? 'left-[22px]' : 'left-0.5')} />
            </button>
          </label>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 px-6 py-4">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-neutral-200 px-4 text-[13px] font-semibold text-neutral-800 hover:bg-neutral-50">Cancel</button>
          <button type="submit" disabled={busy || uploadStatus === 'loading'} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#E8194E] to-[#8E35B5] px-4 text-[13px] font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create slide'}</button>
        </div>
      </form>
    </div>
  );
};

const MarketplaceHeroSlides = () => {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((s) => s.marketplaceHeroSlides);
  const [form, setForm] = useState({ open: false, slide: null });
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [moving, setMoving] = useState(null);

  const load = () => dispatch(fetchMarketplaceHeroSlides());
  useEffect(() => { load(); }, [dispatch]);
  const showToast = (message, tone = 'success') => { setToast({ message, tone }); setTimeout(() => setToast(null), 3200); };

  const sorted = useMemo(() => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [items]);

  const stats = useMemo(() => ({
    total: items.length,
    active: items.filter((s) => s.isActive).length,
  }), [items]);

  const toggleActive = async (slide) => {
    try {
      await dispatch(updateMarketplaceHeroSlide({ id: slide._id, isActive: !slide.isActive })).unwrap();
      showToast(slide.isActive ? 'Slide deactivated' : 'Slide activated');
    } catch (msg) { showToast(msg || 'Update failed', 'error'); }
  };

  // Swap this slide's order with its neighbor's — simplest possible
  // reordering for a plain carousel (no grid position to reason about).
  const move = async (slide, direction) => {
    const idx = sorted.findIndex((s) => s._id === slide._id);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const neighbor = sorted[swapIdx];
    setMoving(slide._id);
    try {
      await Promise.all([
        dispatch(updateMarketplaceHeroSlide({ id: slide._id, order: neighbor.order ?? 0 })).unwrap(),
        dispatch(updateMarketplaceHeroSlide({ id: neighbor._id, order: slide.order ?? 0 })).unwrap(),
      ]);
    } catch (msg) { showToast(msg || 'Reorder failed', 'error'); }
    finally { setMoving(null); }
  };

  const runDelete = async () => {
    const slide = confirm;
    setConfirm(null);
    try {
      await dispatch(deleteMarketplaceHeroSlide(slide._id)).unwrap();
      showToast('Slide deleted');
    } catch (msg) { showToast(msg || 'Delete failed', 'error'); }
  };

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest"><span className="text-[#E8194E]">Marketplace</span><span className="text-neutral-300">·</span><span className="text-neutral-500">Hero Carousel</span></p>
            <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight text-neutral-900">Hero Slides</h1>
            <p className="mt-0.5 max-w-2xl text-[13px] text-neutral-500">The rotating banner at the very top of the marketplace — background image, title, and description per slide. Use the arrows to reorder.</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2.5">
            <GradientButton icon={Plus} onClick={() => setForm({ open: true, slide: null })}>Create Slide</GradientButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Total Slides" value={stats.total} icon={Layers} tone="pink" foot="in the carousel" />
          <StatCard label="Active" value={stats.active} icon={CheckCircle2} tone="purple" foot="shown on the marketplace" />
        </div>

        <div className="flex items-center justify-end">
          <RefreshButton onClick={load} spinning={status === 'loading'} />
        </div>

        {status === 'loading' && !items.length ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200/70 bg-white py-16"><div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" /><p className="mt-3 text-sm text-neutral-400">Loading slides…</p></div>
        ) : !sorted.length ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200/70 bg-white py-16">
            <Images className="h-8 w-8 text-neutral-200" />
            <p className="text-sm font-medium text-neutral-500">{error ? `Error: ${error}` : 'No hero slides yet — the marketplace shows a default placeholder'}</p>
            <button type="button" onClick={() => setForm({ open: true, slide: null })} className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#C81345] hover:underline"><Plus className="h-3.5 w-3.5" /> Create a slide</button>
          </div>
        ) : (
          <div className="space-y-3">
            {sorted.map((s, idx) => (
              <div key={s._id} className={clsx('flex items-center gap-3 overflow-hidden rounded-2xl border bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]', !s.isActive && 'opacity-60')}>
                <div className="flex flex-shrink-0 flex-col gap-0.5">
                  <button type="button" disabled={idx === 0 || moving} onClick={() => move(s, -1)} className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                  <button type="button" disabled={idx === sorted.length - 1 || moving} onClick={() => move(s, 1)} className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                </div>
                <div className="h-16 w-28 flex-shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  {s.image?.fileUrl ? <img src={s.image.fileUrl} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-neutral-300"><Images className="h-5 w-5" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-neutral-900">{s.title}</p>
                  <p className="truncate text-[11.5px] text-neutral-500">{s.description || <span className="italic text-neutral-300">No description</span>}</p>
                  <p className="mt-0.5 text-[10.5px] text-neutral-400">Slide {idx + 1} of {sorted.length} · {s.updatedAt ? formatDate(s.updatedAt) : '—'}</p>
                </div>
                <div className="flex flex-shrink-0 items-center gap-1">
                  <button type="button" onClick={() => toggleActive(s)} className={clsx('rounded-full px-2 py-1 text-[10.5px] font-bold', s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-200/70 text-neutral-600')}>{s.isActive ? 'Active' : 'Inactive'}</button>
                  <button type="button" onClick={() => setForm({ open: true, slide: s })} className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"><PenLine className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => setConfirm(s)} className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SlideFormModal open={form.open} slide={form.slide} onClose={() => setForm({ open: false, slide: null })} onSaved={showToast} />
      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runDelete}
        title="Delete slide"
        description={confirm ? `"${confirm.title}" will be removed from the carousel immediately.` : ''}
        confirmText="Delete"
        confirmVariant="danger"
      />
      {toast && <div className={clsx('fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-soft', toast.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>{toast.message}</div>}
    </>
  );
};

export default MarketplaceHeroSlides;
