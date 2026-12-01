"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserCheck,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  FileText,
  Mail,
  Briefcase,
  Linkedin,
  Facebook,
  Instagram,
  Twitter,
  Music,
  ExternalLink,
  Loader2,
  AlertTriangle,
  Clock,
  Check,
  Globe,
  Filter,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  adminUpdateWriterFull,
  adminUpdateWriterStatusAction,
  deleteWriterAction,
  getWriterFullDetails,
} from "@/lib/actions/admin-writer-actions";
import { getWriterCompleteness } from "@/lib/utils/completeness";
import { useRouter } from "next/navigation";
import { UploadZone } from "@/components/ui/upload-zone";
import { useR2Upload } from "@/lib/hooks/use-r2-upload";
import { SortableHeader, SortDirection } from "@/components/dashboard/sortable-header";

export interface WriterListItem {
  id: string;
  userId: string;
  name: string;
  pictureUrl: string | null;
  designation: string | null;
  bio: string | null;
  socialLinks: any;
  status: "draft" | "pending_review" | "changes_requested" | "approved";
  adminFeedback: string | null;
  createdAt: Date;
  updatedAt: Date;
  userEmail: string;
  userIsActive: boolean;
  articlesCount: number;
}

export function WriterTableClient({ initialWriters }: { initialWriters: WriterListItem[] }) {
  const router = useRouter();
  const [writers, setWriters] = useState<WriterListItem[]>(initialWriters);

  useEffect(() => {
    setWriters(initialWriters);
  }, [initialWriters]);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [completenessFilter, setCompletenessFilter] = useState<"all" | "ready" | "incomplete">("all");
  const [sortKey, setSortKey] = useState<"author" | "articles" | "status" | "completeness" | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  const handleSort = (key: "author" | "articles" | "status" | "completeness") => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  // View modal state
  const [viewingWriter, setViewingWriter] = useState<any | null>(null);
  const [isViewLoading, setIsViewLoading] = useState(false);

  // Edit modal state
  const [editingWriter, setEditingWriter] = useState<any | null>(null);
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Delete modal state
  const [deletingWriter, setDeletingWriter] = useState<WriterListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingLiveId, setTogglingLiveId] = useState<string | null>(null);

  const handleToggleLive = async (w: WriterListItem) => {
    const nextStatus = w.status === "approved" ? "draft" : "approved";
    setTogglingLiveId(w.id);
    try {
      const res = await adminUpdateWriterStatusAction(w.id, nextStatus);
      if (res.success) {
        setWriters((prev) =>
          prev.map((item) => (item.id === w.id ? { ...item, status: nextStatus } : item))
        );
        toast.success(
          nextStatus === "approved"
            ? `${w.name} is now Live`
            : `${w.name} unpublished (moved to Draft)`
        );
        router.refresh();
      } else {
        toast.error(res.message || "Failed to update writer status");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update writer status");
    } finally {
      setTogglingLiveId(null);
    }
  };

  // Edit form state
  const { uploadFile, isUploading: isUploadingAvatar } = useR2Upload();
  const [editName, setEditName] = useState("");
  const [editDesignation, setEditDesignation] = useState("");
  const [editPictureUrl, setEditPictureUrl] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editStatus, setEditStatus] = useState<"draft" | "pending_review" | "changes_requested" | "approved">("approved");
  const [editAdminFeedback, setEditAdminFeedback] = useState("");
  const [editLinkedin, setEditLinkedin] = useState("");
  const [editFacebook, setEditFacebook] = useState("");
  const [editInstagram, setEditInstagram] = useState("");
  const [editTwitter, setEditTwitter] = useState("");
  const [editTiktok, setEditTiktok] = useState("");

  const handleAvatarUpload = async (file: File) => {
    try {
      const { publicUrl } = await uploadFile(file, "writer-avatars");
      setEditPictureUrl(publicUrl);
      toast.success("Author avatar uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload avatar");
    }
  };

  const editWords = editBio.trim() ? editBio.trim().split(/\s+/).filter(Boolean) : [];
  const editWordCount = editWords.length;

  // Filtering & Sorting
  const filteredWriters = writers
    .filter((w) => {
      const matchesSearch =
        w.name.toLowerCase().includes(search.toLowerCase()) ||
        w.userEmail.toLowerCase().includes(search.toLowerCase()) ||
        (w.designation && w.designation.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus =
        selectedStatus === "all" ||
        (selectedStatus === "approved" && w.status === "approved") ||
        (selectedStatus === "pending" && w.status === "pending_review") ||
        (selectedStatus === "changes" && w.status === "changes_requested") ||
        (selectedStatus === "draft" && w.status === "draft");

      const { score } = getWriterCompleteness(w);
      const matchesCompleteness =
        completenessFilter === "all"
          ? true
          : completenessFilter === "ready"
          ? score >= 80
          : score < 80;

      return matchesSearch && matchesStatus && matchesCompleteness;
    })
    .sort((a, b) => {
      if (!sortKey) return 0;
      const dir = sortDir === "asc" ? 1 : -1;
      switch (sortKey) {
        case "author":
          return a.name.localeCompare(b.name) * dir;
        case "articles":
          return ((a.articlesCount || 0) - (b.articlesCount || 0)) * dir;
        case "status":
          return (a.status || "").localeCompare(b.status || "") * dir;
        case "completeness": {
          const scoreA = getWriterCompleteness(a).score;
          const scoreB = getWriterCompleteness(b).score;
          return (scoreA - scoreB) * dir;
        }
        default:
          return 0;
      }
    });

  const handleOpenView = async (w: WriterListItem) => {
    setIsViewLoading(true);
    setViewingWriter(w);
    try {
      const details = await getWriterFullDetails(w.id);
      if (details) {
        setViewingWriter(details);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsViewLoading(false);
    }
  };

  const handleOpenEdit = async (w: WriterListItem) => {
    setIsEditLoading(true);
    try {
      const details = await getWriterFullDetails(w.id);
      const data = details || w;
      setEditingWriter(data);
      setEditName(data.name || "");
      setEditDesignation(data.designation || "");
      setEditPictureUrl(data.pictureUrl || "");
      setEditBio(data.bio || "");
      setEditStatus(data.status || "approved");
      setEditAdminFeedback(data.adminFeedback || "");
      setEditLinkedin(data.socialLinks?.linkedin || "");
      setEditFacebook(data.socialLinks?.facebook || "");
      setEditInstagram(data.socialLinks?.instagram || "");
      setEditTwitter(data.socialLinks?.twitter || "");
      setEditTiktok(data.socialLinks?.tiktok || "");
    } catch (err) {
      toast.error("Failed to load writer details for editing");
    } finally {
      setIsEditLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingWriter) return;
    if (!editName.trim()) {
      toast.error("Author name cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      const socialLinks = {
        ...(editLinkedin.trim() ? { linkedin: editLinkedin.trim() } : {}),
        ...(editFacebook.trim() ? { facebook: editFacebook.trim() } : {}),
        ...(editInstagram.trim() ? { instagram: editInstagram.trim() } : {}),
        ...(editTwitter.trim() ? { twitter: editTwitter.trim() } : {}),
        ...(editTiktok.trim() ? { tiktok: editTiktok.trim() } : {}),
      };

      const res = await adminUpdateWriterFull(editingWriter.id, {
        name: editName.trim(),
        designation: editDesignation.trim() || null,
        pictureUrl: editPictureUrl.trim() || null,
        bio: editBio.trim() || null,
        status: editStatus,
        adminFeedback: editAdminFeedback.trim() || null,
        socialLinks,
      });

      if (res.success) {
        toast.success(res.message);
        setWriters((prev) =>
          prev.map((item) =>
            item.id === editingWriter.id
              ? {
                  ...item,
                  name: editName.trim(),
                  designation: editDesignation.trim() || null,
                  pictureUrl: editPictureUrl.trim() || null,
                  bio: editBio.trim() || null,
                  status: editStatus,
                  socialLinks,
                }
              : item
          )
        );
        setEditingWriter(null);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to update writer");
      }
    } catch (err: any) {
      toast.error(err?.message || "An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingWriter) return;
    setIsDeleting(true);
    try {
      const res = await deleteWriterAction(deletingWriter.id, deletingWriter.userId);
      if (res.success) {
        toast.success(res.message);
        setWriters((prev) => prev.filter((w) => w.id !== deletingWriter.id));
        setDeletingWriter(null);
        router.refresh();
      } else {
        toast.error(res.message || "Failed to delete writer");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete writer");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="space-y-3 bg-white p-4 rounded-2xl border border-line shadow-sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-custom absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search author name, email, or designation..."
              className="pl-10 h-10 rounded-xl bg-slate-50 border-line text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-custom" />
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
            </div>

            {(search || selectedStatus !== "all" || completenessFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setSelectedStatus("all");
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
            { label: "All Writers", val: "all" },
            { label: "Approved", val: "approved" },
            { label: "In Review", val: "pending" },
            { label: "Changes Needed", val: "changes" },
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

      {/* Table */}
      <div className="bg-white border border-line rounded-3xl overflow-hidden shadow-sm">
        {filteredWriters.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <UserCheck className="w-12 h-12 text-slate-custom/40 mx-auto" />
            <h3 className="font-bold text-base text-ink">No Writers Found</h3>
            <p className="text-xs text-slate-custom">
              {search || selectedStatus !== "all"
                ? "Try adjusting your search query."
                : "No contributing writers onboarded yet. Use the Onboard New Writer tab to register authors."}
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop Data Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[850px]">
                <thead>
                  <tr className="bg-paper/70 border-b border-line text-[11px] font-bold uppercase tracking-wider text-slate-500 font-ibm-plex-mono">
                    <SortableHeader label="Author" sortKey="author" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="p-5" />
                    <th className="p-5">Designation</th>
                    <SortableHeader label="Articles" sortKey="articles" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} align="right" className="p-5" />
                    <th className="p-5">Social Handles</th>
                    <SortableHeader label="Status" sortKey="status" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="p-5" />
                    <SortableHeader label="Completeness" sortKey="completeness" activeSortKey={sortKey} sortDir={sortDir} onSort={handleSort} align="right" className="p-5" />
                    <th className="p-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredWriters.map((w) => {
                    const isApproved = w.status === "approved";
                    const isPending = w.status === "pending_review";
                    const isChangesReq = w.status === "changes_requested";
                    const { score, missing } = getWriterCompleteness(w);
                    const scoreBadgeClass =
                      score >= 80
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : score >= 50
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-rose-50 text-rose-700 border-rose-200";
                    const barColorClass =
                      score >= 80 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-rose-500";

                    const socials = w.socialLinks || {};
                    const hasAnySocial = Object.keys(socials).length > 0;

                    return (
                      <tr key={w.id} className="hover:bg-paper/40 transition-colors group">
                        <td className="p-5">
                          <div className="flex items-center gap-3.5">
                            <Avatar className="h-11 w-11 rounded-xl border border-line bg-white shadow-xs shrink-0">
                              <AvatarImage src={w.pictureUrl || undefined} className="object-cover" />
                              <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-xl text-xs">
                                {w.name.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-navy-deep group-hover:text-amber transition-colors">{w.name}</span>
                                {isApproved && (
                                  <span title="Approved Contributing Writer">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-custom line-clamp-1 font-ibm-plex-mono">{w.userEmail}</p>
                            </div>
                          </div>
                        </td>

                        <td className="p-5 text-xs text-slate-custom max-w-[240px]">
                          <p className="font-semibold text-navy-deep line-clamp-1">{w.designation || "Contributing Columnist"}</p>
                          {w.bio && <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{w.bio}</p>}
                        </td>

                        <td className="p-5 text-right tabular-nums">
                          <span className="inline-flex items-center justify-end gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold font-ibm-plex-mono bg-amber/10 text-amber-deep border border-amber/20">
                            <FileText className="w-3.5 h-3.5 text-amber" /> {w.articlesCount || 0} Articles
                          </span>
                        </td>

                        <td className="p-5">
                          {hasAnySocial ? (
                            <div className="flex items-center gap-2 text-slate-400">
                              {socials.linkedin && (
                                <a href={socials.linkedin} target="_blank" rel="noreferrer" title="LinkedIn" className="hover:text-blue-600 transition-colors">
                                  <Linkedin className="w-4 h-4" />
                                </a>
                              )}
                              {socials.twitter && (
                                <a href={socials.twitter} target="_blank" rel="noreferrer" title="Twitter" className="hover:text-sky-500 transition-colors">
                                  <Twitter className="w-4 h-4" />
                                </a>
                              )}
                              {socials.facebook && (
                                <a href={socials.facebook} target="_blank" rel="noreferrer" title="Facebook" className="hover:text-blue-700 transition-colors">
                                  <Facebook className="w-4 h-4" />
                                </a>
                              )}
                              {socials.instagram && (
                                <a href={socials.instagram} target="_blank" rel="noreferrer" title="Instagram" className="hover:text-pink-600 transition-colors">
                                  <Instagram className="w-4 h-4" />
                                </a>
                              )}
                              {socials.tiktok && (
                                <a href={socials.tiktok} target="_blank" rel="noreferrer" title="TikTok" className="hover:text-navy-deep transition-colors">
                                  <Music className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic font-mono">None</span>
                          )}
                        </td>

                        <td className="p-5">
                          {isApproved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3" /> Live
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold font-ibm-plex-mono uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3 text-amber" /> In Review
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

                        <td className="p-5 text-right tabular-nums">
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
                            {!isApproved ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={togglingLiveId === w.id}
                                onClick={() => handleToggleLive(w)}
                                title="Set Writer Live"
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold gap-1 text-navy-deep hover:text-teal hover:bg-teal/10 transition-colors"
                              >
                                {togglingLiveId === w.id ? (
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
                                disabled={togglingLiveId === w.id}
                                onClick={() => handleToggleLive(w)}
                                title="Unpublish writer (move to Draft)"
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold gap-1 text-slate-500 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                              >
                                {togglingLiveId === w.id ? (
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
                              onClick={() => handleOpenView(w)}
                              title="View Author Profile"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-navy-deep hover:bg-slate-100 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(w)}
                              title="Edit Profile"
                              className="h-8 w-8 rounded-lg text-slate-400 hover:text-amber-deep hover:bg-amber/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingWriter(w)}
                              title="Delete Writer"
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
              {filteredWriters.map((w) => {
                const isApproved = w.status === "approved";
                const isPending = w.status === "pending_review";
                const isChangesReq = w.status === "changes_requested";

                return (
                  <div key={w.id} className="p-4 space-y-3 bg-white hover:bg-paper/30 transition-colors">
                    {/* Top Row: Avatar + Name + Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-10 w-10 border border-line shadow-xs rounded-xl shrink-0">
                          <AvatarImage src={w.pictureUrl || undefined} className="object-cover" />
                          <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-xl text-xs">
                            {w.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-navy-deep font-space-grotesk truncate">{w.name}</h4>
                          <p className="text-[11px] text-slate-custom font-mono truncate">{w.userEmail}</p>
                        </div>
                      </div>
                      <div>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            <Check className="w-3 h-3" /> Approved
                          </span>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                            In Review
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
                        <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Designation</span>
                        <span className="font-semibold text-navy-deep truncate block">{w.designation || "Columnist"}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold text-slate-400 block">Articles Published</span>
                        <span className="font-semibold text-navy-deep truncate block">{w.articlesCount || 0} Articles</span>
                      </div>
                    </div>

                    {/* Bottom Row: Actions */}
                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-line/40">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenView(w)}
                        className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-navy-deep hover:bg-slate-100 rounded-lg gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(w)}
                        className="h-8 px-2.5 text-xs font-bold text-slate-500 hover:text-amber-deep hover:bg-amber/10 rounded-lg gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5 text-amber-600" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingWriter(w)}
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

      {/* VIEW WRITER PROFILE DIALOG */}
      <Dialog open={!!viewingWriter} onOpenChange={(open) => !open && setViewingWriter(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 md:p-8">
          {viewingWriter && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 border-b border-line pb-6">
                <Avatar className="h-16 w-16 rounded-2xl border border-line bg-white shadow-md shrink-0">
                  <AvatarImage src={viewingWriter.pictureUrl || undefined} className="object-cover" />
                  <AvatarFallback className="bg-amber/15 text-amber-deep font-bold rounded-2xl text-lg">
                    {viewingWriter.name?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-ink">{viewingWriter.name}</h2>
                    {viewingWriter.status === "approved" && (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-custom mt-0.5">{viewingWriter.designation || "Contributing Writer"}</p>
                  <p className="text-xs text-slate-custom font-mono mt-0.5">{viewingWriter.userEmail}</p>
                </div>
              </div>

              {/* Bio */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-line space-y-2">
                <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Author Biography</span>
                <p className="text-xs text-ink leading-relaxed whitespace-pre-line">
                  {viewingWriter.bio || "No biography provided yet."}
                </p>
              </div>

              {/* Social handles */}
              {viewingWriter.socialLinks && Object.keys(viewingWriter.socialLinks).length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">Connected Handles</span>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {Object.entries(viewingWriter.socialLinks).map(([k, val]: [string, any]) => (
                      <a
                        key={k}
                        href={val}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-slate-50 border border-line text-slate-custom hover:text-ink hover:border-slate-300 font-bold capitalize flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3 h-3" /> {k}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Articles */}
              {viewingWriter.articles && viewingWriter.articles.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="font-bold uppercase tracking-wider text-slate-custom text-[10px]">
                    Authored Articles ({viewingWriter.articles.length})
                  </span>
                  <div className="space-y-2">
                    {viewingWriter.articles.map((art: any) => (
                      <div key={art.id} className="p-3 bg-white border border-line rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-ink">{art.title}</p>
                          <p className="text-slate-custom text-[11px]">{art.category}</p>
                        </div>
                        {art.isPublished && art.slug && (
                          <Button asChild variant="ghost" size="sm" className="h-7 text-xs font-bold gap-1 text-teal">
                            <Link href={`/news/${art.slug}`} target="_blank">
                              <Eye className="w-3.5 h-3.5" /> View
                            </Link>
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT WRITER PROFILE DIALOG */}
      <Dialog open={!!editingWriter} onOpenChange={(open) => !open && setEditingWriter(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 md:p-8">
          <DialogHeader className="border-b border-line pb-4">
            <DialogTitle className="text-xl font-bold text-ink flex items-center gap-2">
              <Pencil className="w-5 h-5 text-amber" /> Edit Writer Profile
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-custom">
              Update author credentials, professional title, bio, and editorial approval status.
            </DialogDescription>
          </DialogHeader>

          {editingWriter && (
            <div className="space-y-4 pt-4 text-xs">
              <div className="space-y-1.5">
                <Label className="font-bold text-slate-custom uppercase">Author Name *</Label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 rounded-xl bg-slate-50 text-sm font-semibold border-line"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-bold text-slate-custom uppercase">Professional Designation</Label>
                <Input
                  value={editDesignation}
                  onChange={(e) => setEditDesignation(e.target.value)}
                  className="h-10 rounded-xl bg-slate-50 text-sm border-line"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-bold text-slate-custom uppercase">Author Headshot Photo</Label>
                <UploadZone
                  onUpload={handleAvatarUpload}
                  isUploading={isUploadingAvatar}
                  value={editPictureUrl}
                  title="Upload Author Photo"
                  description="PNG or JPG format, square aspect ratio recommended"
                  accept="image/*"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label className="font-bold text-slate-custom uppercase">Author Bio</Label>
                  <span className={`text-[11px] font-mono font-bold ${editWordCount >= 50 && editWordCount <= 100 ? "text-emerald-600" : "text-amber-800"}`}>
                    {editWordCount} words (50–100 recommended)
                  </span>
                </div>
                <Textarea
                  rows={4}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="rounded-xl bg-slate-50 text-xs border-line leading-relaxed"
                />
              </div>

              {/* Status & Feedback */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-line space-y-3">
                <div className="space-y-1">
                  <Label className="font-bold text-ink">Editorial Approval Status</Label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full h-9 rounded-xl bg-white border border-line text-xs font-bold px-2"
                  >
                    <option value="approved">Approved (Can write & be assigned articles)</option>
                    <option value="pending_review">Pending Review</option>
                    <option value="changes_requested">Changes Requested</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="font-bold text-slate-custom text-[11px] uppercase">Admin Feedback / Review Notes</Label>
                  <Textarea
                    rows={2}
                    value={editAdminFeedback}
                    onChange={(e) => setEditAdminFeedback(e.target.value)}
                    placeholder="Feedback notes visible to the author on what changes are needed..."
                    className="rounded-xl bg-white text-xs border-line"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="space-y-2 pt-2">
                <Label className="font-bold text-slate-custom uppercase">Social Handles</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    placeholder="LinkedIn URL"
                    value={editLinkedin}
                    onChange={(e) => setEditLinkedin(e.target.value)}
                    className="h-9 bg-slate-50 text-xs border-line rounded-xl"
                  />
                  <Input
                    placeholder="X (Twitter) URL"
                    value={editTwitter}
                    onChange={(e) => setEditTwitter(e.target.value)}
                    className="h-9 bg-slate-50 text-xs border-line rounded-xl"
                  />
                  <Input
                    placeholder="Facebook URL"
                    value={editFacebook}
                    onChange={(e) => setEditFacebook(e.target.value)}
                    className="h-9 bg-slate-50 text-xs border-line rounded-xl"
                  />
                  <Input
                    placeholder="Instagram URL"
                    value={editInstagram}
                    onChange={(e) => setEditInstagram(e.target.value)}
                    className="h-9 bg-slate-50 text-xs border-line rounded-xl"
                  />
                  <Input
                    placeholder="TikTok URL"
                    value={editTiktok}
                    onChange={(e) => setEditTiktok(e.target.value)}
                    className="h-9 bg-slate-50 text-xs border-line rounded-xl sm:col-span-2"
                  />
                </div>
              </div>

              <DialogFooter className="border-t border-line pt-4 flex gap-3">
                <Button variant="outline" onClick={() => setEditingWriter(null)} className="rounded-xl font-bold">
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
      <Dialog open={!!deletingWriter} onOpenChange={(open) => !open && setDeletingWriter(null)}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Delete Writer Profile?</h3>
              <p className="text-xs text-slate-custom mt-1 leading-relaxed">
                Are you sure you want to delete <strong>{deletingWriter?.name}</strong>? Their author credentials and login account will be permanently removed.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setDeletingWriter(null)}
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
