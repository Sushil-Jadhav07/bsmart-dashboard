import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clsx } from 'clsx';
import {
  AlertCircle, CheckCircle2, Image as ImageIcon, Layers, Loader2, PenLine, Plus, Rows3, Tag, Trash2, Upload, X,
} from 'lucide-react';
import { GradientButton, RefreshButton, StatCard } from '../components/MarketplaceKit.jsx';
import { ConfirmModal } from '../components/Modal.jsx';
import {
  clearUploadStatus, createMarketplaceBanner, deleteMarketplaceBanner, fetchMarketplaceBanners,
  updateMarketplaceBanner, uploadBannerImage,
} from '../store/marketplacePromoBannersSlice.js';
import { fetchMarketplaceTags } from '../store/marketplaceTagsSlice.js';
import { fetchMarketplaceCategories } from '../store/marketplaceCategoriesSlice.js';
import { formatDate } from '../utils/helpers.jsx';

const EMPTY_FORM = {
  title: '', highlight: '', description: '', ctaText: 'Explore Deals', ctaLink: '',
  backgroundColor: '', theme: 'dark', size: 'small', order: 0, isActive: true,
};

const SWATCHES = ['', '#fa3f5e', '#f472b6', '#60a5fa', '#fbbf24', '#1a1a1a'];

// Mirrors the frontend's chunk-of-4 bento layout: 1st & 4th in a full group
// of 4 render as tall "Hero"/"Side" cards, 2nd & 3rd stack between them.
// `idx` is this banner's 0-based position among all ACTIVE banners sorted
// by order; `totalActive` is how many active banners there are in total.
const slotLabelForIndex = (idx, totalActive) => {
  const pos = idx % 4;
  const groupSize = Math.min(4, totalActive - (idx - pos));
  const labels = groupSize >= 4 ? ['Hero', 'Mid', 'Mid', 'Side']
    : groupSize === 3 ? ['Hero', 'Mid', 'Mid']
    : groupSize === 2 ? ['Left', 'Right']
    : ['Full width'];
  return labels[pos] || '';
};

// Reads an existing ctaLink back into a picker selection so editing a
// banner shows "Tag: 25% off" instead of falling back to raw-URL mode.
// Tag links point at the dedicated Products/Services page (?tags=, plural —
// that page's filter supports multi-select) rather than the old /market?tag=
// single-tag format; both are still recognized here for banners saved before
// this change.
const parseLink = (link) => {
  if (!link) return { mode: 'custom', value: '' };
  const tagsMatch = link.match(/^\/market\/(?:products|services)\?tags=([^&]+)$/);
  if (tagsMatch) return { mode: 'tag', value: decodeURIComponent(tagsMatch[1].split(',')[0]) };
  const tagMatch = link.match(/^\/market\?tag=([^&]+)$/);
  if (tagMatch) return { mode: 'tag', value: decodeURIComponent(tagMatch[1]) };
  const catMatch = link.match(/^\/market\?category=([^&]+)$/);
  if (catMatch) return { mode: 'category', value: decodeURIComponent(catMatch[1]) };
  return { mode: 'custom', value: link };
};

// Same shape as the live frontend's bento layout, scaled down for a
// clickable thumbnail — this is what lets an admin pick a position by
// clicking a picture instead of typing an abstract "order" number.
const PICKER_ROW = 34;
const pickerGroupShape = (count) => {
  if (count >= 4) return { columns: '2fr 1fr 1fr', rows: `repeat(2, ${PICKER_ROW}px)`, areaStr: '"hero mid1 side" "hero mid2 side"', areas: ['hero', 'mid1', 'mid2', 'side'] };
  if (count === 3) return { columns: '2fr 1fr', rows: `repeat(2, ${PICKER_ROW}px)`, areaStr: '"hero mid1" "hero mid2"', areas: ['hero', 'mid1', 'mid2'] };
  if (count === 2) return { columns: '1fr 1fr', rows: `${PICKER_ROW * 2}px`, areaStr: '"a b"', areas: ['a', 'b'] };
  return { columns: '1fr', rows: `${PICKER_ROW * 2}px`, areaStr: '"a"', areas: ['a'] };
};

