"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Award,
  Users,
  FolderGit2,
  Star,
  FileText,
  CheckCircle2,
  ExternalLink,
  Search,
  Filter,
  Loader2,
  Globe,
  Calendar,
  AlertCircle,
  Maximize2,
  Minimize2,
  Plus,
  X,
  Upload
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
import { MultiPhotoUpload, MultiDocumentUpload, SinglePhotoUpload, ImageLightboxModal, LightboxState } from "@/components/dashboard/multi-media-upload";
import { MultiCitySelect } from "@/components/dashboard/multi-city-select";
import { ProjectMediaUpload } from "@/components/dashboard/project-media-upload";
import { TierSelectorCard } from "@/components/dashboard/tier-selector-card";
import { useR2Upload } from "@/lib/hooks/use-r2-upload";
import { LocationPickerModal } from "@/components/shared/LocationPickerModal";
import { ServiceAreasInput } from "@/components/shared/ServiceAreasInput";
import { SortableHeader, SortDirection } from "@/components/dashboard/sortable-header";
import {
  getEpcFullDetails,
  adminUpdateEpcInstaller,
  adminUpdateEpcStatusAction,
  deleteEpcInstallerAction,
} from "@/lib/actions/admin-epc-actions";
import { getEpcCompleteness } from "@/lib/utils/completeness";

type EpcListItem = {
  id: string;
  userId: string;
  companyName: string;
  ceoName: string | null;
  email: string | null;
  contactNo: string | null;
  address: string | null;
  area: string | null;
  city: string | null;
  country: string | null;
  serviceAreas?: string[] | null;
  website: string | null;
  logoUrl: string | null;
  tier: string | null;
  isVerified: boolean | null;
  yearsInBusiness: number | null;
  regNumber: string | null;
  sectors: string[] | null;
  certifications: string[] | null;
  solarBrands: string[] | null;
  inverterBrands: string[] | null;
  batteryBrands: string[] | null;
  about: string | null;
  team: any;
  licenceDocuments: any;
  certificationsList?: any[];
  photos?: string[] | null;
  solarCertDocuments?: string[] | null;
  inverterCertDocuments?: string[] | null;
  batteryCertDocuments?: string[] | null;
  status?: string | null;
  socialLinks?: any;
  officesCount?: number;
  projectsCount?: number;
  createdAt: Date;
  userIsActive: boolean | null;
  userEmail: string | null;
};

type TeamMemberInput = {
  name: string;
  designation: string;
  linkedIn: string;
  imageUrl: string;
};

type OfficeInput = {
  officeNumber?: string;
  address?: string;
  block?: string;
  area?: string;
  city?: string;
  country?: string;
  coordinates?: string;
};

type ProjectInput = {
  name?: string;
  entryType?: string;
  customerName?: string;
  companyName?: string;
  installationDate?: string;
  city?: string;
  cities?: string[];
  country?: string;
  segmentType?: string[];
  systemSize?: string;
  systemType?: string;
  inverterModel?: string;
  batteryModel?: string;
  solarPanelModel?: string;
  description?: string;
  youtubeUrl?: string;
  images?: string[];
  videos?: string[];
};

