"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Gift,
  ImagePlus,
  Link2,
  Loader2,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatPriceAll, getDiscountPercent } from "@/lib/format";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  PRODUCT_SIZES,
  PRODUCT_STATUSES,
  type BundleItem,
  type Product,
  type ProductCategory,
  type ProductSize,
  type ProductStatus,
} from "@/types";

interface PieceFormDrawerProps {
  open: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSaved: (product: Product, mode: "created" | "updated") => void;
}

const DEFAULT_ERAS = ["1980s", "1990s", "2000s", "2010s", "Vintage"];
const BUNDLE_BADGE_PRESETS = ["1 + 1 Free", "2-Piece Set", "Duo Deal"];

function toProductSize(val: string | undefined): ProductSize {
  if (val && PRODUCT_SIZES.includes(val as ProductSize)) {
    return val as ProductSize;
  }
  return "L";
}

export function PieceFormDrawer({
  open,
  editingProduct,
  onClose,
  onSaved,
}: PieceFormDrawerProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ProductCategory>("Jerseys");
  const [size, setSize] = useState<string>("L");
  const [priceAll, setPriceAll] = useState<string>("");
  const [compareAtPriceAll, setCompareAtPriceAll] = useState<string>("");
  const [condition, setCondition] = useState<string>("Excellent");
  const [era, setEra] = useState<string>("1990s");
  const [brand, setBrand] = useState<string>("");
  const [measurements, setMeasurements] = useState<string>("");
  const [status, setStatus] = useState<ProductStatus>("available");
  const [featured, setFeatured] = useState<boolean>(false);

  // 2-Item Bundle / 1+1 Offer state
  const [isBundle, setIsBundle] = useState<boolean>(false);
  const [bundleBadge, setBundleBadge] = useState<string>("1 + 1 Free");
  const [piece1Title, setPiece1Title] = useState<string>("");
  const [piece1Size, setPiece1Size] = useState<ProductSize>("L");
  const [piece1Note, setPiece1Note] = useState<string>("");
  const [piece2Title, setPiece2Title] = useState<string>("");
  const [piece2Size, setPiece2Size] = useState<ProductSize>("L");
  const [piece2Note, setPiece2Note] = useState<string>("Included Free");

  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");

  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    if (editingProduct) {
      setTitle(editingProduct.title);
      setDescription(editingProduct.description || "");
      setCategory(editingProduct.category);
      setSize(editingProduct.size);
      setPriceAll(String(editingProduct.price_all));
      setCompareAtPriceAll(
        editingProduct.compare_at_price_all
          ? String(editingProduct.compare_at_price_all)
          : ""
      );
      setCondition(editingProduct.condition || "Excellent");
      setEra(editingProduct.era || "1990s");
      setBrand(editingProduct.brand || "");
      setMeasurements(editingProduct.measurements || "");
      setStatus(editingProduct.status);
      setFeatured(Boolean(editingProduct.featured));
      setImages(
        Array.isArray(editingProduct.images) ? editingProduct.images : []
      );

      const hasBundle = Boolean(editingProduct.is_bundle);
      setIsBundle(hasBundle);
      setBundleBadge(editingProduct.bundle_badge || "1 + 1 Free");
      const first = editingProduct.bundle_items?.[0];
      const second = editingProduct.bundle_items?.[1];
      setPiece1Title(first?.title || "");
      setPiece1Size(toProductSize(first?.size || editingProduct.size));
      setPiece1Note(first?.note || "");
      setPiece2Title(second?.title || "");
      setPiece2Size(toProductSize(second?.size || editingProduct.size));
      setPiece2Note(second?.note ?? "Included Free");
    } else {
      setTitle("");
      setDescription("");
      setCategory("Jerseys");
      setSize("L");
      setPriceAll("");
      setCompareAtPriceAll("");
      setCondition("Excellent");
      setEra("1990s");
      setBrand("");
      setMeasurements("");
      setStatus("available");
      setFeatured(false);
      setImages([]);

      setIsBundle(false);
      setBundleBadge("1 + 1 Free");
      setPiece1Title("");
      setPiece1Size("L");
      setPiece1Note("");
      setPiece2Title("");
      setPiece2Size("L");
      setPiece2Note("Included Free");
    }

    setImageUrlInput("");
    setUploadError(null);
    setFormError(null);
  }, [open, editingProduct]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, saving, onClose]);

  const discountPreview = useMemo(() => {
    const trimmedCompare = compareAtPriceAll.trim();
    if (!trimmedCompare) {
      return { state: "none" as const };
    }
    const sell = Math.round(Number(priceAll));
    const orig = Math.round(Number(trimmedCompare));
    if (!Number.isFinite(orig) || orig <= 0) {
      return {
        state: "invalid" as const,
        message: "Enter a valid whole number in ALL Lekë.",
      };
    }
    if (!Number.isFinite(sell) || sell < 100) {
      return {
        state: "invalid" as const,
        message: "Enter the selling price first to calculate savings.",
      };
    }
    if (orig <= sell) {
      return {
        state: "invalid" as const,
        message: "Original price must be higher than the selling price.",
      };
    }
    const pct = getDiscountPercent(sell, orig);
    return {
      state: "valid" as const,
      pct: pct ?? 1,
      savings: orig - sell,
    };
  }, [priceAll, compareAtPriceAll]);

  if (!open) return null;

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);

    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          errors.push(data.error || `Could not upload ${file.name}`);
        } else if (data.url) {
          uploadedUrls.push(data.url);
        }
      } catch {
        errors.push(`Network error uploading ${file.name}`);
      }
    }

    if (uploadedUrls.length > 0) {
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 12));
    }
    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    setUploading(false);
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 12) {
      setUploadError("Maximum of 12 photos per piece.");
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput("");
    setUploadError(null);
  }

  function handleRemoveImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function handleMoveImageFirst(index: number) {
    if (index <= 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [selected] = copy.splice(index, 1);
      copy.unshift(selected);
      return copy;
    });
  }

  function handleToggleBundle() {
    setIsBundle((prev) => {
      const next = !prev;
      if (next) {
        if (!bundleBadge.trim()) setBundleBadge("1 + 1 Free");
        if (!piece2Note.trim()) setPiece2Note("Included Free");
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const numericPrice = Math.round(Number(priceAll));
    if (!title.trim() || title.trim().length < 2) {
      setFormError("Please enter a title of at least 2 characters.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 100) {
      setFormError("Please enter a valid selling price in Lekë (at least 100 ALL).");
      return;
    }

    let parsedCompareAt: number | null = null;
    if (compareAtPriceAll.trim()) {
      const numericCompare = Math.round(Number(compareAtPriceAll));
      if (!Number.isFinite(numericCompare) || numericCompare <= numericPrice) {
        setFormError(
          "Original price (before discount) must be higher than the selling price."
        );
        return;
      }
      parsedCompareAt = numericCompare;
    }

    let parsedBundleItems: BundleItem[] | null = null;
    let parsedBundleBadge: string | null = null;

    if (isBundle) {
      const items: BundleItem[] = [];
      if (piece1Title.trim()) {
        items.push({
          title: piece1Title.trim(),
          size: piece1Size,
          note: piece1Note.trim() || undefined,
        });
      }
      if (piece2Title.trim()) {
        items.push({
          title: piece2Title.trim(),
          size: piece2Size,
          note: piece2Note.trim() || undefined,
        });
      }
      if (items.length < 1) {
        setFormError(
          "Please fill in at least Piece 1 title for a 2-Item Bundle / 1 + 1 Offer."
        );
        return;
      }
      parsedBundleItems = items;
      parsedBundleBadge = bundleBadge.trim() || "1 + 1 Free";
    }

    if (images.length === 0) {
      setFormError("Please upload or add at least one product photo.");
      return;
    }

    setSaving(true);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      size: size.trim(),
      price_all: numericPrice,
      compare_at_price_all: parsedCompareAt,
      is_bundle: isBundle,
      bundle_badge: parsedBundleBadge,
      bundle_items: parsedBundleItems,
      condition: condition.trim(),
      era: era.trim() || "1990s",
      brand: brand.trim() || "Archive Vintage",
      measurements: measurements.trim(),
      status,
      featured,
      images,
    };

    try {
      const endpoint = editingProduct
        ? `/api/products/${editingProduct.id}`
        : "/api/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldErrors = data.details
          ? Object.values(data.details as Record<string, string[]>)
              .flat()
              .filter(Boolean)
              .join(" ")
          : "";
        throw new Error(fieldErrors || data.error || "Failed to save piece");
      }

      onSaved(data.product, editingProduct ? "updated" : "created");
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save vintage piece"
      );
    } finally {
      setSaving(false);
    }
  }

  const sizeOptions = PRODUCT_SIZES.includes(
    size as (typeof PRODUCT_SIZES)[number]
  )
    ? PRODUCT_SIZES
    : [...PRODUCT_SIZES, size];

  const conditionOptions = PRODUCT_CONDITIONS.includes(
    condition as (typeof PRODUCT_CONDITIONS)[number]
  )
    ? PRODUCT_CONDITIONS
    : [...PRODUCT_CONDITIONS, condition];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141311]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="piece-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-canvas border-l border-hairline h-full flex flex-col shadow-xl">
        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-4 bg-card border-b border-hairline flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="piece-drawer-title"
              className="font-serif text-2xl font-medium tracking-[-0.02em] text-ink"
            >
              {editingProduct ? "Edit archive piece" : "Add new piece"}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              {editingProduct
                ? `Updating ${editingProduct.slug}`
                : "Publish a curated one-of-one garment or 1+1 duo drop"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close drawer"
            className="p-2 rounded-sm text-ink-muted hover:text-ink hover:bg-surface transition-colors duration-200"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body + Fixed Footer */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
            {/* Non-editable 1-of-1 Quantity Indicator */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-sm bg-surface border border-hairline">
              <span className="text-[13px] font-medium text-ink">
                Inventory quantity
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-sm bg-card border border-hairline text-[13px] font-semibold text-forest tabular-nums">
                Qty: 1 (1-of-1 Vintage Piece)
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-sm bg-status-sold-bg border border-[#E3BCBC] text-status-sold text-sm"
              >
                {formError}
              </div>
            )}

            {/* Photos Uploader */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-ink">
                  Photos ({images.length}/12)
                </label>
                <span className="text-[13px] text-ink-muted">
                  First photo is the storefront cover
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files?.length) {
                    uploadFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-sm border border-dashed px-4 py-5 text-center transition-colors duration-200 ${
                  dragActive
                    ? "border-forest bg-[#E4EDE7]"
                    : "border-hairline bg-card hover:bg-[#EAE5DC]/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      uploadFiles(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />

                <div className="flex flex-col items-center gap-1.5">
                  {uploading ? (
                    <>
                      <Loader2
                        className="w-5 h-5 text-forest animate-spin"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-medium text-ink">
                        Uploading photo...
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload
                        className="w-5 h-5 text-ink-muted"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-medium text-ink">
                        Drop photos here or click to browse
                      </p>
                      <p className="text-[13px] text-ink-muted">
                        JPEG, PNG, WebP, or AVIF up to 8 MB each
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Optional direct image URL */}
              <div className="mt-2.5 flex gap-2">
                <div className="relative flex-1">
                  <Link2
                    className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="Or paste image URL (/images/... or https://...)"
                    aria-label="Image URL"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-sm border border-hairline bg-card text-ink hover:bg-surface transition-colors duration-200 shrink-0"
                >
                  <ImagePlus
                    className="w-4 h-4 text-ink-muted"
                    aria-hidden="true"
                  />
                  <span>Add URL</span>
                </button>
              </div>

              {uploadError && (
                <p className="mt-2 text-[13px] text-status-sold">
                  {uploadError}
                </p>
              )}

              {/* Uploaded Thumbnails */}
              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative aspect-[4/5] rounded-sm overflow-hidden border border-hairline bg-surface"
                    >
                      <img
                        src={url}
                        alt={`Piece photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 text-[13px] leading-none font-medium rounded-sm bg-[#141311]/85 text-card">
                          Cover
                        </span>
                      )}
                      <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveImageFirst(idx)}
                            title="Set as cover photo"
                            aria-label="Set as cover photo"
                            className="p-1 rounded-sm bg-[#FAF8F4]/90 text-ink hover:bg-card transition-colors duration-200"
                          >
                            <ArrowUp
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          title="Remove photo"
                          aria-label="Remove photo"
                          className="p-1 rounded-sm bg-[#FAF8F4]/90 text-status-sold hover:bg-status-sold-bg transition-colors duration-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <label
                htmlFor="piece-title"
                className="block text-sm font-medium text-ink mb-1.5"
              >
                Title
              </label>
              <input
                id="piece-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 90s Patchwork Black Leather Bomber"
                className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
              />
            </div>

            {/* Selling Price + Original Price (Discount) */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="piece-price"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Selling price (ALL Lekë)
                  </label>
                  <input
                    id="piece-price"
                    type="number"
                    required
                    min={100}
                    step={50}
                    value={priceAll}
                    onChange={(e) => setPriceAll(e.target.value)}
                    placeholder="4500"
                    className="w-full px-3.5 py-2 text-sm tabular-nums rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                  />
                </div>

                <div>
                  <label
                    htmlFor="piece-compare-price"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Original price / before discount
                  </label>
                  <input
                    id="piece-compare-price"
                    type="number"
                    min={0}
                    step={50}
                    value={compareAtPriceAll}
                    onChange={(e) => setCompareAtPriceAll(e.target.value)}
                    placeholder="Optional (e.g. 6000)"
                    className="w-full px-3.5 py-2 text-sm tabular-nums rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                  />
                </div>
              </div>

              {discountPreview.state === "valid" && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-status-sold-bg border border-[#E3BCBC] text-[13px] font-medium text-status-sold tabular-nums">
                  <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    -{discountPreview.pct}% OFF · Saves{" "}
                    {formatPriceAll(discountPreview.savings)}
                  </span>
                </div>
              )}

              {discountPreview.state === "invalid" && (
                <p className="text-[13px] text-status-sold">
                  {discountPreview.message}
                </p>
              )}
            </div>

            {/* 2-Item Bundle / 1 + 1 Offer Section */}
            <div className="pt-3 border-t border-hairline space-y-3.5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink flex items-center gap-1.5">
                    <Gift
                      className="w-4 h-4 text-forest shrink-0"
                      aria-hidden="true"
                    />
                    <span>2-Item Bundle / 1 + 1 Offer</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-ink-muted">
                    Sold as one unique 1-of-1 drop for one combined selling
                    price.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isBundle}
                  aria-label="Enable 2-Item Bundle or 1 + 1 Offer"
                  onClick={handleToggleBundle}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    isBundle
                      ? "bg-forest border-forest"
                      : "bg-surface border-hairline"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-card shadow-sm transition-transform duration-200 ${
                      isBundle ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {isBundle && (
                <div className="rounded-sm border border-hairline bg-[#EAE5DC]/55 p-4 space-y-4">
                  {/* Offer Badge Label + Presets */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="piece-bundle-badge"
                        className="text-[13px] font-medium text-ink"
                      >
                        Offer label
                      </label>
                      <div
                        role="group"
                        aria-label="Offer label presets"
                        className="inline-flex rounded-sm border border-hairline bg-card divide-x divide-hairline overflow-hidden"
                      >
                        {BUNDLE_BADGE_PRESETS.map((preset) => {
                          const active = bundleBadge.trim() === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setBundleBadge(preset)}
                              className={`px-2.5 py-1 text-[13px] font-medium transition-colors duration-200 ${
                                active
                                  ? "bg-forest text-card"
                                  : "text-ink-muted hover:text-ink hover:bg-surface"
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <input
                      id="piece-bundle-badge"
                      type="text"
                      maxLength={60}
                      value={bundleBadge}
                      onChange={(e) => setBundleBadge(e.target.value)}
                      placeholder="e.g. 1 + 1 Free"
                      className="w-full px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                    />
                  </div>

                  {/* Piece 1 */}
                  <div className="pt-3 border-t border-hairline space-y-2.5">
                    <p className="text-[13px] font-semibold text-ink">
                      Piece 1
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-8">
                        <label htmlFor="bundle-p1-title" className="sr-only">
                          Piece 1 title
                        </label>
                        <input
                          id="bundle-p1-title"
                          type="text"
                          value={piece1Title}
                          onChange={(e) => setPiece1Title(e.target.value)}
                          placeholder="Piece 1 title (e.g. 90s Retro Football Jersey)"
                          className="w-full px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label htmlFor="bundle-p1-size" className="sr-only">
                          Piece 1 size
                        </label>
                        <select
                          id="bundle-p1-size"
                          value={piece1Size}
                          onChange={(e) =>
                            setPiece1Size(e.target.value as ProductSize)
                          }
                          className="w-full px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                        >
                          {PRODUCT_SIZES.map((s) => (
                            <option key={s} value={s}>
                              Size {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={piece1Note}
                      onChange={(e) => setPiece1Note(e.target.value)}
                      placeholder="Optional note (e.g. Main piece)"
                      aria-label="Piece 1 note"
                      className="w-full px-3 py-1.5 text-[13px] rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                    />
                  </div>

                  {/* Piece 2 (Bonus / Free) */}
                  <div className="pt-3 border-t border-hairline space-y-2.5">
                    <p className="text-[13px] font-semibold text-forest">
                      Piece 2 (Bonus / Free)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-8">
                        <label htmlFor="bundle-p2-title" className="sr-only">
                          Piece 2 title
                        </label>
                        <input
                          id="bundle-p2-title"
                          type="text"
                          value={piece2Title}
                          onChange={(e) => setPiece2Title(e.target.value)}
                          placeholder="Piece 2 title (e.g. Y2K Graphic Tee)"
                          className="w-full px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label htmlFor="bundle-p2-size" className="sr-only">
                          Piece 2 size
                        </label>
                        <select
                          id="bundle-p2-size"
                          value={piece2Size}
                          onChange={(e) =>
                            setPiece2Size(e.target.value as ProductSize)
                          }
                          className="w-full px-3 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                        >
                          {PRODUCT_SIZES.map((s) => (
                            <option key={s} value={s}>
                              Size {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={piece2Note}
                      onChange={(e) => setPiece2Note(e.target.value)}
                      placeholder="Included Free"
                      aria-label="Piece 2 note"
                      className="w-full px-3 py-1.5 text-[13px] rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Category + Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
              <div>
                <label
                  htmlFor="piece-category"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Category
                </label>
                <select
                  id="piece-category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label} ({cat.labelSq})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="piece-size"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Size
                </label>
                <select
                  id="piece-size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                >
                  {sizeOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status + Condition */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="piece-status"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Status
                </label>
                <select
                  id="piece-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                >
                  {PRODUCT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="piece-condition"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Condition
                </label>
                <select
                  id="piece-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                >
                  {conditionOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Era + Brand */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="piece-era"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Era
                </label>
                <input
                  id="piece-era"
                  type="text"
                  list="vintage-eras"
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  placeholder="1990s"
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                />
                <datalist id="vintage-eras">
                  {DEFAULT_ERAS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="piece-brand"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Brand
                </label>
                <input
                  id="piece-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Kappa, COPA, Archive Vintage"
                  className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
                />
              </div>
            </div>

            {/* Measurements */}
            <div>
              <label
                htmlFor="piece-measurements"
                className="block text-sm font-medium text-ink mb-1.5"
              >
                Measurements
              </label>
              <input
                id="piece-measurements"
                type="text"
                value={measurements}
                onChange={(e) => setMeasurements(e.target.value)}
                placeholder="Pit to pit: 56 cm · Length: 73 cm"
                className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200"
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="piece-description"
                className="block text-sm font-medium text-ink mb-1.5"
              >
                Description
              </label>
              <textarea
                id="piece-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric weight, patina, fit notes, and provenance..."
                className="w-full px-3.5 py-2 text-sm rounded-sm border border-hairline bg-card text-ink placeholder:text-ink-muted focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-colors duration-200 resize-y"
              />
            </div>

            {/* Featured Switch */}
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-hairline">
              <div>
                <p className="text-sm font-medium text-ink">
                  Feature on storefront homepage
                </p>
                <p className="text-[13px] text-ink-muted">
                  Highlight this piece in the curated picks section
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={featured}
                onClick={() => setFeatured((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                  featured
                    ? "bg-forest border-forest"
                    : "bg-surface border-hairline"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-card shadow-sm transition-transform duration-200 ${
                    featured ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Fixed Footer Actions */}
          <div className="shrink-0 px-5 sm:px-6 py-4 bg-card border-t border-hairline flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface transition-colors duration-200 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-sm bg-forest text-card hover:bg-forest-hover transition-colors duration-200 disabled:opacity-60"
            >
              {saving && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? "Saving..."
                  : editingProduct
                  ? "Save changes"
                  : "Publish piece"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
