import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  Upload,
  Link2,
  Trash2,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Check,
  X,
  Pause,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  Info,
} from 'lucide-react';
import { AnimatePresence, m } from 'framer-motion';
import {
  getAdminGallery,
  uploadGalleryImage,
  updateGalleryImage,
  reorderGalleryImages,
  deleteGalleryImage,
  type AdminGalleryImage,
  type GallerySection,
} from '../../services/adminApi';

import heroImg1 from '../../assets/hero/classroom-training.webp';
import heroImg2 from '../../assets/hero/kailash-college-training.webp';
import heroImg3 from '../../assets/hero/mou-signing-ceremony.webp';
import heroImg4 from '../../assets/hero/sri-kailash-recruitment-batch.webp';
import heroImg5 from '../../assets/hero/institutional-seminar-hall.webp';

const DEFAULT_FALLBACK_SLIDES = [
  { src: heroImg1, alt: 'Classroom practical technical training workshop with students on laptops' },
  { src: heroImg2, alt: 'Kailash College student cohort with Aadhira training instructors' },
  { src: heroImg3, alt: 'Institutional partnership MoU signing ceremony with collegiate leadership' },
  { src: heroImg4, alt: 'Campus placement and recruitment drive batch at Sri Kailash College' },
  { src: heroImg5, alt: 'Student assembly and placement orientation session in college auditorium' },
];

const formatBytes = (bytes?: number | null): string => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Compresses large uploaded images client-side (max 1400px wide, WebP quality 0.82)
 * so they upload fast and stay lightweight in PostgreSQL on Vercel serverless.
 */