export function EpcTableClient({ initialEpcs }: { initialEpcs: EpcListItem[] }) {
  const router = useRouter();
  const [epcs, setEpcs] = useState<EpcListItem[]>(initialEpcs);

  useEffect(() => {
    setEpcs(initialEpcs);
  }, [initialEpcs]);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [verifiedFilter, setVerifiedFilter] = useState<string>("all");
  const [completenessFilter, setCompletenessFilter] = useState<"all" | "ready" | "incomplete">("all");
  const [sortKey, setSortKey] = useState<"company" | "location" | "tier" | "status" | "completeness" | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const handleSort = (key: "company" | "location" | "tier" | "status" | "completeness") => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  // View state
  const [viewEpcId, setViewEpcId] = useState<string | null>(null);
  const [viewData, setViewData] = useState<any>(null);
  const [isLoadingView, setIsLoadingView] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Edit state
  const [editEpc, setEditEpc] = useState<EpcListItem | null>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const { uploadFile } = useR2Upload();
  const [editTeam, setEditTeam] = useState<TeamMemberInput[]>([]);
  const [editOffices, setEditOffices] = useState<OfficeInput[]>([]);
  const [editProjects, setEditProjects] = useState<ProjectInput[]>([]);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [mapPickerTarget, setMapPickerTarget] = useState<{
    type: "main" | "office";
    index?: number;
    coordinates: string;
    city?: string;
    label?: string;
  } | null>(null);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<EpcListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingLiveId, setTogglingLiveId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredEpcs.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredEpcs.map((e) => e.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkGoLive = async () => {
    if (selectedIds.length === 0) return;
    setIsBulkUpdating(true);
    try {
      await Promise.all(selectedIds.map((id) => adminUpdateEpcStatusAction(id, "live")));
      setEpcs((prev) =>
        prev.map((item) =>
          selectedIds.includes(item.id) ? { ...item, status: "live", isVerified: true } : item
        )
      );
      toast.success(`Published ${selectedIds.length} EPC installer(s) live`);
      setSelectedIds([]);
      router.refresh();
    } catch {
      toast.error("Failed to publish selected EPCs");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleToggleLive = async (epc: EpcListItem) => {
    const nextStatus = epc.status === "live" ? "approved" : "live";
    setTogglingLiveId(epc.id);
    try {
      const res = await adminUpdateEpcStatusAction(epc.id, nextStatus);
      if (res.success) {
        setEpcs((prev) =>
          prev.map((item) =>
            item.id === epc.id ? { ...item, status: nextStatus, isVerified: true } : item
          )
        );
        toast.success(
          nextStatus === "live"
            ? `${epc.companyName} is now Live on directory`
            : `${epc.companyName} unpublished (kept Approved)`
        );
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

  // Filter & Sort logic
  const filteredEpcs = epcs
    .filter((epc) => {
      const matchesSearch =
        !search ||
        epc.companyName.toLowerCase().includes(search.toLowerCase()) ||
        (epc.ceoName && epc.ceoName.toLowerCase().includes(search.toLowerCase())) ||
        (epc.city && epc.city.toLowerCase().includes(search.toLowerCase())) ||
        (epc.email && epc.email.toLowerCase().includes(search.toLowerCase()));

      const matchesTier =
        tierFilter === "all" || epc.tier?.toLowerCase() === tierFilter.toLowerCase();

      const matchesStatus =
        verifiedFilter === "all"
          ? true
          : verifiedFilter === "verified"
          ? epc.isVerified === true
          : verifiedFilter === "unverified"
          ? epc.isVerified !== true
          : epc.status === verifiedFilter;

      const { score } = getEpcCompleteness(epc, epc.officesCount || 0, epc.projectsCount || 0);
      const matchesCompleteness =
        completenessFilter === "all"
          ? true
          : completenessFilter === "ready"
          ? score >= 80
          : score < 80;

      return matchesSearch && matchesTier && matchesStatus && matchesCompleteness;
    })
    .sort((a, b) => {
      if (!sortKey) return 0;
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "company":
          return a.companyName.localeCompare(b.companyName) * dir;
        case "location":
          return (a.city || "").localeCompare(b.city || "") * dir;
        case "tier":
          return (a.tier || "").localeCompare(b.tier || "") * dir;
        case "status":
          return (a.status || "").localeCompare(b.status || "") * dir;
        case "completeness": {
          const scoreA = getEpcCompleteness(a, a.officesCount || 0, a.projectsCount || 0).score;
          const scoreB = getEpcCompleteness(b, b.officesCount || 0, b.projectsCount || 0).score;
          return (scoreA - scoreB) * dir;
        }
        default:
          return 0;
      }
    });

  // Handle View Click
  const handleOpenView = async (epcId: string) => {
    setViewEpcId(epcId);
    setIsLoadingView(true);
    setViewData(null);
    try {
      const data = await getEpcFullDetails(epcId);
      setViewData(data);
    } catch (err) {
      toast.error("Failed to load installer full details.");
    } finally {
      setIsLoadingView(false);
    }
  };

  // Handle Edit Click
  const handleOpenEdit = async (epc: EpcListItem) => {
    setEditEpc(epc);
    setIsLoadingEdit(true);
    const existingSocial: Record<string, string> = {};
    if (Array.isArray((epc as any).socialLinks)) {
      (epc as any).socialLinks.forEach((item: any) => {
        if (item?.platform && item?.url) existingSocial[item.platform.toLowerCase()] = item.url;
      });
    }

    setEditFormData({
      companyName: epc.companyName || "",
      ceoName: epc.ceoName || "",
      designation: (epc as any).designation || "",
      businessType: (epc as any).businessType || "",
      email: epc.email || epc.userEmail || "",
      contactNo: epc.contactNo || "",
      whatsapp: (epc as any).whatsapp || "",
      address: epc.address || "",
      area: epc.area || "",
      city: epc.city || "",
      country: epc.country || "Pakistan",
      serviceAreas: Array.isArray((epc as any).serviceAreas) ? (epc as any).serviceAreas : [],
      website: epc.website || "",
      facebook: existingSocial.facebook || "",
      instagram: existingSocial.instagram || "",
      linkedin: existingSocial.linkedin || "",
      youtube: existingSocial.youtube || "",
      tier: epc.tier || "bronze",
      certificationsList: Array.isArray((epc as any).certificationsList) ? (epc as any).certificationsList : [],
      isVerified: epc.isVerified ?? false,
      yearsInBusiness: epc.yearsInBusiness ?? 0,
      regNumber: epc.regNumber || "",
      about: epc.about || "",
      sectors: epc.sectors ? epc.sectors.join(", ") : "",
      certifications: epc.certifications ? epc.certifications.join(", ") : "",
      solarBrands: epc.solarBrands ? epc.solarBrands.join(", ") : "",
      inverterBrands: epc.inverterBrands ? epc.inverterBrands.join(", ") : "",
      batteryBrands: epc.batteryBrands ? epc.batteryBrands.join(", ") : "",
      logoUrl: epc.logoUrl || "",
      photos: Array.isArray((epc as any).photos) ? (epc as any).photos : [],
      solarCertDocuments: Array.isArray((epc as any).solarCertDocuments) ? (epc as any).solarCertDocuments : [],
      inverterCertDocuments: Array.isArray((epc as any).inverterCertDocuments) ? (epc as any).inverterCertDocuments : [],
      batteryCertDocuments: Array.isArray((epc as any).batteryCertDocuments) ? (epc as any).batteryCertDocuments : [],
      licenceDocuments: Array.isArray((epc as any).licenceDocuments) ? (epc as any).licenceDocuments : [],
    });

    setEditTeam(Array.isArray(epc.team) ? epc.team : []);
    setEditOffices([]);
    setEditProjects([]);

    try {
      const fullDetails = await getEpcFullDetails(epc.id);
      if (fullDetails) {
        if (Array.isArray(fullDetails.team)) setEditTeam(fullDetails.team);
        if (fullDetails.coordinates) setEditFormData((prev: any) => ({ ...prev, coordinates: fullDetails.coordinates || "" }));
        if (Array.isArray(fullDetails.serviceAreas)) setEditFormData((prev: any) => ({ ...prev, serviceAreas: fullDetails.serviceAreas }));
        if (Array.isArray(fullDetails.offices)) {
          setEditOffices(
            fullDetails.offices.map((o: any) => ({
              officeNumber: o.officeNumber || "",
              address: o.address || "",
              block: o.block || "",
              area: o.area || "",
              city: o.city || "",
              country: o.country || "Pakistan",
            }))
          );
        }
        if (Array.isArray(fullDetails.projects)) {
          setEditProjects(
            fullDetails.projects.map((p: any) => ({
              name: p.name || "",
              entryType: p.entryType || "project",
              customerName: p.customerName || "",
              companyName: p.companyName || "",
              installationDate: p.installationDate || "",
              city: p.city || "",
              cities: Array.isArray(p.cities) && p.cities.length > 0
                ? p.cities
                : (p.city ? p.city.split(',').map((s: string) => s.trim()).filter(Boolean) : []),
              country: p.country || "Pakistan",
              segmentType: Array.isArray(p.segmentType) ? p.segmentType : [],
              systemSize: p.systemSize || "",
              systemType: p.systemType || "",
              inverterModel: p.inverterModel || "",
              batteryModel: p.batteryModel || "",
              solarPanelModel: p.solarPanelModel || "",
              description: p.description || "",
              youtubeUrl: p.youtubeUrl || "",
              images: Array.isArray(p.images) ? p.images : [],
              videos: Array.isArray(p.videos) ? p.videos : [],
            }))
          );
        }
        const loadedSocial: Record<string, string> = {};
        if (Array.isArray(fullDetails.socialLinks)) {
          fullDetails.socialLinks.forEach((item: any) => {
            if (item?.platform && item?.url) loadedSocial[item.platform.toLowerCase()] = item.url;
          });
        }
        if (Array.isArray(fullDetails.serviceAreas)) {
          setEditFormData((prev: any) => ({ ...prev, serviceAreas: fullDetails.serviceAreas }));
        }
        if (Array.isArray(fullDetails.certificationsList)) {
          setEditFormData((prev: any) => ({ ...prev, certificationsList: fullDetails.certificationsList }));
        }
        setEditFormData((prev: any) => ({
          ...prev,
          facebook: loadedSocial.facebook || prev.facebook || "",
          instagram: loadedSocial.instagram || prev.instagram || "",
          linkedin: loadedSocial.linkedin || prev.linkedin || "",
          youtube: loadedSocial.youtube || prev.youtube || "",
          businessType: fullDetails.businessType || prev.businessType || "",
          whatsapp: fullDetails.whatsapp || prev.whatsapp || "",
          logoUrl: fullDetails.logoUrl || prev.logoUrl || "",
          photos: Array.isArray(fullDetails.photos) && fullDetails.photos.length > 0 ? fullDetails.photos : prev.photos,
          solarCertDocuments: Array.isArray(fullDetails.solarCertDocuments) && fullDetails.solarCertDocuments.length > 0 ? fullDetails.solarCertDocuments : prev.solarCertDocuments,
          inverterCertDocuments: Array.isArray(fullDetails.inverterCertDocuments) && fullDetails.inverterCertDocuments.length > 0 ? fullDetails.inverterCertDocuments : prev.inverterCertDocuments,
          batteryCertDocuments: Array.isArray(fullDetails.batteryCertDocuments) && fullDetails.batteryCertDocuments.length > 0 ? fullDetails.batteryCertDocuments : prev.batteryCertDocuments,
          licenceDocuments: Array.isArray(fullDetails.licenceDocuments) && fullDetails.licenceDocuments.length > 0 ? fullDetails.licenceDocuments : prev.licenceDocuments,
        }));
      }
    } catch (err) {
      console.warn("Failed to fetch full details for edit:", err);
    } finally {
      setIsLoadingEdit(false);
    }
  };

  // Submit Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEpc) return;
    if (!editFormData.companyName?.trim()) {
      toast.error("Company name is required");
      return;
    }

    setIsUpdating(true);
    const sectorsArr = editFormData.sectors
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const certsArr = editFormData.certifications
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const solarArr = editFormData.solarBrands
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const inverterArr = editFormData.inverterBrands
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    const batteryArr = editFormData.batteryBrands
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);

    const ensureArray = (value: any): string[] => {
      if (Array.isArray(value)) return value.filter(Boolean);
      if (typeof value === "string") return value.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };

    const socialLinksPayload = [
      editFormData.facebook ? { platform: "facebook", url: editFormData.facebook.trim() } : null,
      editFormData.instagram ? { platform: "instagram", url: editFormData.instagram.trim() } : null,
      editFormData.linkedin ? { platform: "linkedin", url: editFormData.linkedin.trim() } : null,
      editFormData.youtube ? { platform: "youtube", url: editFormData.youtube.trim() } : null,
    ].filter(Boolean) as { platform: string; url: string }[];

    const payload = {
      companyName: editFormData.companyName,
      ceoName: editFormData.ceoName,
      designation: editFormData.designation || null,
      businessType: editFormData.businessType || null,
      email: editFormData.email,
      contactNo: editFormData.contactNo,
      whatsapp: editFormData.whatsapp || null,
      address: editFormData.address,
      area: editFormData.area,
      city: editFormData.city,
      country: editFormData.country,
      serviceAreas: Array.isArray(editFormData.serviceAreas) ? editFormData.serviceAreas : [],
      coordinates: editFormData.coordinates || null,
      website: editFormData.website,
      socialLinks: socialLinksPayload,
      logoUrl: editFormData.logoUrl || null,
      tier: editFormData.tier as any,
      isVerified: editFormData.isVerified,
      yearsInBusiness: parseInt(editFormData.yearsInBusiness) || 0,
      regNumber: editFormData.regNumber,
      about: editFormData.about,
      sectors: sectorsArr,
      certifications: certsArr,
      solarBrands: solarArr,
      inverterBrands: inverterArr,
      batteryBrands: batteryArr,
      photos: ensureArray(editFormData.photos),
      solarCertDocuments: ensureArray(editFormData.solarCertDocuments),
      inverterCertDocuments: ensureArray(editFormData.inverterCertDocuments),
      batteryCertDocuments: ensureArray(editFormData.batteryCertDocuments),
      licenceDocuments: ensureArray(editFormData.licenceDocuments),
      team: editTeam.filter((t) => t.name || t.designation),
      offices: editOffices.filter((o) => o.city || o.officeNumber || o.area || o.block).map((o) => ({
        ...o,
        city: o.city || editFormData.city || "Main",
        block: o.block || null,
        address: o.address || undefined,
        country: o.country || "Pakistan",
      })),
      projects: editProjects.filter((p) => p.name || p.customerName || p.description).map((p) => ({
        name: p.name || p.companyName || p.customerName || "Project",
        entryType: (p.entryType as 'project' | 'testimonial') || 'project',
        customerName: p.customerName || undefined,
        companyName: p.companyName || undefined,
        installationDate: p.installationDate || undefined,
        city: p.city || (Array.isArray(p.cities) && p.cities.length > 0 ? p.cities.join(', ') : undefined),
        cities: Array.isArray(p.cities) && p.cities.length > 0
          ? p.cities
          : (p.city ? p.city.split(',').map((s: string) => s.trim()).filter(Boolean) : []),
        country: p.country || "Pakistan",
        segmentType: Array.isArray(p.segmentType) ? p.segmentType : [],
        systemSize: p.systemSize || undefined,
        systemType: p.systemType || undefined,
        inverterModel: p.inverterModel || undefined,
        batteryModel: p.batteryModel || undefined,
        solarPanelModel: p.solarPanelModel || undefined,
        description: p.description || undefined,
        youtubeUrl: p.youtubeUrl || undefined,
        images: Array.isArray(p.images) ? p.images : [],
        videos: Array.isArray(p.videos) ? p.videos : [],
      })),
    };

    try {
      const res = await adminUpdateEpcInstaller(editEpc.id, payload);

      if (res.success) {
        toast.success("Installer updated successfully");
        setEpcs((prev) =>
          prev.map((item) =>
            item.id === editEpc.id
              ? {
                  ...item,
                  ...payload,
                  sectors: sectorsArr,
                  certifications: certsArr,
                  solarBrands: solarArr,
                  inverterBrands: inverterArr,
                  batteryBrands: batteryArr,
                  team: editTeam,
                }
              : item
          )
        );
        setEditEpc(null);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to update installer");
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred while saving");
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete Action
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    const res = await deleteEpcInstallerAction(deleteTarget.id, deleteTarget.userId);
    setIsDeleting(false);

    if (res.success) {
      toast.success("Installer deleted successfully");
      setEpcs((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } else {
      toast.error(res.message || "Failed to delete installer");
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Header */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-line shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-custom" />
          <Input
            placeholder="Search company, CEO, city, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-slate-50 border-line text-sm rounded-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-custom" />
            <span className="text-xs font-semibold text-slate-custom uppercase tracking-wider">Tier:</span>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="h-10 text-xs rounded-xl bg-slate-50 border border-line px-3 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-amber/30"
            >
              <option value="all">All Tiers</option>
              <option value="platinum">★ Platinum</option>
              <option value="diamond">◆ Diamond</option>
              <option value="gold">★ Gold</option>
              <option value="silver">Silver</option>
              <option value="bronze">Bronze</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-custom uppercase tracking-wider">Status:</span>
            <select
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value)}
              className="h-10 text-xs rounded-xl bg-slate-50 border border-line px-3 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-amber/30"
            >
              <option value="all">All Status</option>
              <option value="live">Live</option>
              <option value="approved">Approved (Not Live)</option>
              <option value="pending_review">In Review</option>
              <option value="changes_requested">Changes Needed</option>
              <option value="draft">Draft</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-custom uppercase tracking-wider">Profile:</span>
            <select
              value={completenessFilter}
              onChange={(e) => setCompletenessFilter(e.target.value as "all" | "ready" | "incomplete")}
              className="h-10 text-xs rounded-xl bg-slate-50 border border-line px-3 font-medium text-ink focus:outline-none focus:ring-2 focus:ring-amber/30"
            >
              <option value="all">All Completeness</option>
              <option value="ready">Ready (≥ 80%)</option>
              <option value="incomplete">Needs Info (&lt; 80%)</option>
            </select>
          </div>

          {(search || tierFilter !== "all" || verifiedFilter !== "all" || completenessFilter !== "all") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setTierFilter("all");
                setVerifiedFilter("all");
                setCompletenessFilter("all");
              }}
              className="h-10 px-3 text-xs font-bold text-slate-custom hover:text-navy-deep rounded-xl"
            >
              <X className="w-3.5 h-3.5 mr-1" /> Clear
            </Button>
          )}
        </div>
      </div>

      {/* Table & Mobile Stacked View Container */}
      {/* Bulk Action Pill Bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-amber/10 border border-amber/30 shadow-2xs">
          <span className="text-xs font-bold text-navy-deep font-ibm-plex-mono">
            {selectedIds.length} installer{selectedIds.length > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isBulkUpdating}
              onClick={handleBulkGoLive}
              className="h-8 px-3.5 rounded-full bg-teal hover:bg-teal/90 text-white text-xs font-bold gap-1.5 shadow-2xs"
            >
              {isBulkUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              Publish Selected Live
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedIds([])}
              className="h-8 px-3 rounded-full border-line bg-white text-xs font-bold text-slate-600"
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Main Content Card */}
      <div className="bg-white border border-line rounded-2xl shadow-xs overflow-hidden">
        {/* Desktop Data Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-paper/70 border-b border-line text-[11px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">
                <th className="pl-4 pr-2 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={filteredEpcs.length > 0 && selectedIds.length === filteredEpcs.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all EPC installers"
                    className="w-4 h-4 rounded accent-amber cursor-pointer"
                  />
                </th>
                <SortableHeader label="Company" sortKey="company" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="px-3 py-3.5" />
                <th className="px-3 py-3.5">CEO / Contact</th>
                <SortableHeader label="Location" sortKey="location" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="px-3 py-3.5" />
                <SortableHeader label="Tier" sortKey="tier" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="px-3 py-3.5" />
                <SortableHeader label="Status" sortKey="status" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="px-3 py-3.5" />
                <SortableHeader label="Completeness" sortKey="completeness" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} align="right" className="px-3 py-3.5" />
                <th className="px-3 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filteredEpcs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-custom">
                    <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                    <p className="font-bold text-navy-deep font-space-grotesk text-base">No EPC Installers found</p>
                    <p className="text-xs text-slate-custom mt-1">Try adjusting search parameters or onboarding a new installer.</p>
                  </td>
                </tr>
              ) : (
                filteredEpcs.map((epc) => {
                  const isLive = epc.status === "live";
                  const isApproved = epc.status === "approved";
                  const { score, missing } = getEpcCompleteness(
                    epc,
                    epc.officesCount || 0,
                    epc.projectsCount || 0
                  );
                  const scoreBadgeClass =
                    score >= 80
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : score >= 50
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200";
                  const barColorClass =
                    score >= 80 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-rose-500";

                  const isSelected = selectedIds.includes(epc.id);

                  return (
                  <tr
                    key={epc.id}
                    className={`transition-colors group ${
                      isSelected ? "bg-amber/5 hover:bg-amber/10" : "hover:bg-paper/40"
                    }`}
                  >
                    <td className="pl-4 pr-2 py-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(epc.id)}
                        aria-label={`Select ${epc.companyName}`}
                        className="w-4 h-4 rounded accent-amber cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-3.5 max-w-[200px]">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-line shadow-xs rounded-xl shrink-0">
                          <AvatarImage src={epc.logoUrl || undefined} />
                          <AvatarFallback className="bg-amber/10 text-amber font-bold text-xs">
                            {epc.companyName.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="font-bold text-navy-deep text-sm group-hover:text-amber transition-colors truncate">
                            {epc.companyName}
                          </div>
                          <div className="text-xs text-slate-custom flex items-center gap-1 mt-0.5 font-ibm-plex-mono truncate">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            {epc.email || epc.userEmail || "No email"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-sm max-w-[160px]">
                      <div className="font-semibold text-navy-deep truncate">{epc.ceoName || "N/A"}</div>
                      {epc.contactNo && (
                        <div className="text-xs text-slate-custom flex items-center gap-1 mt-0.5 font-ibm-plex-mono truncate">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" /> {epc.contactNo}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-sm text-slate-custom max-w-[140px]">
                      <div className="flex items-center gap-1 font-medium text-navy-deep truncate">
                        <MapPin className="w-3.5 h-3.5 text-amber shrink-0" />
                        {epc.city || "Pakistan"}
                      </div>
                      {epc.area && <div className="text-xs text-slate-400 truncate max-w-[130px] font-ibm-plex-mono">{epc.area}</div>}
                    </td>

                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize font-ibm-plex-mono border ${
                          epc.tier === "gold"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : epc.tier === "silver"
                            ? "bg-slate-100 text-slate-700 border-slate-300"
                            : "bg-orange-50 text-orange-700 border-orange-200"
                        }`}
                      >
                        <Award className="w-3 h-3 text-amber" />
                        {epc.tier || "bronze"}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      {isLive ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 text-[11px] py-0.5 font-ibm-plex-mono whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Live
                        </Badge>
                      ) : isApproved ? (
                        <Badge variant="outline" className="bg-navy-deep/10 text-navy-deep border-navy-deep/20 gap-1 text-[11px] py-0.5 font-ibm-plex-mono whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 text-navy-deep" /> Approved
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 gap-1 text-[11px] py-0.5 font-ibm-plex-mono whitespace-nowrap">
                          <AlertCircle className="w-3 h-3 text-amber-600" /> {epc.status === "pending_review" ? "Pending" : epc.status === "changes_requested" ? "Changes" : "Draft"}
                        </Badge>
                      )}
                    </td>

                    <td className="px-3 py-3.5">
                      <div
                        className="space-y-1.5 min-w-[90px] text-right tabular-nums"
                        title={missing.length > 0 ? `Missing: ${missing.join(", ")}` : "Profile 100% complete"}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-[10px] text-slate-400 font-ibm-plex-mono">
                            {missing.length === 0 ? "Full" : `${missing.length} left`}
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

                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-0.5">
                        {!isLive ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={togglingLiveId === epc.id}
                            onClick={() => handleToggleLive(epc)}
                            title="Publish Live to public directory"
                            className="h-8 px-2 rounded-lg text-[11px] font-bold gap-1 text-navy-deep hover:text-teal hover:bg-teal/10 transition-colors"
                          >
                            {togglingLiveId === epc.id ? (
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
                            disabled={togglingLiveId === epc.id}
                            onClick={() => handleToggleLive(epc)}
                            title="Remove from public directory (keep Approved)"
                            className="h-8 px-2 rounded-lg text-[11px] font-bold gap-1 text-slate-500 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                          >
                            {togglingLiveId === epc.id ? (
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
                          onClick={() => window.open(`/epcs/${epc.id}`, "_blank")}
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-navy-deep hover:bg-slate-100 transition-colors"
                          title="Preview Live Site Profile"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="sr-only">Preview Live Site</span>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => window.location.href = `/dashboard/admin/onboard-epc/${epc.id}`}
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-navy-deep hover:bg-slate-100 transition-colors"
                          title="Review Application in Dashboard"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span className="sr-only">Review Application</span>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenEdit(epc)}
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                          title="Edit Installer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span className="sr-only">Edit</span>
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(epc)}
                          className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Installer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Bento Card View (Adaptive Table-to-Card Stack) */}
        <div className="md:hidden divide-y divide-line/60">
          {filteredEpcs.length === 0 ? (
            <div className="p-8 text-center text-slate-custom">
              <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-bold text-navy-deep text-sm font-space-grotesk">No EPC Installers found</p>
              <p className="text-xs text-slate-custom mt-1">Try adjusting search parameters.</p>
            </div>
          ) : (
            filteredEpcs.map((epc) => (
              <div key={epc.id} className="p-4 space-y-3 bg-white hover:bg-paper/30 transition-colors">
                {/* Top Row: Avatar + Name + Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-10 w-10 border border-line shadow-xs rounded-xl shrink-0">
                      <AvatarImage src={epc.logoUrl || undefined} />
                      <AvatarFallback className="bg-amber/10 text-amber font-bold text-xs">
                        {epc.companyName.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-navy-deep font-space-grotesk truncate">{epc.companyName}</h4>
                      <p className="text-[11px] text-slate-custom font-mono truncate">{epc.email || epc.userEmail || "No email"}</p>
                    </div>
                  </div>
                  <div>
                    {epc.isVerified ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                        <AlertCircle className="w-3 h-3 text-amber-600" /> Pending
                      </span>
                    )}
                  </div>
                </div>

                {/* 2-Column Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-paper/60 p-2.5 rounded-xl border border-line/60">
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Contact / CEO</span>
                    <span className="font-semibold text-navy-deep truncate block">{epc.ceoName || "N/A"}</span>
                    {epc.contactNo && <span className="text-[10.5px] text-slate-500 block truncate">{epc.contactNo}</span>}
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Location &amp; Tier</span>
                    <span className="font-semibold text-navy-deep truncate block">{epc.city || "Pakistan"}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 capitalize">
                      <Award className="w-2.5 h-2.5" /> {epc.tier || "bronze"}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Action Buttons */}
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-line/40">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(`/epcs/${epc.id}`, "_blank")}
                    className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-navy-deep hover:bg-slate-100 rounded-lg gap-1"
                    title="Preview Live Site"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>View</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.location.href = `/dashboard/admin/onboard-epc/${epc.id}`}
                    className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-navy-deep hover:bg-slate-100 rounded-lg gap-1"
                    title="Review Application"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-600" />
                    <span>Review</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEdit(epc)}
                    className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-amber-deep hover:bg-amber/10 rounded-lg gap-1"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5 text-amber-600" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(epc)}
                    className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg gap-1"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Delete</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* DYNAMIC EXPANDABLE VIEW MODAL */}
      <Dialog open={!!viewEpcId} onOpenChange={(open) => !open && setViewEpcId(null)}>
        <DialogContent
          className={`transition-all duration-300 rounded-3xl p-6 sm:p-8 ${
            isExpanded
              ? "sm:max-w-[96vw] md:max-w-[96vw] lg:max-w-[96vw] max-w-[96vw] w-[96vw] h-[92vh]"
              : "sm:max-w-4xl md:max-w-5xl lg:max-w-6xl w-[92vw] max-h-[90vh]"
          }`}
        >
          {isLoadingView || !viewData ? (
            <div className="py-24 text-center space-y-4">
              <Loader2 className="w-10 h-10 animate-spin text-amber mx-auto" />
              <p className="text-sm font-medium text-slate-custom">Loading complete installer profile details...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header Info Banner */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-line pb-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 border-2 border-line rounded-2xl shadow-sm shrink-0">
                    <AvatarImage src={viewData.logoUrl || undefined} />
                    <AvatarFallback className="bg-amber/10 text-amber font-bold text-xl">
                      {viewData.companyName.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-2xl font-bold text-ink">{viewData.companyName}</h2>
                      {viewData.isVerified ? (
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Verified</Badge>
                      ) : (
                        <Badge className="bg-amber-50 text-amber-700 border-amber-200">Pending</Badge>
                      )}
                      <Badge className="capitalize font-bold text-xs px-3 py-1 bg-amber/10 text-amber border-amber/30">
                        {viewData.tier || "Bronze"} Tier
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-custom flex items-center gap-2 mt-1">
                      <User className="w-4 h-4 text-amber" /> CEO / Leader: <span className="font-semibold text-slate-700">{viewData.ceoName || "N/A"}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end md:self-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="h-9 px-3 rounded-xl gap-2 text-xs font-bold border-line hover:bg-slate-100"
                  >
                    {isExpanded ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" /> Normal View
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" /> Fullscreen View
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Tabs for detail sections */}
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto">
                  <TabsTrigger value="overview" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Building2 className="w-3.5 h-3.5 mr-1.5" /> Overview
                  </TabsTrigger>
                  <TabsTrigger value="team" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Users className="w-3.5 h-3.5 mr-1.5" /> Team Members ({viewData.team?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="projects" className="rounded-xl text-xs font-bold px-4 py-2">
                    <FolderGit2 className="w-3.5 h-3.5 mr-1.5" /> Completed Projects ({viewData.projects?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="offices" className="rounded-xl text-xs font-bold px-4 py-2">
                    <MapPin className="w-3.5 h-3.5 mr-1.5" /> Additional Offices ({viewData.offices?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger value="reviews" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Star className="w-3.5 h-3.5 mr-1.5" /> Reviews ({viewData.reviews?.length || 0})
                  </TabsTrigger>
                </TabsList>

                {/* OVERVIEW TAB */}
                <TabsContent value="overview" className="mt-6 space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 bg-slate-50 p-5 rounded-2xl border border-line space-y-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom border-b border-line pb-2">
                        Contact & Business Info
                      </h4>
                      <div className="space-y-3 text-sm">
                        <div>
                          <span className="text-xs font-bold text-slate-custom block uppercase">Email</span>
                          <span className="text-ink font-medium flex items-center gap-2 mt-0.5">
                            <Mail className="w-4 h-4 text-amber shrink-0" /> {viewData.email || "N/A"}
                          </span>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-slate-custom block uppercase">Contact Phone</span>
                          <span className="text-ink font-medium flex items-center gap-2 mt-0.5">
                            <Phone className="w-4 h-4 text-amber shrink-0" /> {viewData.contactNo || "N/A"}
                          </span>
                        </div>

                        {viewData.website && (
                          <div>
                            <span className="text-xs font-bold text-slate-custom block uppercase">Website</span>
                            <a
                              href={viewData.website.startsWith("http") ? viewData.website : `https://${viewData.website}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 font-medium flex items-center gap-2 mt-0.5 hover:underline"
                            >
                              <Globe className="w-4 h-4 text-blue-600 shrink-0" /> {viewData.website}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}

                        <div>
                          <span className="text-xs font-bold text-slate-custom block uppercase">Address</span>
                          <span className="text-ink font-medium flex items-start gap-2 mt-0.5">
                            <MapPin className="w-4 h-4 text-amber shrink-0 mt-0.5" />
                            <span>
                              {viewData.address || "N/A"}
                              {viewData.area ? `, ${viewData.area}` : ""}
                              {viewData.city ? `, ${viewData.city}` : ""}
                              {viewData.country ? `, ${viewData.country}` : ""}
                            </span>
                          </span>
                        </div>

                        <div>
                          <span className="text-xs font-bold text-slate-custom block uppercase">Service Areas</span>
                          <span className="text-ink font-medium flex items-center gap-1.5 mt-0.5">
                            <Globe className="w-3.5 h-3.5 text-amber shrink-0" />
                            {viewData.serviceAreas && viewData.serviceAreas.length > 0
                              ? viewData.serviceAreas.join(", ")
                              : (viewData.city ? `Serving ${viewData.city}` : "Serving Pakistan")}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                          <div>
                            <span className="text-xs font-bold text-slate-custom block uppercase">Experience</span>
                            <span className="text-ink font-semibold flex items-center gap-1.5 mt-0.5">
                              <Calendar className="w-3.5 h-3.5 text-amber" /> {viewData.yearsInBusiness ?? "N/A"} years
                            </span>
                          </div>

                          <div>
                            <span className="text-xs font-bold text-slate-custom block uppercase">Reg #</span>
                            <span className="text-ink font-semibold flex items-center gap-1.5 mt-0.5">
                              <FileText className="w-3.5 h-3.5 text-amber" /> {viewData.regNumber || "N/A"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom">About Company</h4>
                        <div className="text-sm text-slate-700 bg-white p-5 rounded-2xl border border-line leading-relaxed min-h-[100px]">
                          {viewData.about || "No company description provided."}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 border border-line rounded-2xl bg-white space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom">Sectors</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {viewData.sectors && viewData.sectors.length > 0 ? (
                              viewData.sectors.map((sec: string, idx: number) => (
                                <Badge key={idx} variant="secondary" className="text-xs bg-slate-100 font-semibold">{sec}</Badge>
                              ))
                            ) : (
                              <span className="text-xs text-slate-custom">None specified</span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 border border-line rounded-2xl bg-white space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom">Certifications</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {viewData.certifications && viewData.certifications.length > 0 ? (
                              viewData.certifications.map((cert: string, idx: number) => (
                                <Badge key={idx} variant="secondary" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold">{cert}</Badge>
                              ))
                            ) : (
                              <span className="text-xs text-slate-custom">None specified</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="p-5 border border-line rounded-2xl bg-slate-50/50 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom">Brands Portfolio</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-700 block">Solar Panels:</span>
                            <div className="flex flex-wrap gap-1">
                              {viewData.solarBrands && viewData.solarBrands.length > 0 ? (
                                viewData.solarBrands.map((b: string, i: number) => (
                                  <Badge key={i} className="text-[11px] bg-white border-line font-medium text-slate-800">{b}</Badge>
                                ))
                              ) : (
                                <span className="text-xs text-slate-custom">-</span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-700 block">Inverters:</span>
                            <div className="flex flex-wrap gap-1">
                              {viewData.inverterBrands && viewData.inverterBrands.length > 0 ? (
                                viewData.inverterBrands.map((b: string, i: number) => (
                                  <Badge key={i} className="text-[11px] bg-white border-line font-medium text-slate-800">{b}</Badge>
                                ))
                              ) : (
                                <span className="text-xs text-slate-custom">-</span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-xs font-bold text-slate-700 block">Batteries:</span>
                            <div className="flex flex-wrap gap-1">
                              {viewData.batteryBrands && viewData.batteryBrands.length > 0 ? (
                                viewData.batteryBrands.map((b: string, i: number) => (
                                  <Badge key={i} className="text-[11px] bg-white border-line font-medium text-slate-800">{b}</Badge>
                                ))
                              ) : (
                                <span className="text-xs text-slate-custom">-</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Uploaded Documents & Certificates */}
                      {((viewData.licenceDocuments && viewData.licenceDocuments.length > 0) ||
                        (viewData.solarCertDocuments && viewData.solarCertDocuments.length > 0) ||
                        (viewData.inverterCertDocuments && viewData.inverterCertDocuments.length > 0) ||
                        (viewData.batteryCertDocuments && viewData.batteryCertDocuments.length > 0)) && (
                        <div className="space-y-4 p-4 border border-line rounded-2xl bg-white shadow-xs">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-custom border-b border-line pb-2">
                            Uploaded Documents &amp; Certificates
                          </h4>

                          {viewData.licenceDocuments && viewData.licenceDocuments.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-slate-700 block">
                                Company Licences &amp; Legal Documents ({viewData.licenceDocuments.length}):
                              </span>
                              <div className="flex flex-wrap gap-2.5">
                                {viewData.licenceDocuments.map((docUrl: string, idx: number) => (
                                  <a
                                    key={idx}
                                    href={docUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-2 p-2.5 bg-slate-50 hover:bg-blue-50 border border-line hover:border-blue-300 rounded-xl text-xs font-semibold text-blue-600 transition-colors shadow-xs"
                                  >
                                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                                    <span>Legal Document {idx + 1}</span>
                                    <ExternalLink className="w-3 h-3 ml-1" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {viewData.solarCertDocuments && viewData.solarCertDocuments.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-slate-700 block">
                                Solar Panel Certificates ({viewData.solarCertDocuments.length}):
                              </span>
                              <div className="flex flex-wrap gap-2.5">
                                {viewData.solarCertDocuments.map((docUrl: string, idx: number) => (
                                  <a
                                    key={idx}
                                    href={docUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-2 p-2.5 bg-slate-50 hover:bg-amber/10 border border-line hover:border-amber rounded-xl text-xs font-semibold text-amber-deep transition-colors shadow-xs"
                                  >
                                    <FileText className="w-4 h-4 text-amber shrink-0" />
                                    <span>Solar Cert {idx + 1}</span>
                                    <ExternalLink className="w-3 h-3 ml-1" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {viewData.inverterCertDocuments && viewData.inverterCertDocuments.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-slate-700 block">
                                Inverter Certificates ({viewData.inverterCertDocuments.length}):
                              </span>
                              <div className="flex flex-wrap gap-2.5">
                                {viewData.inverterCertDocuments.map((docUrl: string, idx: number) => (
                                  <a
                                    key={idx}
                                    href={docUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-2 p-2.5 bg-slate-50 hover:bg-amber/10 border border-line hover:border-amber rounded-xl text-xs font-semibold text-amber-deep transition-colors shadow-xs"
                                  >
                                    <FileText className="w-4 h-4 text-amber shrink-0" />
                                    <span>Inverter Cert {idx + 1}</span>
                                    <ExternalLink className="w-3 h-3 ml-1" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {viewData.batteryCertDocuments && viewData.batteryCertDocuments.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-slate-700 block">
                                Battery Certificates ({viewData.batteryCertDocuments.length}):
                              </span>
                              <div className="flex flex-wrap gap-2.5">
                                {viewData.batteryCertDocuments.map((docUrl: string, idx: number) => (
                                  <a
                                    key={idx}
                                    href={docUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-2 p-2.5 bg-slate-50 hover:bg-amber/10 border border-line hover:border-amber rounded-xl text-xs font-semibold text-amber-deep transition-colors shadow-xs"
                                  >
                                    <FileText className="w-4 h-4 text-amber shrink-0" />
                                    <span>Battery Cert {idx + 1}</span>
                                    <ExternalLink className="w-3 h-3 ml-1" />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                {/* TEAM TAB */}
                <TabsContent value="team" className="mt-6">
                  {!viewData.team || viewData.team.length === 0 ? (
                    <div className="p-12 text-center text-slate-custom border border-dashed border-line rounded-2xl">
                      <Users className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                      <p className="text-sm font-medium">No team members listed for this installer.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {viewData.team.map((m: any, idx: number) => (
                        <div key={idx} className="p-4 border border-line rounded-2xl bg-white flex items-center gap-3.5 shadow-sm">
                          <Avatar className="h-12 w-12 border border-line shrink-0 rounded-xl">
                            <AvatarImage src={m.imageUrl || undefined} />
                            <AvatarFallback className="bg-amber/10 text-amber font-bold">{m.name ? m.name.substring(0, 2).toUpperCase() : "TM"}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="font-bold text-ink text-sm truncate">{m.name || "Team Member"}</div>
                            <div className="text-xs text-slate-custom truncate">{m.designation || "Executive"}</div>
                            {m.linkedIn && (
                              <a href={m.linkedIn} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-blue-600 hover:underline block truncate mt-1">
                                LinkedIn Profile
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* PROJECTS TAB */}
                <TabsContent value="projects" className="mt-6">
                  {!viewData.projects || viewData.projects.length === 0 ? (
                    <div className="p-12 text-center text-slate-custom border border-dashed border-line rounded-2xl">
                      <FolderGit2 className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                      <p className="text-sm font-medium">No completed projects added yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {viewData.projects.map((proj: any) => {
                        const projectCities = Array.isArray(proj.cities) && proj.cities.length > 0
                          ? proj.cities
                          : (proj.city ? proj.city.split(',').map((s: string) => s.trim()).filter(Boolean) : []);
                        const projectImages = Array.isArray(proj.images) ? proj.images : [];
                        const projectVideos = Array.isArray(proj.videos) ? proj.videos : [];

                        return (
                          <div key={proj.id} className="p-5 border border-line rounded-2xl bg-white space-y-3 shadow-sm flex flex-col justify-between">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="font-bold text-ink text-base">{proj.name}</h4>
                                {proj.systemSize && (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-bold shrink-0">
                                    {proj.systemSize}
                                  </Badge>
                                )}
                              </div>

                              {proj.customerName && (
                                <p className="text-xs font-medium text-slate-custom">
                                  Client: <strong className="text-ink">{proj.customerName}</strong> {proj.companyName ? `(${proj.companyName})` : ''}
                                </p>
                              )}

                              {/* City badges */}
                              {projectCities.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {projectCities.map((c: string, cIdx: number) => (
                                    <span key={cIdx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                                      📍 {c}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {proj.description && (
                                <p className="text-xs text-slate-700 leading-relaxed mt-2 line-clamp-3">
                                  {proj.description}
                                </p>
                              )}

                              {/* Project Images Thumbnails */}
                              {projectImages.length > 0 && (
                                <div className="pt-2">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-custom block mb-1.5">
                                    Project Photos ({projectImages.length}/3)
                                  </span>
                                  <div className="flex items-center gap-2">
                                    {projectImages.map((pImg: string, pIdx: number) => (
                                      <a
                                        key={pIdx}
                                        href={pImg}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="w-14 h-14 rounded-xl border border-line overflow-hidden block bg-slate-100 shrink-0 hover:ring-2 hover:ring-amber transition-all"
                                      >
                                        <img src={pImg} alt="Project" className="w-full h-full object-cover" />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Project Video */}
                              {projectVideos.length > 0 && (
                                <div className="pt-2">
                                  <video
                                    src={projectVideos[0]}
                                    controls
                                    className="w-full max-h-32 rounded-xl bg-black"
                                  />
                                </div>
                              )}
                            </div>

                            {proj.youtubeUrl && (
                              <a href={proj.youtubeUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1.5 pt-2 border-t border-line">
                                <ExternalLink className="w-3.5 h-3.5" /> Watch YouTube Video
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>

                {/* OFFICES TAB */}
                <TabsContent value="offices" className="mt-6">
                  {!viewData.offices || viewData.offices.length === 0 ? (
                    <div className="p-12 text-center text-slate-custom border border-dashed border-line rounded-2xl">
                      <MapPin className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                      <p className="text-sm font-medium">No additional office locations listed.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {viewData.offices.map((off: any) => (
                        <div key={off.id} className="p-5 border border-line rounded-2xl bg-white space-y-2 shadow-sm">
                          <div className="font-bold text-ink text-sm flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-amber" /> {off.city} Office
                          </div>
                          <p className="text-xs text-slate-custom">{off.officeNumber || off.block ? `${off.officeNumber || ''} ${off.block || ''}` : "Main Branch"}</p>
                          {off.area && <p className="text-xs font-medium text-slate-700">Area: {off.area}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* REVIEWS TAB */}
                <TabsContent value="reviews" className="mt-6">
                  {!viewData.reviews || viewData.reviews.length === 0 ? (
                    <div className="p-12 text-center text-slate-custom border border-dashed border-line rounded-2xl">
                      <Star className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                      <p className="text-sm font-medium">No customer reviews recorded yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {viewData.reviews.map((rev: any) => (
                        <div key={rev.id} className="p-5 border border-line rounded-2xl bg-white space-y-2 shadow-sm">
                          <div className="flex items-center justify-between">
                            <div className="font-bold text-ink text-sm">{rev.authorName || "Verified Homeowner"}</div>
                            <div className="flex items-center gap-1 text-amber">
                              <Star className="w-4 h-4 fill-amber text-amber" />
                              <span className="text-xs font-bold">{rev.rating} / 5</span>
                            </div>
                          </div>
                          {rev.comment && <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* FULL-FEATURED COMPREHENSIVE EDIT MODAL WITH TABS */}
      <Dialog open={!!editEpc} onOpenChange={(open) => !open && setEditEpc(null)}>
        <DialogContent className="sm:max-w-4xl md:max-w-5xl lg:max-w-6xl w-[94vw] max-h-[92vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          <DialogHeader className="border-b border-line pb-4">
            <DialogTitle className="text-2xl font-bold text-ink">Edit EPC Installer</DialogTitle>
            <DialogDescription className="text-xs text-slate-custom">
              Edit all installer profile details, brands, team members, office locations, and completed projects.
            </DialogDescription>
          </DialogHeader>

          {isLoadingEdit ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber mx-auto" />
              <p className="text-xs font-medium text-slate-custom">Loading installer details for editing...</p>
            </div>
          ) : editEpc && (
            <form onSubmit={handleSaveEdit} noValidate className="space-y-6 mt-4">
              <Tabs defaultValue="general" className="w-full">
                <TabsList className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto">
                  <TabsTrigger value="general" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Building2 className="w-3.5 h-3.5 mr-1.5" /> General Info
                  </TabsTrigger>
                  <TabsTrigger value="brands" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Award className="w-3.5 h-3.5 mr-1.5" /> Brands & Sectors
                  </TabsTrigger>
                  <TabsTrigger value="team" className="rounded-xl text-xs font-bold px-4 py-2">
                    <Users className="w-3.5 h-3.5 mr-1.5" /> Team Members ({editTeam.length})
                  </TabsTrigger>
                  <TabsTrigger value="offices" className="rounded-xl text-xs font-bold px-4 py-2">
                    <MapPin className="w-3.5 h-3.5 mr-1.5" /> Offices ({editOffices.length})
                  </TabsTrigger>
                  <TabsTrigger value="projects" className="rounded-xl text-xs font-bold px-4 py-2">
                    <FolderGit2 className="w-3.5 h-3.5 mr-1.5" /> Projects ({editProjects.length})
                  </TabsTrigger>
                </TabsList>

                {/* EDIT TAB 1: GENERAL INFO */}
                <TabsContent value="general" className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {/* COMPANY LOGO UPLOAD */}
                    <div className="md:col-span-3 flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-slate-50 border border-line rounded-2xl">
                      <div className="w-16 h-16 rounded-xl border border-line bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                        {editFormData.logoUrl ? (
                          <img src={editFormData.logoUrl} alt="Company Logo" className="w-full h-full object-contain p-1" />
                        ) : (
                          <Building2 className="w-8 h-8 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Label className="text-xs font-bold uppercase text-slate-custom block mb-0.5">Company Logo</Label>
                        <p className="text-xs text-slate-custom mb-2">Display avatar for installer profile and directory listings.</p>
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-line bg-white hover:bg-slate-100 text-ink shadow-xs transition-colors">
                            <Upload className="w-3.5 h-3.5 text-amber" />
                            <span>{editFormData.logoUrl ? "Change Logo" : "Upload Logo"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  toast.loading("Uploading logo...");
                                  const res = await uploadFile(file, "epc-logos");
                                  setEditFormData((prev: any) => ({ ...prev, logoUrl: res.publicUrl }));
                                  toast.dismiss();
                                  toast.success("Logo uploaded successfully");
                                } catch (err: any) {
                                  toast.dismiss();
                                  toast.error(err?.message || "Failed to upload logo");
                                }
                              }}
                            />
                          </label>
                          {editFormData.logoUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditFormData({ ...editFormData, logoUrl: "" })}
                              className="h-8 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl"
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Company Name *</Label>
                      <Input
                        required
                        value={editFormData.companyName}
                        onChange={(e) => setEditFormData({ ...editFormData, companyName: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">CEO / Owner Name</Label>
                      <Input
                        value={editFormData.ceoName}
                        onChange={(e) => setEditFormData({ ...editFormData, ceoName: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Email Address</Label>
                      <Input
                        type="email"
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Contact Number</Label>
                      <Input
                        value={editFormData.contactNo}
                        onChange={(e) => setEditFormData({ ...editFormData, contactNo: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">WhatsApp Number</Label>
                      <Input
                        value={editFormData.whatsapp}
                        onChange={(e) => setEditFormData({ ...editFormData, whatsapp: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Designation</Label>
                      <Input
                        value={editFormData.designation}
                        onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Business Type</Label>
                      <Input
                        value={editFormData.businessType}
                        onChange={(e) => setEditFormData({ ...editFormData, businessType: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">City</Label>
                      <Input
                        value={editFormData.city}
                        onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Country</Label>
                      <Input
                        value={editFormData.country}
                        onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Full Address</Label>
                      <Input
                        value={editFormData.address}
                        onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Head Office Coordinates (Latitude, Longitude)</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          value={editFormData.coordinates || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, coordinates: e.target.value })}
                          placeholder="e.g. 31.4805, 74.3286"
                          className="bg-slate-50 border-line font-mono text-xs flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setMapPickerTarget({
                            type: "main",
                            coordinates: editFormData.coordinates || "",
                            city: editFormData.city || editFormData.area || "Lahore",
                            label: "Head Office Location"
                          })}
                          className="bg-[#FBF9F4] hover:bg-[#F3EEDF] border-line text-xs font-bold text-navy-deep gap-1.5 shrink-0"
                        >
                          <MapPin className="w-3.5 h-3.5 text-amber" />
                          {editFormData.coordinates ? "Change Pin" : "Pick on map"}
                        </Button>
                        {editFormData.coordinates && (
                          <a
                            href={`https://maps.google.com/?q=${editFormData.coordinates}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-slate-custom hover:text-amber-deep flex items-center gap-1 font-semibold underline shrink-0"
                          >
                            <span>View</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Area / Society</Label>
                      <Input
                        value={editFormData.area}
                        onChange={(e) => setEditFormData({ ...editFormData, area: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2 p-4 bg-slate-50/70 border border-line rounded-2xl">
                      <Label className="text-xs font-bold uppercase text-navy-deep">Service Areas &amp; Coverage</Label>
                      <p className="text-xs text-slate-custom">
                        Specify all the cities this company installs and services. Select &quot;All Over Pakistan&quot; for nationwide coverage, or select multiple specific cities.
                      </p>
                      <ServiceAreasInput
                        value={editFormData.serviceAreas || []}
                        onChange={(newAreas) => setEditFormData({ ...editFormData, serviceAreas: newAreas })}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Verification Status</Label>
                      <select
                        value={editFormData.isVerified ? "true" : "false"}
                        onChange={(e) => setEditFormData({ ...editFormData, isVerified: e.target.value === "true" })}
                        className="w-full h-10 rounded-xl bg-slate-50 border border-line px-3 text-sm font-medium focus:outline-none"
                      >
                        <option value="false">Unverified (Pending)</option>
                        <option value="true">Verified</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Years in Business</Label>
                      <Input
                        type="number"
                        value={editFormData.yearsInBusiness}
                        onChange={(e) => setEditFormData({ ...editFormData, yearsInBusiness: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Reg Number</Label>
                      <Input
                        value={editFormData.regNumber}
                        onChange={(e) => setEditFormData({ ...editFormData, regNumber: e.target.value })}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Website URL</Label>
                      <Input
                        value={editFormData.website}
                        onChange={(e) => setEditFormData({ ...editFormData, website: e.target.value })}
                        className="bg-slate-50 border-line"
                        placeholder="https://example.com"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Facebook URL</Label>
                      <Input
                        value={editFormData.facebook || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, facebook: e.target.value })}
                        placeholder="https://facebook.com/..."
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Instagram URL</Label>
                      <Input
                        value={editFormData.instagram || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, instagram: e.target.value })}
                        placeholder="https://instagram.com/..."
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">LinkedIn URL</Label>
                      <Input
                        value={editFormData.linkedin || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, linkedin: e.target.value })}
                        placeholder="https://linkedin.com/company/..."
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">YouTube URL</Label>
                      <Input
                        value={editFormData.youtube || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, youtube: e.target.value })}
                        placeholder="https://youtube.com/@..."
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <Label className="text-xs font-bold uppercase text-slate-custom">About / Bio</Label>
                      <Textarea
                        value={editFormData.about}
                        onChange={(e) => setEditFormData({ ...editFormData, about: e.target.value })}
                        rows={4}
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <MultiPhotoUpload
                        label="Company Photos"
                        description="Upload showcase gallery photos of office facilities, team, or completed installations."
                        urls={Array.isArray(editFormData.photos) ? editFormData.photos : []}
                        onChange={(newUrls) => setEditFormData({ ...editFormData, photos: newUrls })}
                        folder="epc-photos"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <MultiDocumentUpload
                        label="Solar Certification Documents"
                        description="Upload solar certifications, OEM authorization letters, or technical accreditations."
                        urls={Array.isArray(editFormData.solarCertDocuments) ? editFormData.solarCertDocuments : []}
                        onChange={(newUrls) => setEditFormData({ ...editFormData, solarCertDocuments: newUrls })}
                        folder="epc-brand-certs"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <MultiDocumentUpload
                        label="Company Licence & Legal Documents"
                        description="Upload AEDB Licence, PEC License, SECP incorporation, or NTN tax certificates."
                        urls={Array.isArray(editFormData.licenceDocuments) ? editFormData.licenceDocuments : []}
                        onChange={(newUrls) => setEditFormData({ ...editFormData, licenceDocuments: newUrls })}
                        folder="epc-documents"
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* EDIT TAB 2: BRANDS & SECTORS */}
                <TabsContent value="brands" className="mt-6 space-y-4">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Sectors (Comma Separated)</Label>
                      <Input
                        value={editFormData.sectors}
                        onChange={(e) => setEditFormData({ ...editFormData, sectors: e.target.value })}
                        placeholder="Residential, Commercial, Industrial, Agriculture"
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Certifications (Comma Separated)</Label>
                      <Input
                        value={editFormData.certifications}
                        onChange={(e) => setEditFormData({ ...editFormData, certifications: e.target.value })}
                        placeholder="AEDB Licence, PEC Licence"
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Solar Panel Brands (Comma Separated)</Label>
                      <Input
                        value={editFormData.solarBrands}
                        onChange={(e) => setEditFormData({ ...editFormData, solarBrands: e.target.value })}
                        placeholder="Longi, Jinko, Canadian Solar, Trina"
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Inverter Brands (Comma Separated)</Label>
                      <Input
                        value={editFormData.inverterBrands}
                        onChange={(e) => setEditFormData({ ...editFormData, inverterBrands: e.target.value })}
                        placeholder="Huawei, GoodWe, Sungrow, Growatt, Inverex"
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold uppercase text-slate-custom">Battery Brands (Comma Separated)</Label>
                      <Input
                        value={editFormData.batteryBrands}
                        onChange={(e) => setEditFormData({ ...editFormData, batteryBrands: e.target.value })}
                        placeholder="Pylontech, Narada, BYD, Soluna"
                        className="bg-slate-50 border-line"
                      />
                    </div>

                    <div className="pt-4 border-t border-line space-y-4">
                      <h4 className="text-sm font-bold text-ink">Inverter & Battery Brand Certifications</h4>
                      <MultiDocumentUpload
                        label="Inverter Certification Documents"
                        description="Certificates of training or authorization from GoodWe, Huawei, Sungrow, Growatt, etc."
                        urls={Array.isArray(editFormData.inverterCertDocuments) ? editFormData.inverterCertDocuments : []}
                        onChange={(newUrls) => setEditFormData({ ...editFormData, inverterCertDocuments: newUrls })}
                        folder="epc-brand-certs"
                      />
                      <MultiDocumentUpload
                        label="Battery Certification Documents"
                        description="Certificates of training or authorization from Pylontech, BYD, Narada, etc."
                        urls={Array.isArray(editFormData.batteryCertDocuments) ? editFormData.batteryCertDocuments : []}
                        onChange={(newUrls) => setEditFormData({ ...editFormData, batteryCertDocuments: newUrls })}
                        folder="epc-brand-certs"
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* EDIT TAB 3: TEAM MEMBERS */}
                <TabsContent value="team" className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Manage Team Members</h4>
                      <p className="text-xs text-slate-custom">Add, edit, or remove executive and engineering team members.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditTeam([...editTeam, { name: "", designation: "", linkedIn: "", imageUrl: "" }])}
                      className="gap-1.5 text-xs font-bold rounded-xl border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Team Member
                    </Button>
                  </div>

                  {editTeam.length === 0 ? (
                    <p className="text-xs text-slate-custom py-6 text-center border border-dashed border-line rounded-xl">No team members added yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {editTeam.map((member, idx) => (
                        <div key={idx} className="p-4 border border-line rounded-2xl bg-slate-50/50 relative grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-center">
                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Member Name</Label>
                            <Input
                              value={member.name}
                              onChange={(e) => {
                                const copy = [...editTeam];
                                copy[idx].name = e.target.value;
                                setEditTeam(copy);
                              }}
                              placeholder="e.g. Ali Ahmed"
                              className="bg-white border-line h-9 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">Designation</Label>
                            <Input
                              value={member.designation}
                              onChange={(e) => {
                                const copy = [...editTeam];
                                copy[idx].designation = e.target.value;
                                setEditTeam(copy);
                              }}
                              placeholder="e.g. Lead Solar Engineer"
                              className="bg-white border-line h-9 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <Label className="text-[10px] uppercase font-bold text-slate-custom">LinkedIn URL</Label>
                            <Input
                              value={member.linkedIn}
                              onChange={(e) => {
                                const copy = [...editTeam];
                                copy[idx].linkedIn = e.target.value;
                                setEditTeam(copy);
                              }}
                              placeholder="https://linkedin.com/in/..."
                              className="bg-white border-line h-9 text-xs"
                            />
                          </div>

                          <div className="flex items-center gap-2 pt-4 sm:pt-0">
                            <div className="space-y-1 flex-1 min-w-0">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Photo</Label>
                              <SinglePhotoUpload
                                value={member.imageUrl}
                                onChange={(url) => {
                                  const copy = [...editTeam];
                                  copy[idx].imageUrl = url;
                                  setEditTeam(copy);
                                }}
                                folder="epc-team"
                                title={member.name ? `${member.name} - Photo` : `Team Member #${idx + 1}`}
                              />
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditTeam(editTeam.filter((_, i) => i !== idx))}
                              className="h-9 px-2 text-rose-600 hover:bg-rose-50 rounded-lg mt-4 shrink-0"
                              title="Delete team member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* EDIT TAB 4: ADDITIONAL OFFICES */}
                <TabsContent value="offices" className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Manage Office Locations</h4>
                      <p className="text-xs text-slate-custom">Add or edit additional office branches across cities.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditOffices([...editOffices, { city: "", officeNumber: "", address: "", block: "", area: "", country: "Pakistan" }])}
                      className="gap-1.5 text-xs font-bold rounded-xl border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Office Location
                    </Button>
                  </div>

                  {editOffices.length === 0 ? (
                    <p className="text-xs text-slate-custom py-6 text-center border border-dashed border-line rounded-xl">No additional office locations added.</p>
                  ) : (
                    <div className="space-y-3">
                      {editOffices.map((office, idx) => (
                        <div key={idx} className="p-4 border border-line rounded-2xl bg-slate-50/50 space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-center">
                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">City *</Label>
                              <Input
                                value={office.city}
                                onChange={(e) => {
                                  const copy = [...editOffices];
                                  copy[idx].city = e.target.value;
                                  setEditOffices(copy);
                                }}
                                placeholder="e.g. Lahore"
                                className="bg-white border-line h-9 text-xs"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Office # / Address</Label>
                              <Input
                                value={office.officeNumber}
                                onChange={(e) => {
                                  const copy = [...editOffices];
                                  copy[idx].officeNumber = e.target.value;
                                  setEditOffices(copy);
                                }}
                                placeholder="e.g. Office 302, Building A"
                                className="bg-white border-line h-9 text-xs"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Block / Phase</Label>
                              <Input
                                value={office.block}
                                onChange={(e) => {
                                  const copy = [...editOffices];
                                  copy[idx].block = e.target.value;
                                  setEditOffices(copy);
                                }}
                                placeholder="e.g. Block D"
                                className="bg-white border-line h-9 text-xs"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Area / Sector</Label>
                              <Input
                                value={office.area}
                                onChange={(e) => {
                                  const copy = [...editOffices];
                                  copy[idx].area = e.target.value;
                                  setEditOffices(copy);
                                }}
                                placeholder="e.g. Gulberg III"
                                className="bg-white border-line h-9 text-xs"
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-line/60 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 flex-1">
                              <div className="w-full sm:w-64">
                                <Input
                                  value={office.coordinates || ""}
                                  onChange={(e) => {
                                    const copy = [...editOffices];
                                    copy[idx].coordinates = e.target.value;
                                    setEditOffices(copy);
                                  }}
                                  placeholder="Coordinates (e.g. 31.4805, 74.3286)"
                                  className="bg-white border-line h-8 text-xs font-mono"
                                />
                              </div>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setMapPickerTarget({
                                  type: "office",
                                  index: idx,
                                  coordinates: office.coordinates || "",
                                  city: office.city || office.area || "Lahore",
                                  label: `${office.city || 'Office'} Branch Location`
                                })}
                                className="h-8 px-3 text-xs font-bold rounded-lg bg-[#FBF9F4] hover:bg-[#F3EEDF] border-line text-navy-deep gap-1.5 cursor-pointer shadow-sm"
                              >
                                <MapPin className="w-3.5 h-3.5 text-amber" />
                                {office.coordinates ? "Change Pin" : "Pick on map"}
                              </Button>

                              {office.coordinates && (
                                <a
                                  href={`https://maps.google.com/?q=${office.coordinates}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-slate-custom hover:text-amber-deep flex items-center gap-1 font-semibold underline"
                                >
                                  <span>View on Google Maps</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditOffices(editOffices.filter((_, i) => i !== idx))}
                              className="h-8 px-2.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove Location
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* EDIT TAB 5: COMPLETED PROJECTS */}
                <TabsContent value="projects" className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-ink">Manage Completed Projects</h4>
                      <p className="text-xs text-slate-custom">Add, edit, or remove project portfolio items.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditProjects([
                          ...editProjects,
                          {
                            name: "",
                            customerName: "",
                            companyName: "",
                            installationDate: "",
                            city: "",
                            country: "Pakistan",
                            systemSize: "",
                            description: "",
                            youtubeUrl: "",
                          },
                        ])
                      }
                      className="gap-1.5 text-xs font-bold rounded-xl border-line"
                    >
                      <Plus className="w-3.5 h-3.5 text-amber" /> Add Project
                    </Button>
                  </div>

                  {editProjects.length === 0 ? (
                    <p className="text-xs text-slate-custom py-6 text-center border border-dashed border-line rounded-xl">No projects added yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {editProjects.map((proj, idx) => (
                        <div key={idx} className="p-4 border border-line rounded-2xl bg-slate-50/50 space-y-3 relative">
                          <button
                            type="button"
                            onClick={() => setEditProjects(editProjects.filter((_, i) => i !== idx))}
                            className="absolute right-3 top-3 text-rose-600 hover:bg-rose-50 p-1 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div className="space-y-1">
                                <Label className="text-[10px] uppercase font-bold text-slate-custom">Project / Company Name *</Label>
                                <Input
                                  value={proj.name}
                                  onChange={(e) => {
                                    const copy = [...editProjects];
                                    copy[idx].name = e.target.value;
                                    setEditProjects(copy);
                                  }}
                                  placeholder="e.g. 50kW Commercial Solar"
                                  className="bg-white border-line h-9 text-xs font-bold"
                                />
                              </div>

                              <div className="space-y-1">
                                <Label className="text-[10px] uppercase font-bold text-slate-custom">Client / Customer Name</Label>
                                <Input
                                  value={proj.customerName}
                                  onChange={(e) => {
                                    const copy = [...editProjects];
                                    copy[idx].customerName = e.target.value;
                                    setEditProjects(copy);
                                  }}
                                  placeholder="e.g. Tariq Textiles / CM Punjab"
                                  className="bg-white border-line h-9 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <Label className="text-[10px] uppercase font-bold text-slate-custom">System Size</Label>
                                <Input
                                  value={proj.systemSize}
                                  onChange={(e) => {
                                    const copy = [...editProjects];
                                    copy[idx].systemSize = e.target.value;
                                    setEditProjects(copy);
                                  }}
                                  placeholder="e.g. 20kW Hybrid / 2kW"
                                  className="bg-white border-line h-9 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <Label className="text-[10px] uppercase font-bold text-slate-custom">Installation Date</Label>
                                <Input
                                  value={proj.installationDate}
                                  onChange={(e) => {
                                    const copy = [...editProjects];
                                    copy[idx].installationDate = e.target.value;
                                    setEditProjects(copy);
                                  }}
                                  placeholder="e.g. 2025 / Jan 2024"
                                  className="bg-white border-line h-9 text-xs"
                                />
                              </div>
                            </div>

                            {/* MULTI CITIES SELECTOR FOR PROJECT */}
                            <div>
                              <MultiCitySelect
                                label="Project Location(s) & Coverage"
                                description="Specify multiple cities or select 'All Over Pakistan' for nationwide rollout."
                                value={
                                  Array.isArray(proj.cities) && proj.cities.length > 0
                                    ? proj.cities
                                    : (proj.city ? proj.city.split(',').map((s) => s.trim()).filter(Boolean) : [])
                                }
                                onChange={(cities) => {
                                  const copy = [...editProjects];
                                  copy[idx].cities = cities;
                                  copy[idx].city = cities.join(', ');
                                  setEditProjects(copy);
                                }}
                                compact={true}
                              />
                            </div>

                            <div className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-slate-custom">Project Description</Label>
                              <Textarea
                                value={proj.description}
                                onChange={(e) => {
                                  const copy = [...editProjects];
                                  copy[idx].description = e.target.value;
                                  setEditProjects(copy);
                                }}
                                rows={2}
                                placeholder="Brief project summary, scope, equipment details..."
                                className="bg-white border-line text-xs"
                              />
                            </div>

                            {/* PROJECT MEDIA UPLOAD: 3 PICTURES (10MB LIMIT, COMPRESSED) + 1 VIDEO (100MB LIMIT) */}
                            <ProjectMediaUpload
                              images={proj.images || []}
                              onImagesChange={(images) => {
                                const copy = [...editProjects];
                                copy[idx].images = images;
                                setEditProjects(copy);
                              }}
                              videoUrl={(proj.videos && proj.videos[0]) || ""}
                              onVideoChange={(vUrl) => {
                                const copy = [...editProjects];
                                copy[idx].videos = vUrl ? [vUrl] : [];
                                setEditProjects(copy);
                              }}
                              youtubeUrl={proj.youtubeUrl || ""}
                              onYoutubeChange={(yUrl) => {
                                const copy = [...editProjects];
                                copy[idx].youtubeUrl = yUrl;
                                setEditProjects(copy);
                              }}
                              projectIndex={idx}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <DialogFooter className="pt-4 border-t border-line gap-2">
                <Button type="button" variant="outline" onClick={() => setEditEpc(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isUpdating} className="bg-amber text-ink hover:bg-amber/90 font-bold">
                  {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save All Changes
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {mapPickerTarget && (
        <LocationPickerModal
          isOpen={true}
          onClose={() => setMapPickerTarget(null)}
          initialCoordinates={mapPickerTarget.coordinates}
          defaultCity={mapPickerTarget.city}
          locationLabel={mapPickerTarget.label || "Office Location"}
          onSave={(coords) => {
            if (mapPickerTarget.type === "main") {
              setEditFormData((prev: any) => ({ ...prev, coordinates: coords }));
            } else if (mapPickerTarget.type === "office" && mapPickerTarget.index !== undefined) {
              const copy = [...editOffices];
              copy[mapPickerTarget.index].coordinates = coords;
              setEditOffices(copy);
            }
            setMapPickerTarget(null);
          }}
        />
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete EPC Installer
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-custom pt-2">
              Are you sure you want to delete <strong className="text-ink">{deleteTarget?.companyName}</strong>? This action will permanently remove their profile, associated account, media, and projects.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-4 border-t border-line gap-2 mt-4">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              {isDeleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
