import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clsx } from 'clsx';
import {
  Briefcase, ImagePlus, Layers, Loader2, PenLine, Plus, ShoppingBag, Tags, Trash2, X,
} from 'lucide-react';
import { Chip, GradientButton, RefreshButton, SearchInput, StatCard } from '../components/MarketplaceKit.jsx';
import { ConfirmModal } from '../components/Modal.jsx';
import {
  createMarketplaceCategory, deleteMarketplaceCategory, fetchMarketplaceCategories, updateMarketplaceCategory,
  uploadMarketplaceCategoryImage,
} from '../store/marketplaceCategoriesSlice.js';
import { formatDate } from '../utils/helpers.jsx';

// The "Explore By Category" tile on the marketplace home used to just grab
// the first photo off a random listing in that category — inconsistent and
// arbitrary. This is a deliberate per-category tile image instead, so it's
// kept to one fixed size that always looks right in that tile's frame.
const REQUIRED_IMAGE_SIZE = 400;

const EMPTY_FORM = { name: '', type: 'product', icon: '', color: '', isActive: true, image: { fileName: '', fileUrl: '' } };

// Reads a File's actual pixel dimensions before it's ever uploaded.
const readImageDimensions = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { resolve({ width: img.naturalWidth, height: img.naturalHeight, url }); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image file')); };
  img.src = url;
});