async function compressImageForUpload(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  if (file.size <= 250 * 1024 && file.type === 'image/webp') return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxWidth = 1400;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.round(img.width * scale);
      const targetH = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'slide';
          resolve(new File([blob], `${baseName}.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export const AdminDisplayGallery: React.FC = () => {
  const [activeSection, setActiveSection] = useState<GallerySection>('hero');
  const [images, setImages] = useState<AdminGalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isMou = activeSection === 'mou';
  const isAbout = activeSection === 'about';
  const isGridSection = isMou || isAbout;
  const sectionLabel = isAbout
    ? 'Collaborations & Training'
    : isMou
    ? 'MoU Sign Ups'
    : 'Hero Slideshow';

  // Add Slide Composer state
  const [showComposer, setShowComposer] = useState(false);
  const [sourceMode, setSourceMode] = useState<'upload' | 'url'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [altInput, setAltInput] = useState('');
  const [activeInput, setActiveInput] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Inline Edit & Delete state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);

  // Live Preview Stage state
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewPlaying, setPreviewPlaying] = useState(true);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const fetchGallery = useCallback(async (section: GallerySection) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminGallery(section);
      setImages(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load display gallery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGallery(activeSection);
  }, [activeSection, fetchGallery]);

  // Clean up object URLs on unmount or change
  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const activeCustomSlides = images.filter((img) => img.is_active);
  const usingCustomSlides = activeCustomSlides.length > 0;
  const previewSlides = usingCustomSlides
    ? activeCustomSlides.map((s) => ({ src: s.src, alt: s.alt_text }))
    : DEFAULT_FALLBACK_SLIDES;

  useEffect(() => {
    if (previewIdx >= previewSlides.length) {
      setPreviewIdx(0);
    }
  }, [previewSlides.length, previewIdx]);

  useEffect(() => {
    if (!previewPlaying || previewSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % previewSlides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [previewPlaying, previewSlides.length]);

  const handleFileChosen = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Choose a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('error', 'File is too large. Keep original images under 15 MB.');
      return;
    }
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));
    if (!altInput.trim()) {
      const cleaned = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      if (cleaned) setAltInput(cleaned);
    }
  };

  const resetComposer = () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(null);
    setFilePreview(null);
    setUrlInput('');
    setTitleInput('');
    setAltInput('');
    setActiveInput(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!altInput.trim()) {
      showToast('error', 'Add short alt text describing the photo.');
      return;
    }
    if (sourceMode === 'upload' && !selectedFile) {
      showToast('error', 'Select an image file to upload.');
      return;
    }
    if (sourceMode === 'url' && !urlInput.trim().match(/^https?:\/\//i)) {
      showToast('error', 'Enter a valid image URL starting with http:// or https://.');
      return;
    }

    try {
      setSubmitting(true);
      let fileToUpload: File | undefined;
      if (sourceMode === 'upload' && selectedFile) {
        fileToUpload = await compressImageForUpload(selectedFile);
      }

      const created = await uploadGalleryImage({
        section: activeSection,
        title: titleInput.trim() || undefined,
        alt_text: altInput.trim(),
        is_active: activeInput,
        file: fileToUpload,
        image_url: sourceMode === 'url' ? urlInput.trim() : undefined,
      });

      setImages((prev) => [...prev, created]);
      resetComposer();
      setShowComposer(false);
      showToast('success', `Photo added to ${sectionLabel}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not add slide.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AdminGalleryImage) => {
    try {
      setBusyId(item.id);
      const updated = await updateGalleryImage(item.id, { is_active: !item.is_active });
      setImages((prev) => prev.map((img) => (img.id === item.id ? updated : img)));
      showToast('success', updated.is_active ? 'Slide is now visible on homepage.' : 'Slide hidden from homepage.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update visibility.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= images.length || reordering) return;

    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);

    const prevSnapshot = images;
    setImages(next);
    setReordering(true);

    try {
      const updated = await reorderGalleryImages(next.map((img) => img.id), activeSection);
      setImages(updated);
    } catch (err) {
      setImages(prevSnapshot);
      showToast('error', err instanceof Error ? err.message : 'Could not save new slide order.');
    } finally {
      setReordering(false);
    }
  };

  const startEdit = (item: AdminGalleryImage) => {
    setEditingId(item.id);
    setEditTitle(item.title || '');
    setEditAlt(item.alt_text);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (id: number) => {
    if (!editAlt.trim()) {
      showToast('error', 'Alt text cannot be empty.');
      return;
    }
    try {
      setSavingEdit(true);
      const updated = await updateGalleryImage(id, {
        title: editTitle.trim(),
        alt_text: editAlt.trim(),
      });
      setImages((prev) => prev.map((img) => (img.id === id ? updated : img)));
      setEditingId(null);
      showToast('success', 'Slide details saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setBusyId(id);
      await deleteGalleryImage(id);
      setImages((prev) => prev.filter((img) => img.id !== id));
      setConfirmDeleteId(null);
      showToast('success', 'Slide deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not delete slide.');
    } finally {
      setBusyId(null);
    }
  };

  const composerPreviewSrc = sourceMode === 'upload' ? filePreview : urlInput.trim() || null;

  const switchSection = (section: GallerySection) => {
    if (section === activeSection) return;
    setActiveSection(section);
    setShowComposer(false);
    resetComposer();
    setEditingId(null);
    setConfirmDeleteId(null);
    setPreviewIdx(0);
  };

  return (
    <div className="space-y-8">
      {/* Gallery Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-neutral pb-4">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-border-neutral shadow-subtle">
          <button
            type="button"
            onClick={() => switchSection('hero')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeSection === 'hero'
                ? 'bg-brand-dark text-white shadow-sm'
                : 'text-muted-text hover:text-on-surface hover:bg-surface-subtle'
            }`}
          >
            Hero Slideshow
          </button>
          <button
            type="button"
            onClick={() => switchSection('mou')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeSection === 'mou'
                ? 'bg-brand-dark text-white shadow-sm'
                : 'text-muted-text hover:text-on-surface hover:bg-surface-subtle'
            }`}
          >
            MoU Sign Ups
          </button>
          <button
            type="button"
            onClick={() => switchSection('about')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeSection === 'about'
                ? 'bg-brand-dark text-white shadow-sm'
                : 'text-muted-text hover:text-on-surface hover:bg-surface-subtle'
            }`}
          >
            Collaborations &amp; Training
          </button>
        </div>
        <p className="text-xs text-muted-text">
          {isAbout
            ? 'Shown in the Collaborations & Training Gallery on the About Us page'
            : isMou
            ? 'Shown in the MoU Sign Ups section below Partners & Recognitions'
            : 'Shown in the floating slideshow on the home page hero'}
        </p>
      </div>

      {/* Inline Status Toast */}
      <AnimatePresence>
        {toast && (
          <m.div
            key="gallery-toast"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-hover text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-brand-dark text-white border-brand-forest'
                : 'bg-rose-700 text-white border-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-brand-leaf-light flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-200 flex-shrink-0" />
            )}
            <span>{toast.message}</span>
          </m.div>
        )}
      </AnimatePresence>

      {/* Top Live Preview Stage */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Live Preview Frame */}
        <div className="lg:col-span-7 bg-white border border-border-neutral rounded-xl p-5 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="font-display font-bold text-base text-on-surface">
                {isAbout
                  ? 'Collaborations & Training preview'
                  : isMou
                  ? 'MoU Sign Ups preview'
                  : 'Homepage preview'}
              </h2>
              <p className="text-xs text-muted-text mt-0.5">
                {usingCustomSlides
                  ? `Showing ${activeCustomSlides.length} visible ${isGridSection ? 'photo' : 'slide'}${activeCustomSlides.length === 1 ? '' : 's'} in exact order.`
                  : 'All items are hidden. Showing fallback photo until at least one item is visible.'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold border bg-surface-leaf text-brand-forest border-brand-leaf/30">
              {previewSlides.length} live
            </span>
          </div>

          {isGridSection ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
              {activeCustomSlides.length > 0 ? (
                activeCustomSlides.map((slide) => (
                  <div
                    key={slide.id}
                    className="rounded-lg overflow-hidden border border-border-neutral bg-surface-subtle"
                  >
                    <div className="aspect-[4/3] overflow-hidden">
                      <img src={slide.src} alt={slide.alt_text} className="w-full h-full object-cover" />
                    </div>
                    {slide.title && (
                      <p className="px-2.5 py-1.5 text-[11px] font-semibold text-on-surface truncate bg-white border-t border-border-neutral/70">
                        {slide.title}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-full py-12 text-center text-xs text-muted-text border border-dashed border-border-neutral rounded-lg">
                  No visible {sectionLabel} photos yet. Add one to display it on the website.
                </div>
              )}
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-border-neutral bg-surface-subtle aspect-[4/3] w-full max-h-[340px]">
            {previewSlides.map((slide, i) => (
              <div
                key={`${slide.src}-${i}`}
                aria-hidden={i !== previewIdx}
                className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-in-out ${
                  i === previewIdx ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}

            {/* Matching Homepage Controls Bar */}
            {previewSlides.length > 1 && (
              <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                <button
                  type="button"
                  onClick={() => setPreviewPlaying((p) => !p)}
                  aria-label={previewPlaying ? 'Pause preview' : 'Play preview'}
                  className="text-white hover:text-brand-leaf-light transition-colors p-0.5"
                >
                  {previewPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                </button>
                <div className="w-px h-3 bg-white/20" />
                <div className="flex items-center gap-1.5">
                  {previewSlides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPreviewIdx(i)}
                      aria-label={`Preview slide ${i + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        i === previewIdx ? 'w-5 bg-white' : 'w-2 bg-white/40 hover:bg-white/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Matching Bottom Overlay Card */}
            <div className="absolute bottom-3 left-3 right-3 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-lg border border-border-neutral shadow-card flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-surface-leaf border border-brand-leaf/30 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-4 h-4 text-brand-leaf" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-brand-leaf leading-tight">
                  Quality Training Programs
                </p>
                <p className="text-xs font-bold text-on-surface truncate">
                  Hands-on workshops, real-world projects &amp; mentorship
                </p>
              </div>
            </div>
          </div>
          )}
        </div>

        {/* Summary & Primary Action Panel */}
        <div className="lg:col-span-5 bg-white border border-border-neutral rounded-xl p-6 shadow-subtle flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h2 className="font-display font-bold text-base text-on-surface">
                {isAbout
                  ? 'Manage Collaborations & Training'
                  : isMou
                  ? 'Manage MoU Sign Ups'
                  : 'Manage hero slideshow'}
              </h2>
              <p className="text-sm text-muted-text mt-1 leading-relaxed">
                {isAbout
                  ? 'Upload photos of college collaborations and conducted training sessions to showcase on the About Us page.'
                  : isMou
                  ? 'Upload MoU signing ceremony photos to showcase institutional partnerships on the home page.'
                  : 'Upload photos or link image URLs to customize the floating slideshow on the home page. Changes go live immediately after saving.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface-subtle border border-border-neutral rounded-lg p-3.5">
                <p className="text-xs text-muted-text font-medium">Visible slides</p>
                <p className="text-2xl font-display font-extrabold text-brand-forest mt-1">
                  {activeCustomSlides.length}
                </p>
              </div>
              <div className="bg-surface-subtle border border-border-neutral rounded-lg p-3.5">
                <p className="text-xs text-muted-text font-medium">Hidden slides</p>
                <p className="text-2xl font-display font-extrabold text-on-surface mt-1">
                  {images.length - activeCustomSlides.length}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-surface-leaf/70 border border-border-neutral text-xs text-on-surface-variant leading-relaxed">
              <Info className="w-4 h-4 text-brand-forest flex-shrink-0 mt-0.5" />
              <span>
                Landscape photos with a <strong>4:3 aspect ratio</strong> look sharpest. Large uploads
                are automatically optimized before saving.
              </span>
            </div>
          </div>

          <div className="pt-5">
            <button
              type="button"
              onClick={() => {
                setShowComposer((prev) => !prev);
                if (showComposer) resetComposer();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-dark hover:bg-brand-darker text-white font-semibold text-sm transition-colors shadow-sm"
            >
              {showComposer ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showComposer ? 'Close form' : 'Add slide'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Add Slide Composer */}
      <AnimatePresence initial={false}>
        {showComposer && (
          <m.section
            key="add-slide-composer"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border border-brand-leaf/40 rounded-xl p-6 shadow-card"
          >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-4 border-b border-border-neutral">
            <div>
              <h3 className="font-display font-bold text-lg text-on-surface">Add a new slide</h3>
              <p className="text-xs text-muted-text mt-0.5">
                Upload from your computer or paste a direct image URL.
              </p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-border-neutral self-start">
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  sourceMode === 'upload'
                    ? 'bg-white text-brand-dark shadow-sm border border-border-neutral'
                    : 'text-muted-text hover:text-on-surface'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Upload file
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('url')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  sourceMode === 'url'
                    ? 'bg-white text-brand-dark shadow-sm border border-border-neutral'
                    : 'text-muted-text hover:text-on-surface'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                Image URL
              </button>
            </div>
          </div>

          <form onSubmit={handleAddSlide} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Source Input & Details */}
            <div className="lg:col-span-7 space-y-4">
              {sourceMode === 'upload' ? (
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1.5">
                    Image file
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleFileChosen(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                      isDragging
                        ? 'border-brand-leaf bg-surface-leaf'
                        : 'border-border-neutral bg-surface-subtle hover:border-brand-leaf/60 hover:bg-surface-leaf/40'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => handleFileChosen(e.target.files?.[0])}
                    />
                    <Upload className="w-7 h-7 text-brand-forest mx-auto mb-2" />
                    {selectedFile ? (
                      <div>
                        <p className="text-sm font-semibold text-on-surface">{selectedFile.name}</p>
                        <p className="text-xs text-muted-text mt-0.5">
                          {formatBytes(selectedFile.size)} · Click to choose another image
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          Drop an image here or click to browse
                        </p>
                        <p className="text-xs text-muted-text mt-1">
                          JPEG, PNG, WebP, or GIF · Optimized automatically for fast loading
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="gallery-url-input" className="block text-xs font-semibold text-on-surface mb-1.5">
                    Direct image URL
                  </label>
                  <input
                    id="gallery-url-input"
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/training-photo.jpg"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border-neutral bg-white text-sm text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:ring-2 focus:ring-brand-leaf/30 focus:border-brand-leaf"
                  />
                </div>
              )}

              <div>
                <label htmlFor="gallery-title-input" className="block text-xs font-semibold text-on-surface mb-1.5">
                  Slide label <span className="font-normal text-muted-text">(optional, for admin reference)</span>
                </label>
                <input
                  id="gallery-title-input"
                  type="text"
                  maxLength={160}
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. Kailash College 2026 Placement Batch"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-neutral bg-white text-sm text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:ring-2 focus:ring-brand-leaf/30 focus:border-brand-leaf"
                />
              </div>

              <div>
                <label htmlFor="gallery-alt-input" className="block text-xs font-semibold text-on-surface mb-1.5">
                  Alt text <span className="text-rose-600">*</span>
                </label>
                <input
                  id="gallery-alt-input"
                  type="text"
                  required
                  maxLength={300}
                  value={altInput}
                  onChange={(e) => setAltInput(e.target.value)}
                  placeholder="Briefly describe what is shown in the photo"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-neutral bg-white text-sm text-on-surface placeholder:text-muted-text/60 focus:outline-none focus:ring-2 focus:ring-brand-leaf/30 focus:border-brand-leaf"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={activeInput}
                  onChange={(e) => setActiveInput(e.target.checked)}
                  className="w-4 h-4 rounded border-border-neutral text-brand-forest focus:ring-brand-leaf"
                />
                <span className="text-sm text-on-surface font-medium">
                  Show on homepage right away
                </span>
              </label>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand-dark hover:bg-brand-darker disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Saving slide…' : 'Save slide'}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    resetComposer();
                    setShowComposer(false);
                  }}
                  className="px-4 py-2.5 rounded-lg border border-border-neutral text-sm font-semibold text-on-surface-variant hover:bg-surface-subtle transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Right: 4:3 Crop Preview */}
            <div className="lg:col-span-5 flex flex-col">
              <span className="text-xs font-semibold text-on-surface mb-1.5">
                4:3 crop preview
              </span>
              <div className="rounded-xl overflow-hidden border border-border-neutral bg-surface-subtle aspect-[4/3] flex items-center justify-center">
                {composerPreviewSrc ? (
                  <img
                    src={composerPreviewSrc}
                    alt={altInput || 'Slide preview'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6 text-muted-text">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">Select an image or paste a URL to preview how it will crop.</p>
                  </div>
                )}
              </div>
            </div>
          </form>
          </m.section>
        )}
      </AnimatePresence>

      {/* Slides List / Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-lg text-on-surface">
              Slide order
            </h2>
            <p className="text-xs text-muted-text mt-0.5">
              Use the arrow buttons on each slide to adjust playback order on the home page.
            </p>
          </div>
          {reordering && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-forest">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Saving order…
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-border-neutral rounded-xl p-12 flex flex-col items-center justify-center text-muted-text">
            <Loader2 className="w-6 h-6 animate-spin text-brand-forest mb-2" />
            <p className="text-sm">Loading gallery slides…</p>
          </div>
        ) : error ? (
          <div className="bg-white border border-rose-200 rounded-xl p-8 text-center">
            <AlertCircle className="w-6 h-6 text-rose-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-on-surface">{error}</p>
            <button
              type="button"
              onClick={() => fetchGallery(activeSection)}
              className="mt-4 px-4 py-2 rounded-lg border border-border-neutral text-xs font-semibold text-on-surface hover:bg-surface-subtle transition-colors"
            >
              Try again
            </button>
          </div>
        ) : images.length === 0 ? (
          <div className="bg-white border border-dashed border-border-neutral rounded-xl p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-surface-leaf border border-brand-leaf/20 flex items-center justify-center mx-auto mb-3">
              <ImageIcon className="w-5 h-5 text-brand-forest" />
            </div>
            <h3 className="font-display font-bold text-base text-on-surface">
              No custom slides yet
            </h3>
            <p className="text-sm text-muted-text max-w-md mx-auto mt-1.5">
              The home page is currently showing the 5 built-in photos. Any slides you add will be
              appended to the slideshow right after them.
            </p>
            <button
              type="button"
              onClick={() => setShowComposer(true)}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-dark hover:bg-brand-darker text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add first slide
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {images.map((item, idx) => {
              const isEditing = editingId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;
              const isBusy = busyId === item.id;

              return (
                <article
                  key={item.id}
                  className={`bg-white border rounded-xl overflow-hidden shadow-subtle flex flex-col transition-all ${
                    item.is_active ? 'border-border-neutral' : 'border-border-neutral/70 opacity-75'
                  }`}
                >
                  {/* 4:3 Slide Thumbnail */}
                  <div className="relative aspect-[4/3] bg-surface-subtle overflow-hidden">
                    <img
                      src={item.src}
                      alt={item.alt_text}
                      className={`w-full h-full object-cover ${!item.is_active ? 'grayscale-[35%]' : ''}`}
                    />
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full bg-brand-dark/90 text-white text-xs font-bold backdrop-blur-sm">
                      {idx + 1}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-sm ${
                        item.is_active
                          ? 'bg-surface-leaf/95 text-brand-forest border border-brand-leaf/30'
                          : 'bg-white/90 text-muted-text border border-border-neutral'
                      }`}
                    >
                      {item.is_active ? 'Visible' : 'Hidden'}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Slide label (optional)"
                          className="w-full px-3 py-1.5 rounded-lg border border-border-neutral text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-leaf/30 focus:border-brand-leaf"
                        />
                        <textarea
                          rows={2}
                          value={editAlt}
                          onChange={(e) => setEditAlt(e.target.value)}
                          placeholder="Alt text (required)"
                          className="w-full px-3 py-1.5 rounded-lg border border-border-neutral text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-leaf/30 focus:border-brand-leaf resize-none"
                        />
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(item.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-dark hover:bg-brand-darker text-white text-xs font-semibold disabled:opacity-60"
                          >
                            {savingEdit ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 rounded-lg border border-border-neutral text-xs font-semibold text-on-surface-variant hover:bg-surface-subtle"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h3 className="text-sm font-bold text-on-surface truncate">
                          {item.title || `Slide ${idx + 1}`}
                        </h3>
                        <p className="text-xs text-muted-text mt-1 line-clamp-2 leading-relaxed">
                          {item.alt_text}
                        </p>
                        <p className="text-[11px] text-muted-text/80 mt-2">
                          {item.source_type === 'url' ? 'External URL' : `Uploaded${item.file_size ? ` · ${formatBytes(item.file_size)}` : ''}`}
                        </p>
                      </div>
                    )}

                    {/* Action Bar */}
                    {isConfirmingDelete ? (
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-neutral">
                        <span className="text-xs font-semibold text-rose-700">Delete this slide?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(item.id)}
                            className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
                          >
                            {isBusy ? 'Deleting…' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-md border border-border-neutral text-xs font-semibold text-on-surface-variant hover:bg-surface-subtle"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-neutral">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0 || reordering}
                            onClick={() => handleMove(idx, -1)}
                            title="Move earlier"
                            aria-label="Move slide earlier"
                            className="p-1.5 rounded-md border border-border-neutral text-on-surface-variant hover:bg-surface-subtle disabled:opacity-35 transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === images.length - 1 || reordering}
                            onClick={() => handleMove(idx, 1)}
                            title="Move later"
                            aria-label="Move slide later"
                            className="p-1.5 rounded-md border border-border-neutral text-on-surface-variant hover:bg-surface-subtle disabled:opacity-35 transition-colors"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(item)}
                            title={item.is_active ? 'Hide slide' : 'Show slide'}
                            aria-label={item.is_active ? 'Hide slide' : 'Show slide'}
                            className="p-1.5 rounded-md border border-border-neutral text-on-surface-variant hover:bg-surface-subtle disabled:opacity-50 transition-colors"
                          >
                            {item.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            title="Edit details"
                            aria-label="Edit slide details"
                            className="p-1.5 rounded-md border border-border-neutral text-on-surface-variant hover:bg-surface-subtle transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(item.id);
                            }}
                            title="Delete slide"
                            aria-label="Delete slide"
                            className="p-1.5 rounded-md border border-border-neutral text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
