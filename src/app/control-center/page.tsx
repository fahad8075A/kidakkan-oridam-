"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Flag,
  LogOut,
  MessageSquareWarning,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  UserCog,
  Users,
} from "lucide-react";
import { BRAND_NAME, USER_ROLES } from "@/lib/brand";
import { formatINR, formatRelativeTime, formatShortDate } from "@/lib/format";
import { useApp } from "@/components/Providers";
import { EmptyState, ErrorState, LoadingSpinner } from "@/components/States";

type Section =
  | "overview"
  | "users"
  | "hosts"
  | "listings"
  | "reported_listings"
  | "reported_users"
  | "reviews"
  | "complaints"
  | "audit"
  | "settings"
  | "admins";

interface OverviewData {
  actor: { id: string; name: string; role: string };
  stats: {
    totalUsers: number;
    totalHosts: number;
    totalListings: number;
    activeListings: number;
    pendingListings: number;
    openReports: number;
    openComplaints: number;
    totalMessages: number;
    totalReviews: number;
  };
  users: {
    id: string;
    name: string;
    email: string;
    role: string;
    city: string | null;
    isVerified: boolean;
    isActive: boolean;
    createdAt: string;
    _count: { properties: number; joinRequests: number };
  }[];
  properties: {
    id: string;
    title: string;
    city: string;
    monthlyRent: number;
    status: string;
    moderationStatus: string;
    isFeatured: boolean;
    isDemo: boolean;
    host: { id: string; name: string; email: string };
    _count: { joinRequests: number; reviews: number; reports: number };
  }[];
  reports: {
    id: string;
    targetType: string;
    reason: string;
    details: string | null;
    status: string;
    resolutionNote: string | null;
    createdAt: string;
    reporter: { name: string; email: string };
    property: { id: string; title: string; city: string } | null;
    reportedUser: { id: string; name: string; email: string } | null;
    review: { id: string; comment: string; rating: number } | null;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment: string;
    status: string;
    createdAt: string;
    author: { name: string; email: string };
    property: { id: string; title: string };
  }[];
  complaints: {
    id: string;
    category: string;
    subject: string;
    message: string;
    status: string;
    response: string | null;
    createdAt: string;
    user: { name: string; email: string };
  }[];
  auditLogs: {
    id: string;
    action: string;
    targetType: string;
    targetId: string | null;
    details: string | null;
    ipAddress: string | null;
    createdAt: string;
    actor: { name: string; role: string };
  }[];
  settings: { key: string; value: string; updatedAt: string }[];
}