const CategoryFormModal = ({ open, category, onClose, onSaved }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');
  const fileInputRef = useRef(null);
  const isEdit = !!category?._id;

  useEffect(() => {
    if (!open) return;
    setError('');
    setImageError('');
    setForm(category
      ? { name: category.name || '', type: category.type || 'product', icon: category.icon || '', color: category.color || '', isActive: category.isActive !== false, image: { fileName: category.image?.fileName || '', fileUrl: category.image?.fileUrl || '' } }
      : EMPTY_FORM);
    setImagePreview(category?.image?.fileUrl || '');
  }, [open, category]);

  if (!open) return null;

  const handleImageFile = async (file) => {
    if (!file) return;
    setImageError('');
    let dims;
    try {
      dims = await readImageDimensions(file);
    } catch (e) {
      setImageError(e.message || 'Could not read that image file');
      return;
    }
    if (dims.width !== REQUIRED_IMAGE_SIZE || dims.height !== REQUIRED_IMAGE_SIZE) {
      URL.revokeObjectURL(dims.url);
      setImageError(`This image is ${dims.width}×${dims.height}px — please upload an image that is exactly ${REQUIRED_IMAGE_SIZE}×${REQUIRED_IMAGE_SIZE}px (square), not resized/cropped from another size.`);
      return;
    }
    setImagePreview(dims.url);
    setImageUploading(true);
    try {
      const result = await dispatch(uploadMarketplaceCategoryImage(file)).unwrap();
      setForm((f) => ({ ...f, image: { fileName: result.fileName, fileUrl: result.fileUrl } }));
    } catch (msg) {
      setImageError(typeof msg === 'string' ? msg : 'Upload failed');
      setImagePreview(category?.image?.fileUrl || '');
    } finally {
      setImageUploading(false);
    }
  };

  const removeImage = () => {
    setForm((f) => ({ ...f, image: { fileName: '', fileUrl: '' } }));
    setImagePreview('');
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true);
    setError('');
    try {
      const body = { name: form.name.trim(), icon: form.icon.trim(), color: form.color.trim(), isActive: form.isActive, image: form.image };
      if (isEdit) {
        await dispatch(updateMarketplaceCategory({ id: category._id, ...body })).unwrap();
      } else {
        await dispatch(createMarketplaceCategory({ ...body, type: form.type })).unwrap();
      }
      onSaved(isEdit ? 'Category updated' : 'Category created');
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
      <form onSubmit={submit} className="relative flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="h-1.5 bg-gradient-to-r from-[#E8194E] to-[#8E35B5]" />
        <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-[19px] font-bold text-neutral-900">
              <PenLine className="h-5 w-5 text-[#C81345]" />{isEdit ? `Edit "${category.name}"` : 'New Category'}
            </h2>
            <p className="text-[12.5px] text-neutral-500">Shown as a filter/browse option in the marketplace.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 pb-5">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-semibold text-rose-700">{error}</div>}

          <div>
            <label className={label}>Category Name <span className="text-rose-500">*</span></label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={60} placeholder="e.g. Fashion, Photography" className={clsx(field, 'font-semibold')} />
          </div>

          <div>
            <label className={label}>Type {isEdit && <span className="font-normal normal-case text-neutral-400">(can't be changed after creation)</span>}</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F1F3FC] p-1">
              {['product', 'service'].map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={isEdit}
                  onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className={clsx('h-9 rounded-md text-[12.5px] font-bold capitalize transition disabled:cursor-not-allowed disabled:opacity-60',
                    form.type === t ? 'bg-white text-[#C81345] shadow-sm' : 'text-neutral-500 hover:text-neutral-800')}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label}>
              Tile Image <span className="font-normal normal-case text-neutral-400">(optional — exactly {REQUIRED_IMAGE_SIZE}×{REQUIRED_IMAGE_SIZE}px, square, PNG or JPG only)</span>
            </label>
            <div className="flex items-center gap-3">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-[#F6F7FD]">
                {imageUploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
                ) : imagePreview ? (
                  <img src={imagePreview} alt="" className="h-full w-full object-contain" />
                ) : (
                  <ImagePlus className="h-6 w-6 text-neutral-300" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={imageUploading} className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-[#E2E5F4] bg-[#F1F3FC] px-3 text-[12.5px] font-semibold text-neutral-800 hover:border-pink-200 hover:bg-white disabled:opacity-60">
                  <ImagePlus className="h-3.5 w-3.5" /> {imagePreview ? 'Replace image' : 'Upload image'}
                </button>
                {imagePreview && (
                  <button type="button" onClick={removeImage} className="self-start text-[11.5px] font-semibold text-neutral-400 hover:text-rose-600">Remove image</button>
                )}
              </div>
            </div>
            {imageError && <p className="mt-1.5 text-[12px] font-semibold text-rose-600">{imageError}</p>}
            <p className="mt-1.5 text-[11.5px] text-neutral-400">Without an image, the tile falls back to a photo from one of this category's own listings.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Icon <span className="font-normal normal-case text-neutral-400">(optional, lucide-react name)</span></label>
              <input value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} placeholder="e.g. Shirt, Cpu" className={field} />
            </div>
            <div>
              <label className={label}>Color <span className="font-normal normal-case text-neutral-400">(optional)</span></label>
              <input value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} placeholder="e.g. text-pink-500" className={field} />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#F6F7FD] px-3.5 py-3">
            <span>
              <span className="block text-[13px] font-bold text-neutral-900">{form.isActive ? 'Active' : 'Inactive'}</span>
              <span className="block text-[11.5px] text-neutral-500">{form.isActive ? 'Visible to sellers and shown in marketplace filters.' : 'Hidden from new listings and filters, but not deleted.'}</span>
            </span>
            <button type="button" role="switch" aria-checked={form.isActive} onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))} className={clsx('relative h-6 w-11 flex-shrink-0 rounded-full transition', form.isActive ? 'bg-[#E8194E]' : 'bg-neutral-300')}>
              <span className={clsx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', form.isActive ? 'left-[22px]' : 'left-0.5')} />
            </button>
          </label>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 px-6 py-4">
          <button type="button" onClick={onClose} className="h-10 rounded-xl border border-neutral-200 px-4 text-[13px] font-semibold text-neutral-800 hover:bg-neutral-50">Cancel</button>
          <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#E8194E] to-[#8E35B5] px-4 text-[13px] font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create category'}</button>
        </div>
      </form>
    </div>
  );
};

const MarketplaceCategories = () => {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((s) => s.marketplaceCategories);
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ open: false, category: null });
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const load = () => dispatch(fetchMarketplaceCategories());
  useEffect(() => { load(); }, [dispatch]);
  const showToast = (message, tone = 'success') => { setToast({ message, tone }); setTimeout(() => setToast(null), 3200); };

  const stats = useMemo(() => ({
    total: items.length,
    products: items.filter((c) => c.type === 'product').length,
    services: items.filter((c) => c.type === 'service').length,
    inactive: items.filter((c) => !c.isActive).length,
  }), [items]);

  const typeTabs = [
    { key: 'all', label: 'All Categories', count: items.length },
    { key: 'product', label: 'Product', count: stats.products },
    { key: 'service', label: 'Service', count: stats.services },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((c) => (typeFilter === 'all' || c.type === typeFilter) && (!q || c.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [items, typeFilter, search]);

  const toggleActive = async (category) => {
    try {
      await dispatch(updateMarketplaceCategory({ id: category._id, isActive: !category.isActive })).unwrap();
      showToast(category.isActive ? 'Category deactivated' : 'Category activated');
    } catch (msg) { showToast(msg || 'Update failed', 'error'); }
  };

  const runDelete = async () => {
    const category = confirm;
    setConfirm(null);
    try {
      const { affected } = await dispatch(deleteMarketplaceCategory(category._id)).unwrap();
      showToast(affected > 0
        ? `Category deleted — ${affected} listing${affected === 1 ? '' : 's'} now uncategorized, owner${affected === 1 ? '' : 's'} notified`
        : 'Category deleted');
    } catch (msg) { showToast(msg || 'Delete failed', 'error'); }
  };

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest"><span className="text-[#E8194E]">Business</span><span className="text-neutral-300">·</span><span className="text-neutral-500">Marketplace Setup</span></p>
            <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight text-neutral-900">Marketplace Categories</h1>
            <p className="mt-0.5 max-w-2xl text-[13px] text-neutral-500">Categories sellers choose from when listing a product or service, and buyers filter by in the marketplace.</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2.5">
            <GradientButton icon={Plus} onClick={() => setForm({ open: true, category: null })}>Create Category</GradientButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total Categories" value={stats.total} icon={Tags} tone="pink" foot="product + service" />
          <StatCard label="Product Categories" value={stats.products} icon={ShoppingBag} tone="purple" foot="shown on Add Product" />
          <StatCard label="Service Categories" value={stats.services} icon={Briefcase} tone="violet" foot="shown on Add Service" />
          <StatCard label="Inactive" value={stats.inactive} icon={Layers} tone="rose" foot={stats.inactive ? 'hidden from sellers' : <Chip tone="emerald">All active</Chip>} />
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {typeTabs.map((t) => (
              <button key={t.key} type="button" onClick={() => setTypeFilter(t.key)} className={clsx('rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition', typeFilter === t.key ? 'bg-gradient-to-r from-[#E8194E] to-[#8E35B5] text-white shadow-[0_6px_14px_-8px_rgba(232,25,78,0.7)]' : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50')}>
                {t.label} ({t.count})
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-neutral-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search category name…" />
          <RefreshButton onClick={load} spinning={status === 'loading'} />
        </div>

        {status === 'loading' && !items.length ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200/70 bg-white py-16"><div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" /><p className="mt-3 text-sm text-neutral-400">Loading categories…</p></div>
        ) : !filtered.length ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-neutral-200/70 bg-white py-16">
            <Tags className="h-8 w-8 text-neutral-200" />
            <p className="text-sm font-medium text-neutral-500">{error ? `Error: ${error}` : 'No categories match these filters'}</p>
            <button type="button" onClick={() => setForm({ open: true, category: null })} className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#C81345] hover:underline"><Plus className="h-3.5 w-3.5" /> Create a category</button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-neutral-200/70 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-neutral-100 bg-neutral-50/60">
                <tr>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700">Tile</th>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700">Name</th>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700">Type</th>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700">Status</th>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700">Updated</th>
                  <th className="px-4 py-3 text-[10.5px] font-bold uppercase tracking-wide text-neutral-700 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((c) => (
                  <tr key={c._id} className="transition hover:bg-neutral-50/60">
                    <td className="px-4 py-3">
                      <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-neutral-200 bg-[#F6F7FD]">
                        {c.image?.fileUrl ? <img src={c.image.fileUrl} alt="" className="h-full w-full object-contain" /> : <ImagePlus className="h-4 w-4 text-neutral-300" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{c.name}</td>
                    <td className="px-4 py-3">
                      <span className={clsx('rounded-md px-1.5 py-0.5 text-[10.5px] font-bold capitalize', c.type === 'product' ? 'bg-purple-100 text-[#8E35B5]' : 'bg-indigo-50 text-indigo-700')}>{c.type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleActive(c)} className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition', c.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-neutral-200/70 text-neutral-600 hover:bg-neutral-300/70')}>
                        <span className={clsx('h-1.5 w-1.5 rounded-full', c.isActive ? 'bg-emerald-500' : 'bg-neutral-400')} />{c.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-neutral-500">{c.updatedAt ? formatDate(c.updatedAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setForm({ open: true, category: c })} className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E5F4] bg-[#F1F3FC] px-2.5 text-[12px] font-semibold text-neutral-800 hover:border-pink-200 hover:bg-white"><PenLine className="h-3.5 w-3.5" /> Edit</button>
                        <button type="button" onClick={() => setConfirm(c)} title="Delete" aria-label="Delete" className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CategoryFormModal open={form.open} category={form.category} onClose={() => setForm({ open: false, category: null })} onSaved={showToast} />
      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runDelete}
        title="Delete category"
        description={confirm ? `"${confirm.name}" will be removed. Any product/service currently using it stays fully listed — it just becomes uncategorized, and the owner gets notified to update it.` : ''}
        confirmText="Delete"
        confirmVariant="danger"
      />
      {toast && <div className={clsx('fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-soft', toast.tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700')}>{toast.message}</div>}
    </>
  );
};

export default MarketplaceCategories;