// `activeOthers` excludes the banner currently being created/edited. A
// single trailing virtual "+ New" slot is always appended so there's
// always somewhere to click even when every existing group is full.
// Clicking an OCCUPIED slot inserts the banner there, shifting that one
// (and everyone after it) down by one spot — handled in the submit handler.
const SlotPicker = ({ activeOthers, selectedIndex, onSelect }) => {
  const slots = [...activeOthers, { _id: '__append__' }];
  const chunks = [];
  for (let i = 0; i < slots.length; i += 4) chunks.push(slots.slice(i, i + 4));

  return (
    <div className="space-y-3">
      {chunks.map((chunk, gi) => {
        const shape = pickerGroupShape(chunk.length);
        return (
          <div key={gi}>
            {chunks.length > 1 && <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-neutral-400">Group {gi + 1}</p>}
            <div className="grid gap-1.5" style={{ gridTemplateColumns: shape.columns, gridTemplateRows: shape.rows, gridTemplateAreas: shape.areaStr }}>
              {chunk.map((slot, i) => {
                const globalIndex = gi * 4 + i;
                const isAppend = slot._id === '__append__';
                const isSelected = globalIndex === selectedIndex;
                return (
                  <button
                    key={slot._id}
                    type="button"
                    onClick={() => onSelect(globalIndex)}
                    style={{ gridArea: shape.areas[i] }}
                    className={clsx(
                      'flex flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1.5 text-center transition',
                      isSelected
                        ? 'border-[#E8194E] bg-[#E8194E]/10'
                        : isAppend
                          ? 'border-dashed border-neutral-300 bg-neutral-50 hover:border-neutral-400'
                          : 'border-neutral-200 bg-white hover:border-neutral-300'
                    )}
                  >
                    {isAppend ? (
                      <>
                        <Plus className="h-3.5 w-3.5 text-neutral-400" />
                        <span className="text-[9.5px] font-bold text-neutral-400">New</span>
                      </>
                    ) : (
                      <span className="line-clamp-2 text-[9.5px] font-semibold leading-tight text-neutral-700">{slot.title}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const BannerFormModal = ({ open, banner, onClose, onSaved }) => {
  const dispatch = useDispatch();
  const { uploadStatus, uploadError, tagOptions, categoryOptions, allBanners } = useSelector((s) => ({
    uploadStatus: s.marketplaceBanners.uploadStatus,
    uploadError: s.marketplaceBanners.uploadError,
    tagOptions: s.marketplaceTags.items,
    categoryOptions: s.marketplaceCategories.items,
    allBanners: s.marketplaceBanners.items,
  }));
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null); // { fileName, fileUrl, preview }
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [linkMode, setLinkMode] = useState('tag'); // 'tag' | 'category' | 'custom'
  const [linkValue, setLinkValue] = useState(''); // selected tag/category name
  const [selectedIndex, setSelectedIndex] = useState(0); // position chosen in the SlotPicker
  const isEdit = !!banner?._id;

  // Every other ACTIVE banner, in display order — this banner (if editing)
  // is excluded since it's the one being placed.
  const activeOthers = useMemo(
    () => allBanners.filter((b) => b.isActive && (!isEdit || b._id !== banner._id)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [allBanners, isEdit, banner]
  );

  useEffect(() => {
    if (!open) return;
    dispatch(fetchMarketplaceTags());
    dispatch(fetchMarketplaceCategories());
    dispatch(fetchMarketplaceBanners());
  }, [open, dispatch]);

  useEffect(() => {
    if (!open) return;
    setError('');
    dispatch(clearUploadStatus());
    if (banner) {
      setForm({
        title: banner.title || '', highlight: banner.highlight || '', description: banner.description || '',
        ctaText: banner.ctaText || 'Explore Deals', ctaLink: banner.ctaLink || '',
        backgroundColor: banner.backgroundColor || '', theme: banner.theme || 'dark',
        size: banner.size || 'small', order: banner.order ?? 0, isActive: banner.isActive !== false,
      });
      setImage(banner.image?.fileUrl ? { fileName: banner.image.fileName, fileUrl: banner.image.fileUrl, preview: banner.image.fileUrl } : null);
      const parsed = parseLink(banner.ctaLink);
      setLinkMode(parsed.mode);
      setLinkValue(parsed.value);
      // Its current rank among all active banners (including itself) is
      // exactly where it lands again once re-inserted into activeOthers.
      const fullActive = allBanners.filter((b) => b.isActive).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const idx = fullActive.findIndex((b) => b._id === banner._id);
      setSelectedIndex(idx >= 0 ? idx : allBanners.filter((b) => b.isActive).length);
    } else {
      setForm(EMPTY_FORM);
      setImage(null);
      setLinkMode('tag');
      setLinkValue('');
      setSelectedIndex(allBanners.filter((b) => b.isActive).length); // default: add at the end
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, banner]);

  // Keep ctaLink in sync with the picker — custom mode edits ctaLink directly
  // instead. A tag link goes to the dedicated Products/Services page (whichever
  // matches the tag's own type) rather than the general /market page, since
  // that's where the multi-select tag filter actually lives.
  useEffect(() => {
    if (linkMode === 'tag' && linkValue) {
      const tagType = tagOptions.find((t) => t.name === linkValue)?.type;
      const path = tagType === 'service' ? '/market/services' : '/market/products';
      setForm((f) => ({ ...f, ctaLink: `${path}?tags=${encodeURIComponent(linkValue)}` }));
    }
    if (linkMode === 'category' && linkValue) setForm((f) => ({ ...f, ctaLink: `/market?category=${encodeURIComponent(linkValue)}` }));
  }, [linkMode, linkValue, tagOptions]);

  const selectLinkMode = (mode) => {
    setLinkMode(mode);
    if (mode === 'custom') return; // leave ctaLink as whatever was last typed/generated
    setLinkValue('');
    setForm((f) => ({ ...f, ctaLink: '' }));
  };

  // selectedIndex directly IS the final position, so the slot label just
  // reads off it — no more simulating/sorting a numeric "order" field.
  const previewSlot = form.isActive ? slotLabelForIndex(selectedIndex, activeOthers.length + 1) : 'Inactive — won’t show on the marketplace';

  if (!open) return null;

  const handleFiles = (files) => {
    const file = Array.from(files).find((f) => f.type.startsWith('image/'));
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setImage({ fileName: '', fileUrl: '', preview });
    dispatch(uploadBannerImage(file)).then((result) => {
      if (uploadBannerImage.fulfilled.match(result)) {
        setImage({ fileName: result.payload.fileName, fileUrl: result.payload.fileUrl, preview });
      }
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.highlight.trim() || !form.ctaLink.trim()) return;
    setBusy(true);
    setError('');
    try {
      // Translate the clicked slot into real order numbers: insert a
      // placeholder for this banner at `selectedIndex`, then renumber
      // everyone 0..n — only the banners whose number actually changed get
      // a follow-up update, so an append-at-the-end never touches anyone else.
      let myOrder = banner?.order ?? 0;
      const reorderOps = [];
      if (form.isActive) {
        const withPlaceholder = [...activeOthers];
        const clamped = Math.max(0, Math.min(selectedIndex, withPlaceholder.length));
        withPlaceholder.splice(clamped, 0, { _id: '__draft__' });
        myOrder = clamped;
        withPlaceholder.forEach((item, idx) => {
          if (item._id === '__draft__') return;
          if ((item.order ?? 0) !== idx) reorderOps.push({ id: item._id, order: idx });
        });
      }

      const body = {
        ...form,
        title: form.title.trim(),
        highlight: form.highlight.trim(),
        description: form.description.trim(),
        ctaText: form.ctaText.trim() || 'Explore Deals',
        ctaLink: form.ctaLink.trim(),
        order: myOrder,
        image: image?.fileUrl ? { fileName: image.fileName, fileUrl: image.fileUrl } : { fileName: '', fileUrl: '' },
      };
      if (isEdit) {
        await dispatch(updateMarketplaceBanner({ id: banner._id, ...body })).unwrap();
      } else {
        await dispatch(createMarketplaceBanner(body)).unwrap();
      }
      if (reorderOps.length) {
        await Promise.all(reorderOps.map((op) => dispatch(updateMarketplaceBanner(op)).unwrap().catch(() => {})));
        dispatch(fetchMarketplaceBanners());
      }
      onSaved(isEdit ? 'Banner updated' : 'Banner created');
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
              <PenLine className="h-5 w-5 text-[#C81345]" />{isEdit ? `Edit "${banner.title}"` : 'New Promo Banner'}
            </h2>
            <p className="text-[12.5px] text-neutral-500">Shown as a promo card at the top of the marketplace.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-5">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{error}</div>}

          <div>
            <label className={label}>Background Image <span className="font-normal normal-case text-neutral-400">(optional — leave blank for a flat-color card)</span></label>
            {image?.preview ? (
              <div className="relative w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                <div className="aspect-[16/9] w-full">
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
                className={clsx('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-7 transition-colors',
                  isDragging ? 'border-[#E8194E] bg-[#E8194E]/5' : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300')}
              >
                <Upload className="h-5 w-5 text-neutral-400" />
                <p className="text-[12.5px] font-semibold text-neutral-600">Drop image here or <span className="text-[#C81345] underline underline-offset-2">browse</span></p>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
              </label>
            )}
            {uploadError && uploadStatus === 'failed' && <p className="mt-1 text-[11px] text-red-500">{uploadError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Title <span className="text-rose-500">*</span></label>
              <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={80} placeholder="e.g. Special Creator offers" className={field} />
            </div>
            <div>
              <label className={label}>Highlight <span className="text-rose-500">*</span> <span className="font-normal normal-case text-neutral-400">(big bold line)</span></label>
              <input required value={form.highlight} onChange={(e) => setForm((f) => ({ ...f, highlight: e.target.value }))} maxLength={60} placeholder="e.g. Extra 25% OFF" className={field} />
            </div>
          </div>

          <div>
            <label className={label}>Description <span className="font-normal normal-case text-neutral-400">(optional)</span></label>
            <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={120} placeholder="e.g. on creator collection" className={field} />
          </div>

          <div>
            <label className={label}>Button Text</label>
            <input value={form.ctaText} onChange={(e) => setForm((f) => ({ ...f, ctaText: e.target.value }))} maxLength={30} placeholder="Explore Deals" className={field} />
          </div>

          <div>
            <label className={label}>Links To <span className="text-rose-500">*</span></label>
            <div className="mb-2 grid grid-cols-3 gap-1 rounded-lg bg-[#F1F3FC] p-1">
              {[
                { key: 'tag', label: 'A Tag' },
                { key: 'category', label: 'A Category' },
                { key: 'custom', label: 'Custom URL' },
              ].map((opt) => (
                <button key={opt.key} type="button" onClick={() => selectLinkMode(opt.key)}
                  className={clsx('h-9 rounded-md text-[12.5px] font-bold transition', linkMode === opt.key ? 'bg-white text-[#C81345] shadow-sm' : 'text-neutral-500 hover:text-neutral-800')}>
                  {opt.label}
                </button>
              ))}
            </div>

            {linkMode === 'tag' && (
              <select required value={linkValue} onChange={(e) => setLinkValue(e.target.value)} className={field}>
                <option value="" disabled>Select a tag…</option>
                {tagOptions.map((t) => (
                  <option key={t._id} value={t.name}>{t.name} · {t.type}</option>
                ))}
              </select>
            )}
            {linkMode === 'category' && (
              <select required value={linkValue} onChange={(e) => setLinkValue(e.target.value)} className={field}>
                <option value="" disabled>Select a category…</option>
                {categoryOptions.map((c) => (
                  <option key={c._id} value={c.name}>{c.name} · {c.type}</option>
                ))}
              </select>
            )}
            {linkMode === 'custom' && (
              <input required value={form.ctaLink} onChange={(e) => setForm((f) => ({ ...f, ctaLink: e.target.value }))} placeholder="/wallet or https://example.com" className={field} />
            )}
            <p className="mt-1.5 text-[11px] text-neutral-400">
              {linkMode === 'tag' && 'Clicking the banner opens the Products or Services page (matching this tag’s type) with this tag pre-selected as an active filter.'}
              {linkMode === 'category' && 'Clicking the banner filters the marketplace to this category.'}
              {linkMode === 'custom' && 'Any internal path (e.g. /wallet) or external URL.'}
              {' '}Generated link: <code className="rounded bg-neutral-100 px-1">{form.ctaLink || '—'}</code>
            </p>
          </div>

          <div>
            <label className={label}>Card Color <span className="font-normal normal-case text-neutral-400">(flat color if no image; tint if there is one)</span></label>
            <div className="flex flex-wrap items-center gap-2">
              {SWATCHES.map((hex) => (
                <button
                  key={hex || 'none'}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, backgroundColor: hex }))}
                  className={clsx('h-8 w-8 rounded-full border-2 transition', form.backgroundColor === hex ? 'border-[#E8194E] scale-110' : 'border-neutral-200')}
                  style={{ background: hex || 'repeating-conic-gradient(#e5e5e5 0% 25%, #fff 0% 50%) 50% / 10px 10px' }}
                  title={hex || 'Default'}
                />
              ))}
              <input value={form.backgroundColor} onChange={(e) => setForm((f) => ({ ...f, backgroundColor: e.target.value }))} placeholder="#fa3f5e" className={clsx(field, 'h-8 max-w-[120px] text-[12px]')} />
            </div>
          </div>

          <div>
            <label className={label}>Text Color</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F3FC] p-1">
              {['dark', 'light'].map((t) => (
                <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, theme: t }))}
                  className={clsx('h-9 rounded-md text-[12.5px] font-bold capitalize transition', form.theme === t ? 'bg-white text-[#C81345] shadow-sm' : 'text-neutral-500 hover:text-neutral-800')}>
                  {t === 'dark' ? 'White' : 'Dark'}
                </button>
              ))}
            </div>
          </div>

          {form.isActive && (
            <div>
              <label className={label}>Position <span className="font-normal normal-case text-neutral-400">(click where it goes — no need to count anything)</span></label>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                <SlotPicker activeOthers={activeOthers} selectedIndex={selectedIndex} onSelect={setSelectedIndex} />
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#F6F7FD] px-3.5 py-2.5">
                <Rows3 className="h-4 w-4 flex-shrink-0 text-[#C81345]" />
                <p className="text-[12.5px] text-neutral-700">
                  This banner will render as <span className="font-bold text-[#C81345]">{previewSlot}</span>. Tall cards are the 1st/4th spot in a group; the 2 short ones stack in between — click an occupied spot to slot in before it.
                </p>
              </div>
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#F6F7FD] px-3.5 py-3">
            <span>
              <span className="block text-[13px] font-bold text-neutral-900">{form.isActive ? 'Active' : 'Inactive'}</span>
              <span className="block text-[11.5px] text-neutral-500">{form.isActive ? 'Shown on the marketplace now.' : 'Hidden from the marketplace, but not deleted.'}</span>
            </span>
            <button type="button" role="switch" aria-checked={form.isActive} onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))} className={clsx('relative h-6 w-11 flex-shrink-0 rounded-full transition', form.isActive ? 'bg-[#E8194E]' : 'bg-neutral-300')}>
              <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', form.isActive ? 'left-[22px]' : 'left-0.5')} />
            </button>
          </label>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 px-6 py-4">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-neutral-200 px-4 text-[13px] font-semibold text-neutral-800 hover:bg-neutral-50">Cancel</button>
          <button type="submit" disabled={busy || uploadStatus === 'loading'} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#E8194E] to-[#8E35B5] px-4 text-[13px] font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create banner'}</button>
        </div>
      </form>
    </div>
  );
};

const BannerPreviewCard = ({ banner }) => {
  const isDark = banner.theme !== 'light';
  const hasImage = !!banner.image?.fileUrl;
  return (
    <div
      className="relative flex h-28 flex-col justify-between overflow-hidden rounded-xl p-3"
      style={{ backgroundColor: banner.backgroundColor || (hasImage ? '#1a1a1a' : '#fa3f5e') }}
    >
      {hasImage && (
        <>
          <img src={banner.image.fileUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className={clsx('absolute inset-0', isDark ? 'bg-black/35' : 'bg-white/20')} />
        </>
      )}
      <div className={clsx('relative z-10', isDark ? 'text-white' : 'text-neutral-900')}>
        <p className="text-[9.5px] font-semibold opacity-90">{banner.title}</p>
        <p className="text-[13px] font-extrabold leading-tight">{banner.highlight}</p>
      </div>
      <span className={clsx('relative z-10 w-fit rounded-full px-2 py-0.5 text-[9.5px] font-bold', isDark ? 'bg-white text-neutral-900' : 'bg-neutral-900 text-white')}>{banner.ctaText}</span>
    </div>
  );
};

const MarketplacePromoBanners = () => {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((s) => s.marketplaceBanners);
  const [form, setForm] = useState({ open: false, banner: null });
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const load = () => dispatch(fetchMarketplaceBanners());
  useEffect(() => { load(); }, [dispatch]);
  const showToast = (message, tone = 'success') => { setToast({ message, tone }); setTimeout(() => setToast(null), 3200); };

  const sorted = useMemo(() => [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [items]);
  const activeSorted = useMemo(() => sorted.filter((b) => b.isActive), [sorted]);

  // Mirrors the frontend's chunk-of-4 bento layout, so the admin can see
  // which visual slot each banner will actually land in.
  const slotLabelFor = (banner) => {
    if (!banner.isActive) return 'Inactive';
    const idx = activeSorted.findIndex((b) => b._id === banner._id);
    return slotLabelForIndex(idx, activeSorted.length);
  };

  const stats = useMemo(() => ({
    total: items.length,
    active: items.filter((b) => b.isActive).length,
    groups: Math.ceil(items.filter((b) => b.isActive).length / 4) || 0,
    withImage: items.filter((b) => b.image?.fileUrl).length,
  }), [items]);

  const toggleActive = async (banner) => {
    try {
      await dispatch(updateMarketplaceBanner({ id: banner._id, isActive: !banner.isActive })).unwrap();
      showToast(banner.isActive ? 'Banner deactivated' : 'Banner activated');
    } catch (msg) { showToast(msg || 'Update failed', 'error'); }
  };

  const runDelete = async () => {
    const banner = confirm;
    setConfirm(null);
    try {
      await dispatch(deleteMarketplaceBanner(banner._id)).unwrap();
      showToast('Banner deleted');
    } catch (msg) { showToast(msg || 'Delete failed', 'error'); }
  };

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest"><span className="text-[#E8194E]">Marketplace</span><span className="text-neutral-300">·</span><span className="text-neutral-500">Promo Banners</span></p>
            <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight text-neutral-900">Promo Banners</h1>
            <p className="mt-0.5 max-w-2xl text-[13px] text-neutral-500">Promo cards shown at the top of the marketplace — e.g. "Extra 25% off", linking to a tag, category, or any page. They display in groups of 4 — just click where a banner goes on a picture of the layout, no numbers involved.</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2.5">
            <GradientButton icon={Plus} onClick={() => setForm({ open: true, banner: null })}>Create Banner</GradientButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Banners" value={stats.total} icon={Layers} tone="pink" foot="all sizes" />
          <StatCard label="Active" value={stats.active} icon={CheckCircle2} tone="purple" foot="shown on marketplace" />
          <StatCard label="Groups of 4" value={stats.groups} icon={Rows3} tone="violet" foot="shown on the marketplace" />
          <StatCard label="With Image" value={stats.withImage} icon={ImageIcon} tone="rose" foot={`${stats.total - stats.withImage} flat-color`} />
        </div>

        <div className="flex items-center justify-end">
          <RefreshButton onClick={load} spinning={status === 'loading'} />
        </div>

        {status === 'loading' && !items.length ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200/70 bg-white py-16"><div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" /><p className="mt-3 text-sm text-neutral-400">Loading banners…</p></div>
        ) : !sorted.length ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200/70 bg-white py-16">
            <Tag className="h-8 w-8 text-neutral-200" />
            <p className="text-sm font-medium text-neutral-500">{error ? `Error: ${error}` : 'No promo banners yet'}</p>
            <button type="button" onClick={() => setForm({ open: true, banner: null })} className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#C81345] hover:underline"><Plus className="h-3.5 w-3.5" /> Create a banner</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((b) => (
              <div key={b._id} className={clsx('overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]', !b.isActive && 'opacity-60')}>
                <div className="p-3">
                  <BannerPreviewCard banner={b} />
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-neutral-100 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-bold text-neutral-900">{b.title}</p>
                    <p className="text-[10.5px] text-neutral-400">{slotLabelFor(b)} · {b.updatedAt ? formatDate(b.updatedAt) : '—'}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => toggleActive(b)} className={clsx('rounded-full px-2 py-1 text-[10.5px] font-bold', b.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-200/70 text-neutral-600')}>{b.isActive ? 'Active' : 'Inactive'}</button>
                    <button type="button" onClick={() => setForm({ open: true, banner: b })} className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100"><PenLine className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => setConfirm(b)} className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BannerFormModal open={form.open} banner={form.banner} onClose={() => setForm({ open: false, banner: null })} onSaved={showToast} />
      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runDelete}
        title="Delete banner"
        description={confirm ? `"${confirm.title}" will be removed from the marketplace immediately.` : ''}
        confirmText="Delete"
        confirmVariant="danger"
      />
      {toast && <div className={clsx('fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-soft', toast.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>{toast.message}</div>}
    </>
  );
};

export default MarketplacePromoBanners;
