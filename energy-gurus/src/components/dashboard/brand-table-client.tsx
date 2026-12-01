"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  ShieldCheck,
  Package,
  Store,
  Users,
  Globe,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Loader2,
  Plus,
  X,
  AlertTriangle,
  Check,
  Wrench,
  Award,
  Share2,
  Upload,
  Image as ImageIcon,
  Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  adminUpdateBrandFull,
  adminUpdateBrandStatusActionDirect,
  deleteBrandAction,
  getBrandFullDetails,
} from "@/lib/actions/admin-brand-actions";
import { adminUpdateBrandStatusAction } from "@/lib/actions/brand";
import { getBrandCompleteness } from "@/lib/utils/completeness";
import { useRouter } from "next/navigation";
import { UploadZone } from "@/components/ui/upload-zone";
import { useR2Upload } from "@/lib/hooks/use-r2-upload";
import { MultiPhotoUpload, SinglePhotoUpload } from "@/components/dashboard/multi-media-upload";
import { SortableHeader, SortDirection } from "@/components/dashboard/sortable-header";

const DEFAULT_CATEGORIES = [
  "Inverters",
  "Solar Panels",
  "Batteries",
  "BESS",
  "EV Chargers",
  "Mounting Structures",
  "Circuit Breakers"
];

export interface BrandListItem {
  id: string;
  userId: string;
  brandName: string;
  slug: string | null;
  tagline: string | null;
  categories: string[] | null;
  countryHead: string | null;
  customerCareHead: string | null;
  logoUrl: string | null;
  about: string | null;
  photos?: string[] | null;
  countryOfOrigin: string | null;
  headquarters: string | null;
  founded: string | null;
  website: string | null;
  warrantyUrl: string | null;
  customerCare: string | null;
  customerCareEmail: string | null;
  headOffice: string | null;
  status: "draft" | "pending_review" | "changes_requested" | "approved" | "live" | null;
  isVerified: boolean | null;
  adminFeedback: string | null;
  createdAt: Date;
  updatedAt: Date;
  distributors: any;
  retailers: any;
  serviceCentres: any;
  certifiedInstallers: any;
  team: any;
  reps: any;
  socialLinks: any;
  userIsActive: boolean | null;
  userEmail: string | null;
  productsCount: number;
}