export default function ControlCenterPage() {
  const router = useRouter();
  const { user, authLoading, logout, toast } = useApp();

  const [section, setSection] = useState<Section>("overview");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create admin form (Super Admin only)
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminRole, setAdminRole] = useState<"MODERATOR" | "ADMIN" | "SUPER_ADMIN">("MODERATOR");
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const [noticeText, setNoticeText] = useState("");

  const isAuthorized =
    user && ["MODERATOR", "ADMIN", "SUPER_ADMIN"].includes(user.role);
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isAdminOrAbove = user?.role === "ADMIN" || isSuperAdmin;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/control-center/overview", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Access denied.");
      }
      const json: OverviewData = await res.json();
      setData(json);
      const notice = json.settings.find((s) => s.key === "maintenance_notice");
      if (notice) setNoticeText(notice.value);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load control center");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthorized) load();
    else if (!authLoading) setLoading(false);
  }, [authLoading, isAuthorized, load]);

  if (!authLoading && !isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-5">
        <div className="w-full max-w-md">
          <EmptyState
            icon={<Shield className="h-6 w-6" />}
            title="Restricted Management Area"
            description="Sign in with an authorized Moderator, Admin, or Super Admin account to access the control center."
            action={
              <div className="flex gap-2">
                <Link href="/auth?next=/control-center" className="btn-primary">
                  Sign in
                </Link>
                <Link href="/" className="btn-outline">
                  Public site
                </Link>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const updateUser = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/control-center/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return toast(json.error || "Update failed", "error");
    toast("User updated", "success");
    load();
  };

  const updateListing = async (id: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/control-center/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return toast(json.error || "Update failed", "error");
    toast("Listing updated", "success");
    load();
  };

  const updateReport = async (id: string, status: string) => {
    const res = await fetch(`/api/control-center/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return toast("Report update failed", "error");
    toast(`Report marked ${status.toLowerCase()}`, "success");
    load();
  };

  const updateReview = async (id: string, status: string) => {
    const res = await fetch(`/api/control-center/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return toast("Review moderation failed", "error");
    toast(`Review marked ${status.toLowerCase()}`, "success");
    load();
  };

  const updateComplaint = async (id: string, status: string, response?: string) => {
    const res = await fetch(`/api/control-center/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, response }),
    });
    if (!res.ok) return toast("Complaint update failed", "error");
    toast(`Complaint marked ${status.toLowerCase()}`, "success");
    load();
  };

  const updateSetting = async (key: string, value: string) => {
    const res = await fetch("/api/control-center/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return toast(json.error || "Setting update failed", "error");
    toast("Setting saved", "success");
    load();
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await fetch("/api/control-center/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: adminName,
          email: adminEmail,
          password: adminPassword,
          role: adminRole,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to create account");
      toast(`${adminRole} account created`, "success");
      setAdminName("");
      setAdminEmail("");
      setAdminPassword("");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Creation failed", "error");
    } finally {
      setCreatingAdmin(false);
    }
  };

  const navItems: { id: Section; label: string; icon: typeof BarChart3; badge?: number }[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "users", label: "Users", icon: Users },
    { id: "hosts", label: "Hosts", icon: Building2 },
    {
      id: "listings",
      label: "Room Listings",
      icon: Star,
      badge: data?.stats.pendingListings,
    },
    { id: "reported_listings", label: "Reported Listings", icon: Flag },
    { id: "reported_users", label: "Reported Users", icon: AlertTriangle },
    { id: "reviews", label: "Review Moderation", icon: ShieldCheck },
    {
      id: "complaints",
      label: "Complaints",
      icon: MessageSquareWarning,
      badge: data?.stats.openComplaints,
    },
    { id: "audit", label: "Audit Logs", icon: Activity },
    ...(isSuperAdmin
      ? [
          { id: "settings" as Section, label: "Settings", icon: Settings },
          { id: "admins" as Section, label: "Admin Accounts", icon: UserCog },
        ]
      : []),
  ];

  const hosts = data?.users.filter((u) => u.role === "HOST" || u._count.properties > 0) || [];
  const reportedListings = data?.reports.filter((r) => r.targetType === "LISTING") || [];
  const reportedUsers = data?.reports.filter((r) => r.targetType === "USER") || [];
  const privilegedUsers =
    data?.users.filter((u) => ["MODERATOR", "ADMIN", "SUPER_ADMIN"].includes(u.role)) || [];

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-[#171717]">
      {/* Dedicated sidebar */}
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-[#EEEEEE] bg-white md:flex">
        <div className="border-b border-[#EEEEEE] px-5 py-5">
          <div className="text-sm font-extrabold uppercase tracking-wider text-[#C81E32]">
            {BRAND_NAME}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-[#737373]">
            Control Center · {user?.role}
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#FFF0F1] text-[#C81E32]"
                    : "text-[#171717] hover:bg-[#FAFAFA]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {Boolean(item.badge && item.badge > 0) && (
                  <span className="rounded-full bg-[#C81E32] px-2 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#EEEEEE] p-3">
          <Link href="/" className="btn-outline w-full min-h-[38px] text-xs">
            View public site
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#737373] hover:bg-[#FFF0F1] hover:text-[#C81E32]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main panel */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (including mobile section selector) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEEEE] bg-white px-5 py-4">
          <div>
            <h1 className="text-lg font-bold text-[#171717]">
              {navItems.find((n) => n.id === section)?.label}
            </h1>
            <p className="text-xs text-[#737373]">
              Signed in as {user?.name} ({user?.role})
            </p>
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as Section)}
              className="input-field h-9 text-xs"
            >
              {navItems.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <Link href="/" className="btn-outline min-h-[36px] px-3 text-xs">
              Site
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7">
          {loading ? (
            <LoadingSpinner label="Loading control center..." />
          ) : error || !data ? (
            <ErrorState message={error || "Unavailable"} onRetry={load} />
          ) : (
            <>
              {section === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      { label: "Total Users", value: data.stats.totalUsers },
                      { label: "Hosts", value: data.stats.totalHosts },
                      { label: "Active Listings", value: data.stats.activeListings },
                      { label: "Pending Approval", value: data.stats.pendingListings },
                      { label: "Open Reports", value: data.stats.openReports },
                      { label: "Open Complaints", value: data.stats.openComplaints },
                      { label: "Genuine Reviews", value: data.stats.totalReviews },
                      { label: "Total Messages", value: data.stats.totalMessages },
                    ].map((kpi) => (
                      <div key={kpi.label} className="card-surface p-5">
                        <div className="text-xs font-semibold text-[#737373]">
                          {kpi.label}
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#C81E32]">
                          {kpi.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(section === "users" || section === "hosts") && (
                <div className="card-surface overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-sm">
                      <thead className="bg-[#FAFAFA] text-xs font-semibold text-[#737373]">
                        <tr>
                          <th className="px-5 py-3">Name</th>
                          <th className="px-5 py-3">Email</th>
                          <th className="px-5 py-3">Role</th>
                          <th className="px-5 py-3">Listings</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F3F3]">
                        {(section === "hosts" ? hosts : data.users).map((u) => (
                          <tr key={u.id}>
                            <td className="px-5 py-3 font-semibold">{u.name}</td>
                            <td className="px-5 py-3 text-[#737373]">{u.email}</td>
                            <td className="px-5 py-3">
                              {isSuperAdmin ? (
                                <select
                                  value={u.role}
                                  onChange={(e) =>
                                    updateUser(u.id, { role: e.target.value })
                                  }
                                  className="rounded-lg border border-[#DDDDDD] px-2 py-1 text-xs font-semibold"
                                >
                                  {USER_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="chip">{u.role}</span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-[#737373]">
                              {u._count.properties}
                            </td>
                            <td className="px-5 py-3">
                              <span className="chip">
                                {u.isActive ? "Active" : "Suspended"}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              {isAdminOrAbove && (
                                <div className="inline-flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateUser(u.id, { isVerified: !u.isVerified })
                                    }
                                    className="btn-outline min-h-[32px] px-3 text-xs"
                                  >
                                    {u.isVerified ? "Unverify" : "Verify"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateUser(u.id, { isActive: !u.isActive })
                                    }
                                    className="rounded-xl border border-[#EEEEEE] px-3 text-xs font-semibold text-[#737373] hover:border-[#C81E32] hover:text-[#C81E32]"
                                  >
                                    {u.isActive ? "Suspend" : "Restore"}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {section === "listings" && (
                <div className="card-surface overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-sm">
                      <thead className="bg-[#FAFAFA] text-xs font-semibold text-[#737373]">
                        <tr>
                          <th className="px-5 py-3">Title</th>
                          <th className="px-5 py-3">City</th>
                          <th className="px-5 py-3">Rent</th>
                          <th className="px-5 py-3">Moderation</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F3F3]">
                        {data.properties.map((p) => (
                          <tr key={p.id}>
                            <td className="px-5 py-3 font-semibold">
                              <Link href={`/rooms/${p.id}`} className="hover:text-[#C81E32]">
                                {p.title}
                              </Link>
                              {p.isDemo && (
                                <span className="ml-2 rounded-full bg-[#FFF0F1] px-2 py-0.5 text-[10px] font-bold text-[#C81E32]">
                                  Demo
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-[#737373]">{p.city}</td>
                            <td className="px-5 py-3 font-semibold text-[#C81E32]">
                              {formatINR(p.monthlyRent)}
                            </td>
                            <td className="px-5 py-3">
                              <span className="chip">{p.moderationStatus}</span>
                            </td>
                            <td className="px-5 py-3">
                              <span className="chip">{p.status}</span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateListing(p.id, {
                                      moderationStatus:
                                        p.moderationStatus === "APPROVED"
                                          ? "REJECTED"
                                          : "APPROVED",
                                    })
                                  }
                                  className="btn-outline min-h-[30px] px-2.5 text-xs"
                                >
                                  {p.moderationStatus === "APPROVED" ? "Reject" : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateListing(p.id, { isFeatured: !p.isFeatured })
                                  }
                                  className={`chip ${p.isFeatured ? "chip-active" : ""}`}
                                >
                                  {p.isFeatured ? "Featured" : "Feature"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateListing(p.id, {
                                      status: p.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                                    })
                                  }
                                  className="rounded-xl border border-[#EEEEEE] px-2.5 text-xs font-semibold text-[#737373]"
                                >
                                  {p.status === "ACTIVE" ? "Pause" : "Activate"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(section === "reported_listings" || section === "reported_users") && (
                <div className="space-y-3">
                  {(section === "reported_listings" ? reportedListings : reportedUsers)
                    .length === 0 ? (
                    <EmptyState
                      title="No reports in this queue"
                      description="Submitted reports will appear here for moderation review."
                    />
                  ) : (
                    (section === "reported_listings"
                      ? reportedListings
                      : reportedUsers
                    ).map((r) => (
                      <div key={r.id} className="card-surface space-y-2 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold">{r.reason}</div>
                            <div className="text-xs text-[#737373]">
                              Reported by {r.reporter.name} · {formatRelativeTime(r.createdAt)}
                            </div>
                          </div>
                          <span className="chip">{r.status}</span>
                        </div>
                        {r.property && (
                          <Link
                            href={`/rooms/${r.property.id}`}
                            className="text-xs font-semibold text-[#C81E32] hover:underline"
                          >
                            Listing: {r.property.title} ({r.property.city})
                          </Link>
                        )}
                        {r.reportedUser && (
                          <div className="text-xs font-semibold text-[#C81E32]">
                            User: {r.reportedUser.name} ({r.reportedUser.email})
                          </div>
                        )}
                        {r.details && (
                          <p className="text-sm text-[#737373]">{r.details}</p>
                        )}
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => updateReport(r.id, "RESOLVED")}
                            className="btn-primary min-h-[34px] px-3 text-xs"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateReport(r.id, "DISMISSED")}
                            className="btn-outline min-h-[34px] px-3 text-xs"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {section === "reviews" && (
                <div className="space-y-3">
                  {data.reviews.length === 0 ? (
                    <EmptyState
                      title="No genuine reviews submitted yet"
                      description="Only real user-submitted reviews stored in the database appear here."
                    />
                  ) : (
                    data.reviews.map((rev) => (
                      <div key={rev.id} className="card-surface space-y-2 p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-bold">
                              {rev.author.name} · {rev.rating}/5
                            </div>
                            <div className="text-xs text-[#737373]">
                              On {rev.property.title}
                            </div>
                          </div>
                          <span className="chip">{rev.status}</span>
                        </div>
                        <p className="text-sm text-[#737373]">{rev.comment}</p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateReview(rev.id, "APPROVED")}
                            className="btn-outline min-h-[32px] px-3 text-xs"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateReview(rev.id, "HIDDEN")}
                            className="btn-outline min-h-[32px] px-3 text-xs"
                          >
                            Hide
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {section === "complaints" && (
                <div className="space-y-3">
                  {data.complaints.length === 0 ? (
                    <EmptyState
                      title="No complaints submitted"
                      description="User complaints and support requests will show up here."
                    />
                  ) : (
                    data.complaints.map((c) => (
                      <div key={c.id} className="card-surface space-y-2 p-5">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-bold">{c.subject}</div>
                            <div className="text-xs text-[#737373]">
                              {c.user.name} · {c.category} · {formatShortDate(c.createdAt)}
                            </div>
                          </div>
                          <span className="chip">{c.status}</span>
                        </div>
                        <p className="text-sm text-[#737373]">{c.message}</p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateComplaint(c.id, "IN_REVIEW")}
                            className="btn-outline min-h-[32px] px-3 text-xs"
                          >
                            In Review
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateComplaint(
                                c.id,
                                "RESOLVED",
                                "Issue reviewed and resolved by the KIDAKKAN ORIDAM moderation team."
                              )
                            }
                            className="btn-primary min-h-[32px] px-3 text-xs"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {section === "audit" && (
                <div className="card-surface overflow-hidden">
                  {data.auditLogs.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#737373]">
                      No audit events logged yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left text-xs">
                        <thead className="bg-[#FAFAFA] font-semibold text-[#737373]">
                          <tr>
                            <th className="px-4 py-3">Time</th>
                            <th className="px-4 py-3">Actor</th>
                            <th className="px-4 py-3">Action</th>
                            <th className="px-4 py-3">Target</th>
                            <th className="px-4 py-3">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F3F3F3]">
                          {data.auditLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="px-4 py-3 text-[#737373]">
                                {formatRelativeTime(log.createdAt)}
                              </td>
                              <td className="px-4 py-3 font-semibold">
                                {log.actor.name} ({log.actor.role})
                              </td>
                              <td className="px-4 py-3">
                                <span className="chip text-[10px]">{log.action}</span>
                              </td>
                              <td className="px-4 py-3 text-[#737373]">
                                {log.targetType}
                              </td>
                              <td className="max-w-xs truncate px-4 py-3 text-[#737373]">
                                {log.details || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {section === "settings" && isSuperAdmin && (
                <div className="card-surface max-w-xl space-y-4 p-6">
                  <h2 className="text-lg font-bold">Platform Settings</h2>
                  <label className="block space-y-1.5 text-xs font-semibold">
                    <span>Site-wide maintenance notice (leave empty to hide)</span>
                    <input
                      value={noticeText}
                      onChange={(e) => setNoticeText(e.target.value)}
                      placeholder="Optional notice message"
                      className="input-field"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => updateSetting("maintenance_notice", noticeText)}
                    className="btn-primary"
                  >
                    Save notice
                  </button>
                </div>
              )}

              {section === "admins" && isSuperAdmin && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <form
                    onSubmit={handleCreateAdmin}
                    className="card-surface space-y-3.5 p-6"
                  >
                    <h2 className="text-lg font-bold">
                      Create Privileged Account
                    </h2>
                    <label className="block space-y-1 text-xs font-semibold">
                      <span>Name</span>
                      <input
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="input-field"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold">
                      <span>Email</span>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="input-field"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold">
                      <span>Temporary strong password (min 10 chars)</span>
                      <input
                        type="password"
                        required
                        minLength={10}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="input-field"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold">
                      <span>Role</span>
                      <select
                        value={adminRole}
                        onChange={(e) =>
                          setAdminRole(
                            e.target.value as "MODERATOR" | "ADMIN" | "SUPER_ADMIN"
                          )
                        }
                        className="input-field"
                      >
                        <option value="MODERATOR">Moderator</option>
                        <option value="ADMIN">Admin</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    </label>
                    <button
                      type="submit"
                      disabled={creatingAdmin}
                      className="btn-primary w-full"
                    >
                      {creatingAdmin ? "Creating..." : "Create Account"}
                    </button>
                  </form>

                  <div className="card-surface space-y-3 p-6">
                    <h2 className="text-lg font-bold">Existing Staff Accounts</h2>
                    {privilegedUsers.map((pu) => (
                      <div
                        key={pu.id}
                        className="flex items-center justify-between border-b border-[#F3F3F3] pb-3 last:border-0"
                      >
                        <div>
                          <div className="text-sm font-bold">{pu.name}</div>
                          <div className="text-xs text-[#737373]">{pu.email}</div>
                        </div>
                        <span className="chip">{pu.role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