export function BrandTableClient({ initialBrands }: { initialBrands: BrandListItem[] }) {
  const router = useRouter();
  const [brands, setBrands] = useState<BrandListItem[]>(initialBrands);

  useEffect(() => {
    setBrands(initialBrands);
  }, [initialBrands]);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [completenessFilter, setCompletenessFilter] = useState<"all" | "ready" | "incomplete">("all");
  const [sortKey, setSortKey] = useState<"brand" | "origin" | "products" | "status" | "completeness" | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const handleSort = (key: "brand" | "origin" | "products" | "status" | "completeness") => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const uniqueOrigins = Array.from(
    new Set(brands.map((b) => b.countryOfOrigin?.trim()).filter((v): v is string => Boolean(v)))
  ).sort((a, b) => a.localeCompare(b));

  // View modal state
  const [viewingBrand, setViewingBrand] = useState<any | null>(null);
  const [isViewLoading, setIsViewLoading] = useState(false);

  // Edit modal state
  const [editingBrand, setEditingBrand] = useState<any | null>(null);
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Delete modal state
  const [deletingBrand, setDeletingBrand] = useState<BrandListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit form state
  const { uploadFile, isUploading: isUploadingLogo } = useR2Upload();
  const [editBrandName, setEditBrandName] = useState("");
  const [editTagline, setEditTagline] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [editCountryOfOrigin, setEditCountryOfOrigin] = useState("China");
  const [editHeadquarters, setEditHeadquarters] = useState("");
  const [editFounded, setEditFounded] = useState("");
  const [editWebsite, setEditWebsite] = useState("");
  const [editWarrantyUrl, setEditWarrantyUrl] = useState("");
  const [editCustomerCare, setEditCustomerCare] = useState("");
  const [editCustomerCareEmail, setEditCustomerCareEmail] = useState("");
  const [editCountryHead, setEditCountryHead] = useState("");
  const [editCustomerCareHead, setEditCustomerCareHead] = useState("");
  const [editHeadOffice, setEditHeadOffice] = useState("");
  const [editAbout, setEditAbout] = useState("");
  const [editAdminFeedback, setEditAdminFeedback] = useState("");
  const [editIsVerified, setEditIsVerified] = useState(true);
  const [editStatus, setEditStatus] = useState<"draft" | "pending_review" | "changes_requested" | "approved" | "live">("live");
  const [editCategories, setEditCategories] = useState<string[]>([]);
  const [customCategory, setCustomCategory] = useState("");
  const [editTeam, setEditTeam] = useState<any[]>([]);
  const [editDistributors, setEditDistributors] = useState<any[]>([]);
  const [editRetailers, setEditRetailers] = useState<any[]>([]);
  const [editServiceCentres, setEditServiceCentres] = useState<any[]>([]);
  const [editCertifiedInstallers, setEditCertifiedInstallers] = useState<any[]>([]);
  const [editSocialLinks, setEditSocialLinks] = useState<any[]>([]);
  const [editProducts, setEditProducts] = useState<any[]>([]);

  const handleLogoUpload = async (file: File) => {
    try {
      const res = await uploadFile(file, "brand-logos");
      setEditLogoUrl(res.publicUrl);
      toast.success("Logo uploaded successfully");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload logo");
    }
  };

  const toggleCategory = (cat: string) => {
    setEditCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleAddCustomCategory = () => {
    if (!customCategory.trim()) return;
    if (!editCategories.includes(customCategory.trim())) {
      setEditCategories((prev) => [...prev, customCategory.trim()]);
    }
    setCustomCategory("");
  };

  // Filtering & Sorting
  const filteredBrands = brands
    .filter((b) => {
      const matchesSearch =
        b.brandName.toLowerCase().includes(search.toLowerCase()) ||
        (b.userEmail && b.userEmail.toLowerCase().includes(search.toLowerCase())) ||
        (b.countryOfOrigin && b.countryOfOrigin.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus =
        selectedStatus === "all" ||
        (selectedStatus === "verified" && b.isVerified) ||
        (selectedStatus === "live" && b.status === "live") ||
        (selectedStatus === "approved" && b.status === "approved") ||
        (selectedStatus === "pending" && b.status === "pending_review") ||
        (selectedStatus === "draft" && b.status === "draft");

      const matchesOrigin =
        originFilter === "all" ||
        (b.countryOfOrigin?.trim().toLowerCase() === originFilter.toLowerCase());

      const { score } = getBrandCompleteness(b, b.productsCount || 0);
      const matchesCompleteness =
        completenessFilter === "all"
          ? true
          : completenessFilter === "ready"
          ? score >= 80
          : score < 80;

      return matchesSearch && matchesStatus && matchesOrigin && matchesCompleteness;
    })
    .sort((a, b) => {
      if (!sortKey) return 0;
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "brand":
          return a.brandName.localeCompare(b.brandName) * dir;
        case "origin":
          return (a.countryOfOrigin || "").localeCompare(b.countryOfOrigin || "") * dir;
        case "products":
          return ((a.productsCount || 0) - (b.productsCount || 0)) * dir;
        case "status":
          return (a.status || "").localeCompare(b.status || "") * dir;
        case "completeness": {
          const scoreA = getBrandCompleteness(a, a.productsCount || 0).score;
          const scoreB = getBrandCompleteness(b, b.productsCount || 0).score;
          return (scoreA - scoreB) * dir;
        }
        default:
          return 0;
      }
    });

  const [togglingLiveId, setTogglingLiveId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkPublishing, setIsBulkPublishing] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredBrands.map((b) => b.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : visibleIds);
  };

  const handleBulkPublishLive = async () => {
    const targets = brands.filter((b) => selectedIds.includes(b.id) && b.status !== "live");
    if (targets.length === 0) {
      toast.info("All selected brands are already Live.");
      return;
    }
    setIsBulkPublishing(true);
    try {
      const results = await Promise.all(
        targets.map((b) => adminUpdateBrandStatusAction(b.id, "live"))
      );
      const succeededIds = targets
        .filter((_, idx) => results[idx]?.success)
        .map((b) => b.id);
      if (succeededIds.length > 0) {
        setBrands((prev) =>
          prev.map((item) =>
            succeededIds.includes(item.id)
              ? { ...item, status: "live", isVerified: true }
              : item
          )
        );
        toast.success(`Published ${succeededIds.length} brand(s) Live`);
        setSelectedIds([]);
        router.refresh();
      } else {
        toast.error("Failed to publish selected brands");
      }
    } catch (err: any) {
      toast.error(err?.message || "Bulk publish failed");
    } finally {
      setIsBulkPublishing(false);
    }
  };

  const handleToggleLive = async (b: BrandListItem) => {
    const nextStatus = b.status === "live" ? "approved" : "live";
    setTogglingLiveId(b.id);
    try {
      const res = await adminUpdateBrandStatusAction(b.id, nextStatus);
      if (res.success) {
        setBrands((prev) =>
          prev.map((item) =>
            item.id === b.id ? { ...item, status: nextStatus, isVerified: true } : item
          )
        );
        toast.success(nextStatus === "live" ? `${b.brandName} is now Live on directory` : `${b.brandName} unpublished (kept Approved)`);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to update live status");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update live status");
    } finally {
      setTogglingLiveId(null);
    }
  };

  const handleOpenView = async (b: BrandListItem) => {
    setIsViewLoading(true);
    setViewingBrand(b);
    try {
      const details = await getBrandFullDetails(b.id);
      if (details) {
        setViewingBrand(details);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsViewLoading(false);
    }
  };

  const handleOpenEdit = async (b: BrandListItem) => {
    setIsEditLoading(true);
    try {
      const details = await getBrandFullDetails(b.id);
      const data: any = details || b;
      setEditingBrand(data);
      setEditBrandName(data.brandName || "");
      setEditTagline(data.tagline || "");
      setEditLogoUrl(data.logoUrl || "");
      setEditPhotos(Array.isArray(data.photos) ? data.photos : []);
      setEditCountryOfOrigin(data.countryOfOrigin || "China");
      setEditHeadquarters(data.headquarters || "");
      setEditFounded(data.founded || "");
      setEditWebsite(data.website || "");
      setEditWarrantyUrl(data.warrantyUrl || "");
      setEditCustomerCare(data.customerCare || "");
      setEditCustomerCareEmail(data.customerCareEmail || "");
      setEditCountryHead(data.countryHead || "");
      setEditCustomerCareHead(data.customerCareHead || "");
      setEditHeadOffice(data.headOffice || "");
      setEditAbout(data.about || "");
      setEditAdminFeedback(data.adminFeedback || "");
      setEditIsVerified(!!data.isVerified);
      setEditStatus(data.status || "live");
      setEditCategories(Array.isArray(data.categories) && data.categories.length > 0 ? data.categories : ["Inverters"]);
      setEditTeam(Array.isArray(data.team) ? data.team : Array.isArray(data.reps) ? data.reps : []);
      setEditDistributors(Array.isArray(data.distributors) ? data.distributors : []);
      setEditRetailers(Array.isArray(data.retailers) ? data.retailers : []);
      setEditServiceCentres(Array.isArray(data.serviceCentres) ? data.serviceCentres : []);
      setEditCertifiedInstallers(Array.isArray(data.certifiedInstallers) ? data.certifiedInstallers : []);
      setEditSocialLinks(Array.isArray(data.socialLinks) ? data.socialLinks : []);
      setEditProducts(Array.isArray(data.products) ? data.products : []);
    } catch (err) {
      toast.error("Failed to load brand details for editing");
    } finally {
      setIsEditLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingBrand) return;
    if (!editBrandName.trim()) {
      toast.error("Brand name cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      const res = await adminUpdateBrandFull(editingBrand.id, {
        brandName: editBrandName.trim(),
        tagline: editTagline.trim() || null,
        logoUrl: editLogoUrl || null,
        photos: editPhotos,
        countryOfOrigin: editCountryOfOrigin.trim() || null,
        headquarters: editHeadquarters.trim() || null,
        founded: editFounded.trim() || null,
        website: editWebsite.trim() || null,
        warrantyUrl: editWarrantyUrl.trim() || null,
        customerCare: editCustomerCare.trim() || null,
        customerCareEmail: editCustomerCareEmail.trim() || null,
        countryHead: editCountryHead.trim() || null,
        customerCareHead: editCustomerCareHead.trim() || null,
        headOffice: editHeadOffice.trim() || null,
        about: editAbout.trim() || null,
        adminFeedback: editAdminFeedback.trim() || null,
        isVerified: editIsVerified,
        status: editStatus,
        categories: editCategories,
        team: editTeam,
        distributors: editDistributors,
        retailers: editRetailers,
        serviceCentres: editServiceCentres,
        certifiedInstallers: editCertifiedInstallers,
        socialLinks: editSocialLinks,
        products: editProducts,
      });

      if (res.success) {
        toast.success(res.message);
        setBrands((prev) =>
          prev.map((item) =>
            item.id === editingBrand.id
              ? {
                  ...item,
                  brandName: editBrandName.trim(),
                  tagline: editTagline.trim() || null,
                  logoUrl: editLogoUrl || null,
                  photos: editPhotos,
                  countryOfOrigin: editCountryOfOrigin.trim() || null,
                  isVerified: editIsVerified,
                  status: editStatus,
                  categories: editCategories,
                  productsCount: editProducts.length,
                }
              : item
          )
        );
        setEditingBrand(null);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to update brand");
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingBrand) return;
    setIsDeleting(true);
    try {
      const res = await deleteBrandAction(deletingBrand.id, deletingBrand.userId);
      if (res.success) {
        toast.success(res.message);
        setBrands((prev) => prev.filter((b) => b.id !== deletingBrand.id));
        setDeletingBrand(null);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to delete brand");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete brand");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="space-y-3 bg-white p-4 rounded-2xl border border-line shadow-sm">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-custom absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand name, email, or country..."
              className="pl-10 h-10 rounded-xl bg-slate-50 border-line text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-custom" />
              <select
                value={originFilter}
                onChange={(e) => setOriginFilter(e.target.value)}
                aria-label="Filter by origin"
                className="h-9 text-xs rounded-xl bg-slate-50 border border-line px-3 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-amber/30"
              >
                <option value="all">All Origins</option>
                {uniqueOrigins.map((origin) => (
                  <option key={origin} value={origin}>
                    {origin}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={completenessFilter}
              onChange={(e) => setCompletenessFilter(e.target.value as "all" | "ready" | "incomplete")}
              aria-label="Filter by completeness"
              className="h-9 text-xs rounded-xl bg-slate-50 border border-line px-3 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-amber/30"
            >
              <option value="all">All Completeness</option>
              <option value="ready">Ready (≥ 80%)</option>
              <option value="incomplete">Needs Info (&lt; 80%)</option>
            </select>

            {(search || selectedStatus !== "all" || originFilter !== "all" || completenessFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setSelectedStatus("all");
                  setOriginFilter("all");
                  setCompletenessFilter("all");
                }}
                className="h-9 px-3 text-xs font-bold text-slate-custom hover:text-navy-deep rounded-xl"
              >
                <X className="w-3.5 h-3.5 mr-1" /> Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 pt-1 border-t border-line/50">
          {[
            { label: "All Brands", val: "all" },
            { label: "Verified", val: "verified" },
            { label: "Live", val: "live" },
            { label: "Approved", val: "approved" },
            { label: "In Review", val: "pending" },
            { label: "Drafts", val: "draft" },
          ].map((item) => (
            <button
              key={item.val}
              onClick={() => setSelectedStatus(item.val)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedStatus === item.val
                  ? "bg-amber text-ink shadow-sm"
                  : "bg-slate-100 text-slate-custom hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-amber/10 border border-amber/30 px-4 py-2.5 rounded-2xl">
          <span className="text-xs font-bold text-navy-deep font-ibm-plex-mono">
            {selectedIds.length} brand{selectedIds.length > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkPublishLive}
              disabled={isBulkPublishing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal text-white hover:bg-teal/90 border border-teal transition-all cursor-pointer disabled:opacity-50"
            >
              {isBulkPublishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              Publish Selected Live
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-white text-slate-custom hover:text-navy-deep border border-line transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-line rounded-3xl overflow-hidden shadow-sm">
        {filteredBrands.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Building2 className="w-12 h-12 text-slate-custom/40 mx-auto" />
            <h3 className="font-bold text-base text-ink">No Brands Found</h3>
            <p className="text-xs text-slate-custom">
              {search || selectedStatus !== "all"
                ? "Try adjusting your search criteria."
                : "No brands have been onboarded yet. Use the Onboard New Brand tab to register companies."}
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Data Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-paper/70 border-b border-line text-[11px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">
                    <th className="py-4 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={filteredBrands.length > 0 && filteredBrands.every((b) => selectedIds.includes(b.id))}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible brands"
                        className="h-4 w-4 rounded border-line accent-amber cursor-pointer"
                      />
                    </th>
                    <SortableHeader label="Brand" sortKey="brand" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="py-4 px-3" />
                    <SortableHeader label="Origin / HQ" sortKey="origin" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="py-4 px-3" />
                    <th className="py-4 px-3">Equipment</th>
                    <SortableHeader label="Products" sortKey="products" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} align="right" className="py-4 px-3" />
                    <SortableHeader label="Status" sortKey="status" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="py-4 px-3" />
                    <SortableHeader label="Completeness" sortKey="completeness" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} align="right" className="py-4 px-3" />
                    <th className="py-4 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredBrands.map((b) => {
                    const isLive = b.status === "live";
                    const isApproved = b.status === "approved";
                    const isPending = b.status === "pending_review";
                    const isChangesReq = b.status === "changes_requested";
                    const { score, missing } = getBrandCompleteness(b, b.productsCount || 0);
                    const scoreBadgeClass =
                      score >= 80
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : score >= 50
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-rose-50 text-rose-700 border-rose-200";
                    const barColorClass =
                      score >= 80 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-rose-500";
                    const isSelected = selectedIds.includes(b.id);

                    return (
                      <tr key={b.id} className={`${isSelected ? "bg-amber/5" : ""} hover:bg-paper/40 transition-colors group`}>
                        <td className="py-4 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(b.id)}
                            aria-label={`Select ${b.brandName}`}
                            className="h-4 w-4 rounded border-line accent-amber cursor-pointer"
                          />
                        </td>
                        <td className="py-4 px-3">
                          <div className="flex items-center gap-3.5">
                            <Avatar className="h-11 w-11 rounded-xl border border-line bg-white shadow-xs shrink-0">
                              <AvatarImage src={b.logoUrl || undefined} className="object-contain p-1" />
                              <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-xl text-xs">
                                {b.brandName.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-navy-deep group-hover:text-amber transition-colors">{b.brandName}</span>
                                {isLive && b.isVerified && (
                                  <span title="Live & Verified Brand">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-custom line-clamp-1 font-ibm-plex-mono">
                                {b.tagline || b.userEmail || "Solar Manufacturer"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="p-5 text-xs text-slate-custom font-ibm-plex-mono">
                          <span className="font-semibold text-navy-deep">{b.countryOfOrigin || "China"}</span>
                          {b.headquarters && <p className="text-[11px] text-slate-400 line-clamp-1">{b.headquarters}</p>}
                        </td>

                        <td className="p-5">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {(b.categories || ["Inverters"]).slice(0, 2).map((cat) => (
                              <span
                                key={cat}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-bold font-ibm-plex-mono bg-paper text-slate-700 border border-line/80"
                              >
                                {cat}
                              </span>
                            ))}
                            {(b.categories?.length || 0) > 2 && (
                              <span className="text-[10px] text-slate-400 font-semibold font-ibm-plex-mono">
                                +{(b.categories?.length || 0) - 2}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-3 text-right tabular-nums">
                          <span className="inline-flex items-center justify-end gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold font-ibm-plex-mono bg-amber/10 text-amber-deep border border-amber/20">
                            <Package className="w-3.5 h-3.5 text-amber" /> {b.productsCount || 0} Models
                          </span>
                        </td>

                        <td className="p-5">
                          {isLive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3" /> Live
                            </span>
                          ) : isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-navy-deep/10 text-navy-deep border border-navy-deep/20">
                              <CheckCircle2 className="w-3 h-3" /> Approved
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                              Pending Review
                            </span>
                          ) : isChangesReq ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                              Changes Needed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                              Draft
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-3 text-right tabular-nums">
                          <div
                            className="space-y-1.5 min-w-[100px] ml-auto"
                            title={missing.length > 0 ? `Missing: ${missing.join(", ")}` : "Profile 100% complete"}
                          >
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-[10px] text-slate-400 font-ibm-plex-mono">
                                {missing.length === 0 ? "Complete" : `${missing.length} left`}
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold font-ibm-plex-mono border ${scoreBadgeClass}`}>
                                {score}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${barColorClass}`} style={{ width: `${score}%` }} />
                            </div>
                          </div>
                        </td>

                        <td className="p-5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {!isLive ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={togglingLiveId === b.id}
                                onClick={() => handleToggleLive(b)}
                                title="Publish Live to public directory"
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold gap-1 text-navy-deep hover:text-teal hover:bg-teal/10 transition-colors"
                              >
                                {togglingLiveId === b.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Globe className="w-3.5 h-3.5 text-teal" />
                                )}
                                <span>Go Live</span>
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={togglingLiveId === b.id}
                                onClick={() => handleToggleLive(b)}
                                title="Remove from public directory (keep Approved)"
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold gap-1 text-slate-500 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                              >
                                {togglingLiveId === b.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5 text-amber-deep" />
                                )}
                                <span>Unpublish</span>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenView(b)}
                              title="View Brand Profile"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-navy-deep hover:bg-slate-100 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(b)}
                              title="Edit Profile"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingBrand(b)}
                              title="Delete Brand"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Bento Card View (Adaptive Table-to-Card Stack) */}
            <div className="md:hidden divide-y divide-line/60">
              {filteredBrands.map((b) => {
                const isLive = b.status === "live";
                const isPending = b.status === "pending_review";
                const isChangesReq = b.status === "changes_requested";

                return (
                  <div key={b.id} className="p-4 space-y-3 bg-white hover:bg-paper/30 transition-colors">
                    {/* Top Row: Avatar + Name + Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-10 w-10 border border-line shadow-xs rounded-xl shrink-0">
                          <AvatarImage src={b.logoUrl || undefined} className="object-contain p-1" />
                          <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-xl text-xs">
                            {b.brandName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-navy-deep font-space-grotesk truncate">{b.brandName}</h4>
                          <p className="text-[11px] text-slate-custom font-mono truncate">{b.tagline || b.userEmail || "Solar Manufacturer"}</p>
                        </div>
                      </div>
                      <div>
                        {isLive ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            <Check className="w-3 h-3" /> Live
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                            Pending
                          </span>
                        ) : isChangesReq ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                            Changes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2-Column Metadata Grid */}
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-paper/60 p-2.5 rounded-xl border border-line/60">
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Origin / HQ</span>
                        <span className="font-semibold text-navy-deep truncate block">{b.countryOfOrigin || "Global"}</span>
                        {b.headquarters && <span className="text-[10px] text-slate-500 block truncate">{b.headquarters}</span>}
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Catalog</span>
                        <span className="font-semibold text-navy-deep truncate block">{b.productsCount || 0} Models</span>
                        <span className="text-[10px] text-slate-500 block truncate">{(b.categories || []).join(", ") || "Inverters"}</span>
                      </div>
                    </div>

                    {/* Bottom Row: Actions */}
                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-line/40">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenView(b)}
                        className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-navy-deep hover:bg-slate-100 rounded-lg gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(b)}
                        className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-amber-deep hover:bg-amber/10 rounded-lg gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5 text-amber-600" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingBrand(b)}
                        className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>Delete</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* VIEW BRAND PROFILE DIALOG */}
      <Dialog open={!!viewingBrand} onOpenChange={(open) => !open && setViewingBrand(null)}>
        <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl w-[94vw] max-h-[92vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          {viewingBrand && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-line pb-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 rounded-2xl border border-line bg-white shadow-md shrink-0">
                    <AvatarImage src={viewingBrand.logoUrl || undefined} className="object-contain p-2" />
                    <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-2xl text-lg">
                      {viewingBrand.brandName?.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-ink">{viewingBrand.brandName}</h2>
                      {viewingBrand.isVerified && (
                        <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-custom mt-0.5">{viewingBrand.tagline || "Renewable Energy Manufacturer"}</p>
                  </div>
                </div>

                <Button asChild size="sm" className="rounded-xl font-bold bg-amber text-ink hover:bg-amber/90 gap-1.5 shrink-0">
                  <Link href={`/brands/${viewingBrand.slug || viewingBrand.id}`} target="_blank">
                    <ExternalLink className="w-3.5 h-3.5" /> View Public Page
                  </Link>
                </Button>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 p-4 rounded-2xl border border-line space-y-1">
                  <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Origin & Headquarters</span>
                  <p className="font-semibold text-ink text-sm">{viewingBrand.countryOfOrigin || "China"}</p>
                  <p className="text-slate-custom">{viewingBrand.headquarters || "Global Headquarters"}</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-line space-y-1">
                  <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Account Contact</span>
                  <p className="font-semibold text-ink text-sm">{viewingBrand.userEmail || "No email linked"}</p>
                  <p className="text-slate-custom">{viewingBrand.customerCare || "Customer hotline not specified"}</p>
                </div>

                {viewingBrand.headOffice && (
                  <div className="sm:col-span-2 bg-slate-50 p-4 rounded-2xl border border-line space-y-1">
                    <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Pakistan Head Office</span>
                    <p className="text-ink font-medium">{viewingBrand.headOffice}</p>
                  </div>
                )}

                {viewingBrand.photos && viewingBrand.photos.length > 0 && (
                  <div className="sm:col-span-2 space-y-2 pt-2">
                    <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Brand Showcase Photos</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {viewingBrand.photos.map((pUrl: string, pIdx: number) => (
                        <div key={pIdx} className="aspect-square rounded-xl border border-line overflow-hidden bg-white shadow-xs">
                          <img src={pUrl} alt="Showcase" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {viewingBrand.about && (
                  <div className="sm:col-span-2 bg-slate-50 p-4 rounded-2xl border border-line space-y-1">
                    <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">About Brand</span>
                    <p className="text-ink leading-relaxed whitespace-pre-line">{viewingBrand.about}</p>
                  </div>
                )}
              </div>

              {/* Products preview */}
              {viewingBrand.products && viewingBrand.products.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-amber" /> Cataloged Products ({viewingBrand.products.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {viewingBrand.products.map((p: any) => (
                      <div key={p.id || p.name} className="p-3 bg-white border border-line rounded-xl text-xs space-y-1 shadow-2xs">
                        <p className="font-bold text-ink">{p.name}</p>
                        <p className="text-slate-custom text-[11px]">{p.category} {p.series && `• ${p.series}`}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT BRAND PROFILE DIALOG */}
      <Dialog open={!!editingBrand} onOpenChange={(open) => !open && setEditingBrand(null)}>
        <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl w-[94vw] max-h-[92vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          <DialogHeader className="border-b border-line pb-4">
            <DialogTitle className="text-2xl font-bold text-ink flex items-center gap-2">
              <Pencil className="w-5 h-5 text-amber" /> Edit Brand Profile
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-custom">
              Modify corporate information, equipment categories, brand photos, distributors, and product models.
            </DialogDescription>
          </DialogHeader>

          {editingBrand && (
            <div className="space-y-6 pt-4">
              <Tabs defaultValue="general" className="w-full">
                <TabsList className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto w-full justify-start scrollbar-none mb-6">
                  <TabsTrigger value="general" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 mr-1" /> General Info
                  </TabsTrigger>
                  <TabsTrigger value="photos" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 mr-1" /> Photos ({editPhotos.length})
                  </TabsTrigger>
                  <TabsTrigger value="presence" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 mr-1" /> Support &amp; HQ
                  </TabsTrigger>
                  <TabsTrigger value="team" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 mr-1" /> Team ({editTeam.length})
                  </TabsTrigger>
                  <TabsTrigger value="distributors" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Distributors ({editDistributors.length})
                  </TabsTrigger>
                  <TabsTrigger value="retailers" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5 mr-1" /> Retailers ({editRetailers.length})
                  </TabsTrigger>
                  <TabsTrigger value="centres" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 mr-1" /> Service Centres ({editServiceCentres.length})
                  </TabsTrigger>
                  <TabsTrigger value="installers" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 mr-1" /> Installers ({editCertifiedInstallers.length})
                  </TabsTrigger>
                  <TabsTrigger value="social" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 mr-1" /> Social Links ({editSocialLinks.length})
                  </TabsTrigger>
                  <TabsTrigger value="products" className="rounded-xl text-xs font-bold px-4 py-2 shrink-0 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 mr-1" /> Products ({editProducts.length})
                  </TabsTrigger>
                </TabsList>

                {/* Tab 1: General Info */}
                <TabsContent value="general" className="space-y-6">
                  {/* BRAND LOGO UPLOAD CARD */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-slate-50 border border-line rounded-2xl">
                    <div className="w-16 h-16 rounded-xl border border-line bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                      {editLogoUrl ? (
                        <img src={editLogoUrl} alt="Brand Logo" className="w-full h-full object-contain p-1" />
                      ) : (
                        <Building2 className="w-8 h-8 text-slate-300" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <Label className="text-xs font-bold uppercase text-slate-custom block mb-0.5">Brand Logo</Label>
                      <p className="text-xs text-slate-custom mb-2">High resolution PNG, SVG or JPG format with transparent or white background.</p>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-line bg-white hover:bg-slate-100 text-ink shadow-xs transition-colors">
                          <Upload className="w-3.5 h-3.5 text-amber" />
                          <span>{editLogoUrl ? "Change Logo" : "Upload Logo"}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                toast.loading("Uploading logo...");
                                const res = await uploadFile(file, "brand-logos");
                                setEditLogoUrl(res.publicUrl);
                                toast.dismiss();
                                toast.success("Logo uploaded successfully");
                              } catch (err: any) {
                                toast.dismiss();
                                toast.error(err?.message || "Failed to upload logo");
                              }
                            }}
                          />
                        </label>
                        {editLogoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditLogoUrl("")}
                            className="h-8 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Brand Name *</Label>
                      <Input
                        value={editBrandName}
                        onChange={(e) => setEditBrandName(e.target.value)}
                        className="h-10 rounded-xl bg-slate-50 text-sm font-semibold border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Tagline</Label>
                      <Input
                        value={editTagline}
                        onChange={(e) => setEditTagline(e.target.value)}
                        placeholder="e.g. Empowering Solar Energy"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Country of Origin</Label>
                      <Input
                        value={editCountryOfOrigin}
                        onChange={(e) => setEditCountryOfOrigin(e.target.value)}
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Headquarters</Label>
                      <Input
                        value={editHeadquarters}
                        onChange={(e) => setEditHeadquarters(e.target.value)}
                        placeholder="e.g. Munich, Germany / Shenzhen, China"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Year Founded</Label>
                      <Input
                        value={editFounded}
                        onChange={(e) => setEditFounded(e.target.value)}
                        placeholder="e.g. 2005"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Website</Label>
                      <Input
                        value={editWebsite}
                        onChange={(e) => setEditWebsite(e.target.value)}
                        placeholder="https://brand.com"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Warranty Portal URL</Label>
                      <Input
                        value={editWarrantyUrl}
                        onChange={(e) => setEditWarrantyUrl(e.target.value)}
                        placeholder="https://service.brand.com/warranty"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>
                  </div>

                  {/* Equipment Categories */}
                  <div className="space-y-2 pt-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-custom">
                      Equipment Categories
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {DEFAULT_CATEGORIES.map((cat) => {
                        const active = editCategories.includes(cat);
                        return (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => toggleCategory(cat)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                              active
                                ? "bg-amber text-ink border-amber shadow-xs"
                                : "bg-slate-50 text-slate-custom border-line hover:border-slate-300"
                            }`}
                          >
                            {cat} {active && "✓"}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 max-w-sm pt-1">
                      <Input
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Add other category..."
                        className="h-8 rounded-xl text-xs bg-slate-50 border-line"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddCustomCategory}
                        className="rounded-xl h-8 text-xs font-bold"
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-line flex items-center justify-between">
                      <div>
                        <p className="font-bold text-xs text-ink">Verified Profile Badge</p>
                        <p className="text-[11px] text-slate-custom">Displays green verified badge across directory</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={editIsVerified}
                        onChange={(e) => setEditIsVerified(e.target.checked)}
                        className="w-5 h-5 rounded accent-amber cursor-pointer"
                      />
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl border border-line space-y-1">
                      <Label className="text-xs font-bold text-ink">Profile Publication Status</Label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as any)}
                        className="w-full h-9 rounded-xl bg-white border border-line text-xs font-bold px-2"
                      >
                        <option value="live">Live (Publicly visible)</option>
                        <option value="approved">Approved (Not Yet Public Live)</option>
                        <option value="pending_review">Pending Review</option>
                        <option value="changes_requested">Changes Requested</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <Label className="text-xs font-bold text-slate-custom uppercase">
                      Admin Feedback / Review Notes
                    </Label>
                    <Textarea
                      rows={2}
                      value={editAdminFeedback}
                      onChange={(e) => setEditAdminFeedback(e.target.value)}
                      placeholder="Notes or requested changes shared with the brand in their dashboard..."
                      className="rounded-xl bg-slate-50 text-sm border-line"
                    />
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <Label className="text-xs font-bold text-slate-custom uppercase">About / Company History</Label>
                    <Textarea
                      rows={4}
                      value={editAbout}
                      onChange={(e) => setEditAbout(e.target.value)}
                      className="rounded-xl bg-slate-50 text-sm border-line"
                    />
                  </div>
                </TabsContent>

                {/* Tab 2: Photos & Media */}
                <TabsContent value="photos" className="space-y-4">
                  <MultiPhotoUpload
                    label="Brand Showcase &amp; Gallery Photos"
                    description="Upload high-resolution photos of manufacturing facilities, test laboratories, global offices, or trade expos."
                    urls={editPhotos}
                    onChange={setEditPhotos}
                    folder="brand-gallery"
                  />
                </TabsContent>

                {/* Tab 3: Support & HQ */}
                <TabsContent value="presence" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Customer Care Hotline</Label>
                      <Input
                        value={editCustomerCare}
                        onChange={(e) => setEditCustomerCare(e.target.value)}
                        placeholder="e.g. 0800-SOLAR / +92 42 111 000 111"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Customer Care Email</Label>
                      <Input
                        value={editCustomerCareEmail}
                        onChange={(e) => setEditCustomerCareEmail(e.target.value)}
                        placeholder="service.pk@solarmaker.com"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Country Manager / Head</Label>
                      <Input
                        value={editCountryHead}
                        onChange={(e) => setEditCountryHead(e.target.value)}
                        placeholder="e.g. Engr. Hamza Malik"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Head of Customer Service</Label>
                      <Input
                        value={editCustomerCareHead}
                        onChange={(e) => setEditCustomerCareHead(e.target.value)}
                        placeholder="e.g. Tariq Javed"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-bold text-slate-custom uppercase">Pakistan Head Office Address</Label>
                      <Input
                        value={editHeadOffice}
                        onChange={(e) => setEditHeadOffice(e.target.value)}
                        placeholder="e.g. Suite 402, Al-Tahir Mall, Gulberg III, Lahore, Pakistan"
                        className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 4: Local Team */}
                <TabsContent value="team" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Pakistan Team &amp; Contacts</h4>
                      <p className="text-xs text-slate-custom">Local team members, corporate leads, and key technical representatives.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditTeam([
                          ...editTeam,
                          { name: "", designation: "Regional Sales Lead", email: "", phone: "", linkedIn: "", photoUrl: "" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Member
                    </Button>
                  </div>

                  {editTeam.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No team members added yet. Click &quot;Add Member&quot; above to list key representatives.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editTeam.map((m, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative items-start">
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Member Name *</Label>
                            <Input
                              placeholder="Name *"
                              value={m.name || ""}
                              onChange={(e) => {
                                const updated = [...editTeam];
                                updated[idx].name = e.target.value;
                                setEditTeam(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Designation</Label>
                            <Input
                              placeholder="Designation"
                              value={m.designation || ""}
                              onChange={(e) => {
                                const updated = [...editTeam];
                                updated[idx].designation = e.target.value;
                                setEditTeam(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Photo</Label>
                            <SinglePhotoUpload
                              value={m.photoUrl || m.imageUrl || ""}
                              onChange={(url) => {
                                const updated = [...editTeam];
                                updated[idx].photoUrl = url;
                                updated[idx].imageUrl = url;
                                setEditTeam(updated);
                              }}
                              folder="brand-team"
                              title={m.name || `Team Member #${idx + 1}`}
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Email</Label>
                            <Input
                              placeholder="Email"
                              value={m.email || ""}
                              onChange={(e) => {
                                const updated = [...editTeam];
                                updated[idx].email = e.target.value;
                                setEditTeam(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Phone / WhatsApp</Label>
                            <Input
                              placeholder="Phone / WhatsApp"
                              value={m.phone || ""}
                              onChange={(e) => {
                                const updated = [...editTeam];
                                updated[idx].phone = e.target.value;
                                setEditTeam(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl"
                            />
                          </div>

                          <div className="space-y-1 flex items-end gap-2">
                            <div className="flex-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">LinkedIn URL</Label>
                              <Input
                                placeholder="LinkedIn URL"
                                value={m.linkedIn || ""}
                                onChange={(e) => {
                                  const updated = [...editTeam];
                                  updated[idx].linkedIn = e.target.value;
                                  setEditTeam(updated);
                                }}
                                className="h-9 bg-white text-xs border-line rounded-xl"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditTeam(editTeam.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                              title="Delete member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 5: Distributors */}
                <TabsContent value="distributors" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Authorized Supply Distributors</h4>
                      <p className="text-xs text-slate-custom">National and regional distributor partners.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditDistributors([
                          ...editDistributors,
                          { name: "", city: "", phone: "", contactPerson: "", territory: "All Pakistan", email: "", address: "" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Distributor
                    </Button>
                  </div>

                  {editDistributors.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No distributors added yet. Click &quot;Add Distributor&quot; above to list partners.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editDistributors.map((d, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative">
                          <Input
                            placeholder="Company Name *"
                            value={d.name || ""}
                            onChange={(e) => {
                              const updated = [...editDistributors];
                              updated[idx].name = e.target.value;
                              setEditDistributors(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                          />
                          <Input
                            placeholder="City"
                            value={d.city || ""}
                            onChange={(e) => {
                              const updated = [...editDistributors];
                              updated[idx].city = e.target.value;
                              setEditDistributors(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Phone"
                            value={d.phone || ""}
                            onChange={(e) => {
                              const updated = [...editDistributors];
                              updated[idx].phone = e.target.value;
                              setEditDistributors(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Contact Person"
                            value={d.contactPerson || ""}
                            onChange={(e) => {
                              const updated = [...editDistributors];
                              updated[idx].contactPerson = e.target.value;
                              setEditDistributors(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Territory (e.g. Punjab, Nationwide)"
                            value={d.territory || ""}
                            onChange={(e) => {
                              const updated = [...editDistributors];
                              updated[idx].territory = e.target.value;
                              setEditDistributors(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <div className="flex gap-2 items-center">
                            <Input
                              placeholder="Email"
                              value={d.email || ""}
                              onChange={(e) => {
                                const updated = [...editDistributors];
                                updated[idx].email = e.target.value;
                                setEditDistributors(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditDistributors(editDistributors.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 6: Retailers */}
                <TabsContent value="retailers" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Authorized Retailers &amp; Dealers</h4>
                      <p className="text-xs text-slate-custom">Solar shops, dealers, and local market stockists.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditRetailers([
                          ...editRetailers,
                          { name: "", city: "", address: "", phone: "", whatsapp: "", mapUrl: "" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Retailer
                    </Button>
                  </div>

                  {editRetailers.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No retailers added yet. Click &quot;Add Retailer&quot; above to list local shops.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editRetailers.map((r, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative">
                          <Input
                            placeholder="Shop / Business Name *"
                            value={r.name || ""}
                            onChange={(e) => {
                              const updated = [...editRetailers];
                              updated[idx].name = e.target.value;
                              setEditRetailers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                          />
                          <Input
                            placeholder="City"
                            value={r.city || ""}
                            onChange={(e) => {
                              const updated = [...editRetailers];
                              updated[idx].city = e.target.value;
                              setEditRetailers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Phone"
                            value={r.phone || ""}
                            onChange={(e) => {
                              const updated = [...editRetailers];
                              updated[idx].phone = e.target.value;
                              setEditRetailers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="WhatsApp"
                            value={r.whatsapp || ""}
                            onChange={(e) => {
                              const updated = [...editRetailers];
                              updated[idx].whatsapp = e.target.value;
                              setEditRetailers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Address"
                            value={r.address || ""}
                            onChange={(e) => {
                              const updated = [...editRetailers];
                              updated[idx].address = e.target.value;
                              setEditRetailers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <div className="flex gap-2 items-center">
                            <Input
                              placeholder="Google Maps URL"
                              value={r.mapUrl || ""}
                              onChange={(e) => {
                                const updated = [...editRetailers];
                                updated[idx].mapUrl = e.target.value;
                                setEditRetailers(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditRetailers(editRetailers.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 7: Service Centres */}
                <TabsContent value="centres" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Official Service Centres</h4>
                      <p className="text-xs text-slate-custom">Official service centres, repair labs, and warranty drop-off points.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditServiceCentres([
                          ...editServiceCentres,
                          { name: "", type: "Flagship Service Centre", city: "", address: "", phone: "", hours: "Mon-Sat: 9am-6pm" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Service Centre
                    </Button>
                  </div>

                  {editServiceCentres.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No service centres listed yet. Click &quot;Add Service Centre&quot; above to list locations.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editServiceCentres.map((sc, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 relative">
                          <Input
                            placeholder="Centre Name *"
                            value={sc.name || ""}
                            onChange={(e) => {
                              const updated = [...editServiceCentres];
                              updated[idx].name = e.target.value;
                              setEditServiceCentres(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                          />
                          <select
                            value={sc.type || "Flagship Service Centre"}
                            onChange={(e) => {
                              const updated = [...editServiceCentres];
                              updated[idx].type = e.target.value;
                              setEditServiceCentres(updated);
                            }}
                            className="h-9 bg-white text-xs border border-line rounded-xl px-2.5 font-medium"
                          >
                            <option>Flagship Service Centre</option>
                            <option>Warranty Claim Drop-off Point</option>
                            <option>Authorized Repair Partner</option>
                          </select>
                          <Input
                            placeholder="City"
                            value={sc.city || ""}
                            onChange={(e) => {
                              const updated = [...editServiceCentres];
                              updated[idx].city = e.target.value;
                              setEditServiceCentres(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Address"
                            value={sc.address || ""}
                            onChange={(e) => {
                              const updated = [...editServiceCentres];
                              updated[idx].address = e.target.value;
                              setEditServiceCentres(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <Input
                            placeholder="Phone / Hotline"
                            value={sc.phone || ""}
                            onChange={(e) => {
                              const updated = [...editServiceCentres];
                              updated[idx].phone = e.target.value;
                              setEditServiceCentres(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <div className="flex gap-2 items-center">
                            <Input
                              placeholder="Operating Hours"
                              value={sc.hours || ""}
                              onChange={(e) => {
                                const updated = [...editServiceCentres];
                                updated[idx].hours = e.target.value;
                                setEditServiceCentres(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditServiceCentres(editServiceCentres.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 8: Certified Installers */}
                <TabsContent value="installers" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Certified EPC Installers</h4>
                      <p className="text-xs text-slate-custom">Manufacturer-certified solar installation partners in Pakistan.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditCertifiedInstallers([
                          ...editCertifiedInstallers,
                          { installerName: "", city: "", tier: "Gold", rating: "4.8" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Installer
                    </Button>
                  </div>

                  {editCertifiedInstallers.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No certified installers listed yet. Click &quot;Add Installer&quot; above to list partner EPCs.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editCertifiedInstallers.map((inst, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-4 gap-3 relative items-center">
                          <Input
                            placeholder="EPC Company Name *"
                            value={inst.installerName || inst.name || ""}
                            onChange={(e) => {
                              const updated = [...editCertifiedInstallers];
                              updated[idx].installerName = e.target.value;
                              updated[idx].name = e.target.value;
                              setEditCertifiedInstallers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                          />
                          <Input
                            placeholder="City"
                            value={inst.city || ""}
                            onChange={(e) => {
                              const updated = [...editCertifiedInstallers];
                              updated[idx].city = e.target.value;
                              setEditCertifiedInstallers(updated);
                            }}
                            className="h-9 bg-white text-xs border-line rounded-xl"
                          />
                          <select
                            value={inst.tier || "Gold"}
                            onChange={(e) => {
                              const updated = [...editCertifiedInstallers];
                              updated[idx].tier = e.target.value;
                              setEditCertifiedInstallers(updated);
                            }}
                            className="h-9 bg-white text-xs border border-line rounded-xl px-2.5 font-medium"
                          >
                            <option>Bronze</option>
                            <option>Silver</option>
                            <option>Gold</option>
                            <option>Platinum</option>
                            <option>Diamond</option>
                          </select>
                          <div className="flex gap-2 items-center">
                            <Input
                              placeholder="Rating (e.g. 4.8)"
                              value={inst.rating || ""}
                              onChange={(e) => {
                                const updated = [...editCertifiedInstallers];
                                updated[idx].rating = e.target.value;
                                setEditCertifiedInstallers(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditCertifiedInstallers(editCertifiedInstallers.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 9: Social Links */}
                <TabsContent value="social" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Connected Social Presence</h4>
                      <p className="text-xs text-slate-custom">Official social channels and brand communities.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditSocialLinks([
                          ...editSocialLinks,
                          { platform: "LinkedIn", url: "" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Social Link
                    </Button>
                  </div>

                  {editSocialLinks.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No social links added yet. Click &quot;Add Social Link&quot; above to connect channels.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editSocialLinks.map((s, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-3 gap-3 relative items-center">
                          <select
                            value={s.platform || "LinkedIn"}
                            onChange={(e) => {
                              const updated = [...editSocialLinks];
                              updated[idx].platform = e.target.value;
                              setEditSocialLinks(updated);
                            }}
                            className="h-9 bg-white text-xs border border-line rounded-xl px-2.5 font-medium"
                          >
                            <option>LinkedIn</option>
                            <option>Facebook</option>
                            <option>Twitter</option>
                            <option>YouTube</option>
                            <option>Instagram</option>
                            <option>TikTok</option>
                            <option>Website</option>
                          </select>
                          <div className="flex gap-2 items-center sm:col-span-2">
                            <Input
                              placeholder="https://..."
                              value={s.url || ""}
                              onChange={(e) => {
                                const updated = [...editSocialLinks];
                                updated[idx].url = e.target.value;
                                setEditSocialLinks(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl flex-1"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditSocialLinks(editSocialLinks.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-xl shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Tab 10: Products */}
                <TabsContent value="products" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Cataloged Equipment Models</h4>
                      <p className="text-xs text-slate-custom">Solar inverters, solar panels, batteries, and accessories manufactured by this brand.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditProducts([
                          ...editProducts,
                          { name: "", category: "Inverters", series: "", description: "", imageUrl: "" }
                        ])
                      }
                      className="rounded-xl h-9 text-xs font-bold gap-1.5 border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Model
                    </Button>
                  </div>

                  {editProducts.length === 0 ? (
                    <p className="text-xs text-slate-custom italic text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-line">
                      No models cataloged yet. Click &quot;Add Model&quot; above to list products.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editProducts.map((p, idx) => (
                        <div key={idx} className="p-4 bg-slate-50/70 rounded-2xl border border-line grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 relative items-start">
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Model Name *</Label>
                            <Input
                              placeholder="Model Name *"
                              value={p.name}
                              onChange={(e) => {
                                const updated = [...editProducts];
                                updated[idx].name = e.target.value;
                                setEditProducts(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl font-bold"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Category</Label>
                            <Input
                              placeholder="Category (e.g. Inverters)"
                              value={p.category || "Inverters"}
                              onChange={(e) => {
                                const updated = [...editProducts];
                                updated[idx].category = e.target.value;
                                setEditProducts(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Series / Type</Label>
                            <Input
                              placeholder="Series (e.g. Commercial Hybrid)"
                              value={p.series || ""}
                              onChange={(e) => {
                                const updated = [...editProducts];
                                updated[idx].series = e.target.value;
                                setEditProducts(updated);
                              }}
                              className="h-9 bg-white text-xs border-line rounded-xl"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Product Image</Label>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditProducts(editProducts.filter((_, i) => i !== idx))}
                                className="h-6 w-6 p-0 text-rose-600 hover:bg-rose-50 rounded-lg"
                                title="Remove model"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                            <SinglePhotoUpload
                              value={p.imageUrl || ""}
                              onChange={(url) => {
                                const updated = [...editProducts];
                                updated[idx].imageUrl = url;
                                setEditProducts(updated);
                              }}
                              folder="product-images"
                              title={p.name || `Model #${idx + 1}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <DialogFooter className="border-t border-line pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setEditingBrand(null)} className="rounded-xl font-bold">
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEdit}
                  disabled={isSaving}
                  className="bg-amber text-ink hover:bg-amber/90 rounded-xl font-bold shadow-md shadow-amber/20"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Save Changes
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={!!deletingBrand} onOpenChange={(open) => !open && setDeletingBrand(null)}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Delete Brand Profile?</h3>
              <p className="text-xs text-slate-custom mt-1 leading-relaxed">
                Are you sure you want to delete <strong>{deletingBrand?.brandName}</strong>? All associated products, cataloged datasheets, and user login credentials will be removed.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setDeletingBrand(null)}
                disabled={isDeleting}
                className="rounded-xl font-bold flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="rounded-xl font-bold flex-1"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Yes, Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
