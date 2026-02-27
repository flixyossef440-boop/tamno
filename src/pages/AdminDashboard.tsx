import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Users, Briefcase, TrendingUp, ArrowRight, Search,
  Ban, UserCheck, UserX, Crown, Eye, Trash2, X, ChevronDown,
  Gavel, BarChart3, FileText, Loader2, Flag, CheckCircle, XCircle, BriefcaseBusiness, ClipboardList
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";

type Tab = "overview" | "users" | "projects" | "bids" | "reports" | "jobs" | "applications";

const AdminDashboard = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);

  // Stats
  const [stats, setStats] = useState({
    users: 0, providers: 0, employers: 0,
    openProjects: 0, completedProjects: 0, totalProjects: 0,
    bids: 0, messages: 0
  });

  // Data
  const [users, setUsers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [bids, setBids] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("all");
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>("all");
  const [projectSearch, setProjectSearch] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  // Action loading
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (role !== "admin") return;
    fetchAll();
  }, [role]);

  const fetchAll = async () => {
    setLoading(true);
    const [
      { count: usersCount },
      { count: projectsCount },
      { count: bidsCount },
      { count: messagesCount },
      { count: openCount },
      { count: completedCount },
    ] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("projects").select("*", { count: "exact", head: true }),
      supabase.from("bids").select("*", { count: "exact", head: true }),
      supabase.from("messages").select("*", { count: "exact", head: true }),
      supabase.from("projects").select("*", { count: "exact", head: true }).eq("status", "open"),
      supabase.from("projects").select("*", { count: "exact", head: true }).eq("status", "completed"),
    ]);

    // Fetch roles separately
    const { data: rolesData } = await supabase.from("user_roles").select("*");
    const rolesMap = new Map<string, string>();
    rolesData?.forEach(r => rolesMap.set(r.user_id, r.role));
    const providers = rolesData?.filter(r => r.role === "provider").length || 0;
    const employers = rolesData?.filter(r => r.role === "employer").length || 0;

    setStats({
      users: usersCount || 0,
      providers,
      employers,
      openProjects: openCount || 0,
      completedProjects: completedCount || 0,
      totalProjects: projectsCount || 0,
      bids: bidsCount || 0,
      messages: messagesCount || 0,
    });

    // Fetch profiles separately (no join)
    const { data: usersData } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    // Attach roles manually
    const usersWithRoles = (usersData || []).map(u => ({
      ...u,
      user_roles: [{ role: rolesMap.get(u.user_id) || "employer" }],
    }));
    setUsers(usersWithRoles);

    // Fetch projects separately, then map owner names
    const { data: projectsData } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    // Build a name map from profiles
    const ownerIds = [...new Set((projectsData || []).map(p => p.owner_id))];
    const profilesMap = new Map<string, string>();
    if (ownerIds.length > 0) {
      const { data: ownerProfiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", ownerIds);
      ownerProfiles?.forEach(p => profilesMap.set(p.user_id, p.full_name));
    }
    const projectsWithOwner = (projectsData || []).map(p => ({
      ...p,
      profiles: { full_name: profilesMap.get(p.owner_id) || "مستخدم" },
    }));
    setProjects(projectsWithOwner);

    // Fetch bids separately
    const { data: bidsData } = await supabase
      .from("bids")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    // Map bidder names and project titles
    const bidderIds = [...new Set((bidsData || []).map(b => b.bidder_id))];
    const bidProjectIds = [...new Set((bidsData || []).map(b => b.project_id))];
    const biddersMap = new Map<string, string>();
    if (bidderIds.length > 0) {
      const { data: bidderProfiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", bidderIds);
      bidderProfiles?.forEach(p => biddersMap.set(p.user_id, p.full_name));
    }
    const projectTitlesMap = new Map<string, string>();
    if (bidProjectIds.length > 0) {
      const { data: bidProjects } = await supabase
        .from("projects")
        .select("id, title")
        .in("id", bidProjectIds);
      bidProjects?.forEach(p => projectTitlesMap.set(p.id, p.title));
    }
    const bidsWithDetails = (bidsData || []).map(b => ({
      ...b,
      profiles: { full_name: biddersMap.get(b.bidder_id) || "مستخدم" },
      projects: { title: projectTitlesMap.get(b.project_id) || "مشروع" },
    }));
    setBids(bidsWithDetails);

    // Fetch message reports
    const { data: reportsData } = await supabase
      .from("message_reports")
      .select("*")
      .order("created_at", { ascending: false });
    const reporterIds = [...new Set((reportsData || []).map(r => r.reporter_id))];
    const reportedIds = [...new Set((reportsData || []).map(r => r.reported_user_id))];
    const allReportUserIds = [...new Set([...reporterIds, ...reportedIds])];
    const reportNamesMap = new Map<string, string>();
    if (allReportUserIds.length > 0) {
      const { data: reportProfiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", allReportUserIds);
      reportProfiles?.forEach(p => reportNamesMap.set(p.user_id, p.full_name));
    }
    const reportsWithNames = (reportsData || []).map(r => ({
      ...r,
      reporter_name: reportNamesMap.get(r.reporter_id) || "مستخدم",
      reported_name: reportNamesMap.get(r.reported_user_id) || "مستخدم",
    }));
    setReports(reportsWithNames);

    // Fetch jobs
    const { data: jobsData } = await supabase
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });
    const jobEmployerIds = [...new Set((jobsData || []).map(j => j.employer_id))];
    const jobNamesMap = new Map<string, string>();
    if (jobEmployerIds.length > 0) {
      const { data: jobProfiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", jobEmployerIds);
      jobProfiles?.forEach(p => jobNamesMap.set(p.user_id, p.full_name));
    }
    // Count applications per job
    const jobIds = (jobsData || []).map(j => j.id);
    const appCountMap = new Map<string, number>();
    if (jobIds.length > 0) {
      const { data: appsData } = await supabase
        .from("job_applications")
        .select("job_id");
      appsData?.forEach(a => appCountMap.set(a.job_id, (appCountMap.get(a.job_id) || 0) + 1));
    }
    const jobsWithDetails = (jobsData || []).map(j => ({
      ...j,
      employer_name: jobNamesMap.get(j.employer_id) || "مستخدم",
      applications_count: appCountMap.get(j.id) || 0,
    }));
    setJobs(jobsWithDetails);

    // Fetch job applications
    const { data: applicationsData } = await supabase
      .from("job_applications")
      .select("*")
      .order("created_at", { ascending: false });
    const applicantIds = [...new Set((applicationsData || []).map(a => a.applicant_id))];
    const appJobIds = [...new Set((applicationsData || []).map(a => a.job_id))];
    const applicantNamesMap = new Map<string, string>();
    if (applicantIds.length > 0) {
      const { data: applicantProfiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", applicantIds);
      applicantProfiles?.forEach(p => applicantNamesMap.set(p.user_id, p.full_name));
    }
    const appJobTitlesMap = new Map<string, string>();
    if (appJobIds.length > 0) {
      const { data: appJobs } = await supabase
        .from("jobs")
        .select("id, title")
        .in("id", appJobIds);
      appJobs?.forEach(j => appJobTitlesMap.set(j.id, j.title));
    }
    const applicationsWithDetails = (applicationsData || []).map(a => ({
      ...a,
      applicant_name: applicantNamesMap.get(a.applicant_id) || "مستخدم",
      job_title: appJobTitlesMap.get(a.job_id) || "وظيفة محذوفة",
    }));
    setApplications(applicationsWithDetails);

    setLoading(false);
  };

  // User actions
  const updateUserStatus = async (userId: string, status: string) => {
    setActionLoading(userId);
    const { error } = await supabase.from("profiles").update({ status }).eq("user_id", userId);
    if (error) toast.error("فشل تحديث الحالة");
    else {
      toast.success(status === "banned" ? "تم حظر المستخدم" : status === "suspended" ? "تم إيقاف المستخدم" : "تم تفعيل المستخدم");
      setUsers(prev => prev.map(u => u.user_id === userId ? { ...u, status } : u));
    }
    setActionLoading(null);
  };

  const filteredJobs = useMemo(() => {
    return jobs.filter(j => {
      const matchesSearch = !jobSearch ||
        j.title?.toLowerCase().includes(jobSearch.toLowerCase()) ||
        j.location?.toLowerCase().includes(jobSearch.toLowerCase());
      return matchesSearch;
    });
  }, [jobs, jobSearch]);

            {/* === JOBS === */}
            {activeTab === "jobs" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input value={jobSearch} onChange={e => setJobSearch(e.target.value)}
                      placeholder="بحث بالعنوان أو الموقع..."
                      className="w-full h-10 pr-9 pl-3 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground">{filteredJobs.length} وظيفة</p>

                {filteredJobs.length === 0 && (
                  <div className="text-center py-10">
                    <BriefcaseBusiness className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">لا توجد وظائف</p>
                  </div>
                )}

                {filteredJobs.map((j: any) => {
                  const jobTypeMap: Record<string, string> = { full_time: "دوام كامل", part_time: "دوام جزئي", contract: "عقد", freelance: "فريلانس" };
                  return (
                    <div key={j.id} className="bg-card rounded-2xl border border-border p-4">
                      <div className="flex items-start justify-between mb-2">
                        <Link to={`/jobs/${j.id}`} className="flex-1">
                          <h3 className="font-bold text-sm text-foreground line-clamp-1">{j.title}</h3>
                        </Link>
                        <div className="flex items-center gap-1 shrink-0 mr-2">
                          {j.is_active ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-green-100 text-green-700">نشطة</span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-red-100 text-red-700">معطلة</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-2">
                        <span>{j.employer_name}</span>
                        <span>{j.category}</span>
                        <span>{jobTypeMap[j.job_type] || j.job_type}</span>
                        {j.location && <span>📍 {j.location}</span>}
                      </div>
                      <div className="flex items-center gap-3 text-[10px] text-muted-foreground mb-3">
                        {j.salary_min && j.salary_max && (
                          <span className="font-semibold text-foreground">{j.salary_min.toLocaleString()} - {j.salary_max.toLocaleString()} ج.م</span>
                        )}
                        <span>{j.applications_count} متقدم</span>
                        <span>{new Date(j.created_at).toLocaleDateString("ar-EG")}</span>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Link to={`/jobs/${j.id}`}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
                          <Eye className="h-3 w-3" /> عرض
                        </Link>
                        <button onClick={() => toggleJobActive(j.id, j.is_active)}
                          disabled={actionLoading === j.id}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                            j.is_active ? "bg-yellow-50 text-yellow-700" : "bg-green-50 text-green-700"
                          }`}>
                          {j.is_active ? <><XCircle className="h-3 w-3" /> تعطيل</> : <><CheckCircle className="h-3 w-3" /> تفعيل</>}
                        </button>
                        <button onClick={() => deleteJob(j.id)}
                          disabled={actionLoading === j.id}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                          <Trash2 className="h-3 w-3" /> حذف
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* === APPLICATIONS === */}
            {activeTab === "applications" && (
              <div className="space-y-3">
                <p className="text-[11px] text-muted-foreground">
                  {applications.length} طلب ({applications.filter(a => a.status === "pending").length} قيد المراجعة)
                </p>

                {applications.length === 0 && (
                  <div className="text-center py-10">
                    <ClipboardList className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">لا توجد طلبات تقدم</p>
                  </div>
                )}

                {applications.map((a: any) => {
                  const appStatusMap: Record<string, string> = { pending: "قيد المراجعة", accepted: "مقبول", rejected: "مرفوض" };
                  const appStatusColors: Record<string, string> = { pending: "bg-yellow-100 text-yellow-700", accepted: "bg-green-100 text-green-700", rejected: "bg-red-100 text-red-700" };
                  return (
                    <div key={a.id} className="bg-card rounded-2xl border border-border p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="text-xs font-bold text-foreground">{a.applicant_name}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            على: <Link to={`/jobs/${a.job_id}`} className="text-primary underline">{a.job_title}</Link>
                          </p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${appStatusColors[a.status]}`}>
                          {appStatusMap[a.status]}
                        </span>
                      </div>
                      {a.message && (
                        <p className="text-[11px] text-muted-foreground mb-2 bg-secondary/50 rounded-lg p-2 line-clamp-3">{a.message}</p>
                      )}
                      <div className="flex gap-3 text-[10px] text-muted-foreground mb-3">
                        <span>{new Date(a.created_at).toLocaleDateString("ar-EG")}</span>
                        <Link to={`/provider/${a.applicant_id}`} className="text-primary underline">عرض الملف الشخصي</Link>
                      </div>
                      {a.status === "pending" && (
                        <div className="flex gap-2">
                          <button onClick={async () => {
                            setActionLoading(a.id);
                            const { error } = await supabase.from("job_applications").update({ status: "accepted" }).eq("id", a.id);
                            if (error) toast.error("فشل قبول الطلب");
                            else {
                              toast.success("تم قبول الطلب ✅");
                              setApplications(prev => prev.map(x => x.id === a.id ? { ...x, status: "accepted" } : x));
                            }
                            setActionLoading(null);
                          }}
                            disabled={actionLoading === a.id}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-[10px] font-semibold">
                            <CheckCircle className="h-3 w-3" /> قبول
                          </button>
                          <button onClick={async () => {
                            setActionLoading(a.id);
                            const { error } = await supabase.from("job_applications").update({ status: "rejected" }).eq("id", a.id);
                            if (error) toast.error("فشل رفض الطلب");
                            else {
                              toast.success("تم رفض الطلب");
                              setApplications(prev => prev.map(x => x.id === a.id ? { ...x, status: "rejected" } : x));
                            }
                            setActionLoading(null);
                          }}
                            disabled={actionLoading === a.id}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                            <XCircle className="h-3 w-3" /> رفض
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}


  const deleteProject = async (projectId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المشروع؟")) return;
    setActionLoading(projectId);
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (error) toast.error("فشل حذف المشروع");
    else {
      toast.success("تم حذف المشروع");
      setProjects(prev => prev.filter(p => p.id !== projectId));
    }
    setActionLoading(null);
  };

  const closeProject = async (projectId: string) => {
    setActionLoading(projectId);
    const { error } = await supabase.from("projects").update({ status: "cancelled" }).eq("id", projectId);
    if (error) toast.error("فشل إغلاق المشروع");
    else {
      toast.success("تم إغلاق المشروع");
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, status: "cancelled" } : p));
    }
    setActionLoading(null);
  };

  const approveProject = async (projectId: string) => {
    setActionLoading(projectId);
    const { error } = await supabase.from("projects").update({ is_approved: true } as any).eq("id", projectId);
    if (error) toast.error("فشل الموافقة على المشروع");
    else {
      toast.success("تم الموافقة على المشروع ✅");
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, is_approved: true } : p));
    }
    setActionLoading(null);
  };

  const rejectProject = async (projectId: string) => {
    setActionLoading(projectId);
    const { error } = await supabase.from("projects").update({ is_approved: false, status: "cancelled" } as any).eq("id", projectId);
    if (error) toast.error("فشل رفض المشروع");
    else {
      toast.success("تم رفض المشروع");
      setProjects(prev => prev.map(p => p.id === projectId ? { ...p, is_approved: false, status: "cancelled" } : p));
    }
    setActionLoading(null);
  };

  const deleteJob = async (jobId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذه الوظيفة؟")) return;
    setActionLoading(jobId);
    const { error } = await supabase.from("jobs").delete().eq("id", jobId);
    if (error) toast.error("فشل حذف الوظيفة");
    else {
      toast.success("تم حذف الوظيفة");
      setJobs(prev => prev.filter(j => j.id !== jobId));
    }
    setActionLoading(null);
  };

  const toggleJobActive = async (jobId: string, currentActive: boolean) => {
    setActionLoading(jobId);
    const { error } = await supabase.from("jobs").update({ is_active: !currentActive }).eq("id", jobId);
    if (error) toast.error("فشل تحديث الوظيفة");
    else {
      toast.success(!currentActive ? "تم تفعيل الوظيفة" : "تم تعطيل الوظيفة");
      setJobs(prev => prev.map(j => j.id === jobId ? { ...j, is_active: !currentActive } : j));
    }
    setActionLoading(null);
  };

  // Filtered data
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch = !userSearch ||
        u.full_name?.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.phone?.includes(userSearch);
      const userRole = (u.user_roles as any)?.[0]?.role;
      const matchesRole = userRoleFilter === "all" || userRole === userRoleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchesSearch = !projectSearch ||
        p.title?.toLowerCase().includes(projectSearch.toLowerCase()) ||
        p.location?.toLowerCase().includes(projectSearch.toLowerCase());
      const matchesStatus = projectStatusFilter === "all" || p.status === projectStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [projects, projectSearch, projectStatusFilter]);

  if (!user) { navigate("/auth"); return null; }
  if (role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <Shield className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="font-bold text-foreground mb-2">غير مصرح</h3>
        <p className="text-sm text-muted-foreground">هذه الصفحة للمسؤولين فقط</p>
        <Link to="/"><Button variant="hero" className="mt-4">العودة للرئيسية</Button></Link>
      </div>
    );
  }

  const pendingApproval = projects.filter(p => !p.is_approved && p.status !== "cancelled");
  const statusMap: Record<string, string> = { open: "مفتوح", in_progress: "قيد التنفيذ", completed: "مكتمل", cancelled: "ملغي" };
  const statusColors: Record<string, string> = { open: "bg-green-100 text-green-700", in_progress: "bg-blue-100 text-blue-700", completed: "bg-gray-100 text-gray-600", cancelled: "bg-red-100 text-red-700" };
  const roleMap: Record<string, string> = { employer: "صاحب مشروع", provider: "مقاول", admin: "مدير" };
  const userStatusMap: Record<string, string> = { active: "نشط", suspended: "موقوف", banned: "محظور" };
  const userStatusColors: Record<string, string> = { active: "bg-green-100 text-green-700", suspended: "bg-yellow-100 text-yellow-700", banned: "bg-red-100 text-red-700" };
  const bidStatusMap: Record<string, string> = { pending: "قيد المراجعة", accepted: "مقبول", rejected: "مرفوض" };
  const bidStatusColors: Record<string, string> = { pending: "bg-yellow-100 text-yellow-700", accepted: "bg-green-100 text-green-700", rejected: "bg-red-100 text-red-700" };

  const pendingReports = reports.filter(r => r.status === "pending").length;
  const reportReasonMap: Record<string, string> = { spam: "سبام", harassment: "تحرش", scam: "احتيال", inappropriate: "محتوى غير لائق", other: "أخرى" };
  const reportStatusMap: Record<string, string> = { pending: "قيد المراجعة", reviewed: "تمت المراجعة", dismissed: "مرفوض" };
  const reportStatusColors: Record<string, string> = { pending: "bg-yellow-100 text-yellow-700", reviewed: "bg-green-100 text-green-700", dismissed: "bg-gray-100 text-gray-600" };

  const updateReportStatus = async (reportId: string, status: string, notes?: string) => {
    setActionLoading(reportId);
    const updateData: any = { status };
    if (notes) updateData.admin_notes = notes;
    const { error } = await supabase.from("message_reports").update(updateData).eq("id", reportId);
    if (error) toast.error("فشل تحديث البلاغ");
    else {
      toast.success(status === "reviewed" ? "تم قبول البلاغ" : "تم رفض البلاغ");
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status, ...(notes ? { admin_notes: notes } : {}) } : r));
    }
    setActionLoading(null);
  };

  const tabs: { key: Tab; label: string; icon: any; count?: number }[] = [
    { key: "overview", label: "نظرة عامة", icon: BarChart3 },
    { key: "users", label: "المستخدمين", icon: Users, count: stats.users },
    { key: "projects", label: "المشاريع", icon: Briefcase, count: pendingApproval.length > 0 ? pendingApproval.length : stats.totalProjects },
    { key: "bids", label: "العروض", icon: FileText, count: stats.bids },
    { key: "reports", label: "البلاغات", icon: Flag, count: pendingReports > 0 ? pendingReports : reports.length },
    { key: "jobs", label: "الوظائف", icon: BriefcaseBusiness, count: jobs.length },
    { key: "applications", label: "طلبات التقدم", icon: ClipboardList, count: applications.filter(a => a.status === "pending").length || applications.length },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 pt-12 pb-4">
        <Link to="/" className="inline-flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <ArrowRight className="h-3 w-3" /> الرئيسية
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-foreground">لوحة الإدارة</h1>
            <p className="text-[11px] text-muted-foreground">تحكم · أمان · متابعة</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === t.key
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-secondary text-secondary-foreground"
            }`}>
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
            {t.count !== undefined && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === t.key ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="px-4">

            {/* === OVERVIEW === */}
            {activeTab === "overview" && (
              <div className="space-y-4">
                {/* Main KPIs */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "إجمالي المستخدمين", value: stats.users, icon: Users, sub: `${stats.employers} صاحب مشروع · ${stats.providers} مقاول` },
                    { label: "المشاريع", value: stats.totalProjects, icon: Briefcase, sub: `${stats.openProjects} مفتوح · ${stats.completedProjects} مكتمل` },
                    { label: "العروض المقدمة", value: stats.bids, icon: TrendingUp, sub: "إجمالي العروض" },
                    { label: "الرسائل", value: stats.messages, icon: FileText, sub: "إجمالي المحادثات" },
                  ].map(s => (
                    <div key={s.label} className="bg-card rounded-2xl border border-border p-4">
                      <div className="flex items-center justify-between mb-2">
                        <s.icon className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-2xl font-extrabold text-foreground">{s.value.toLocaleString()}</p>
                      <p className="text-xs font-semibold text-foreground mt-0.5">{s.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Quick actions */}
                <div className="bg-card rounded-2xl border border-border p-4">
                  <h3 className="text-sm font-bold text-foreground mb-3">إجراءات سريعة</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setActiveTab("users")} className="p-3 rounded-xl bg-secondary text-xs font-semibold text-secondary-foreground text-center">
                      إدارة المستخدمين
                    </button>
                    <button onClick={() => setActiveTab("projects")} className="p-3 rounded-xl bg-secondary text-xs font-semibold text-secondary-foreground text-center">
                      إدارة المشاريع
                    </button>
                    <button onClick={() => setActiveTab("jobs")} className="p-3 rounded-xl bg-secondary text-xs font-semibold text-secondary-foreground text-center">
                      إدارة الوظائف
                    </button>
                  </div>
                </div>

                {/* Recent users */}
                <div className="bg-card rounded-2xl border border-border p-4">
                  <h3 className="text-sm font-bold text-foreground mb-3">أحدث المستخدمين</h3>
                  <div className="space-y-2">
                    {users.slice(0, 5).map(u => (
                      <div key={u.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <div>
                          <p className="text-xs font-bold text-foreground">{u.full_name || "بدون اسم"}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(u.created_at).toLocaleDateString("ar-EG")}</p>
                        </div>
                        <Badge variant="outline" className="text-[10px]">
                          {roleMap[(u.user_roles as any)?.[0]?.role] || "غير محدد"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* === USERS === */}
            {activeTab === "users" && (
              <div className="space-y-3">
                {/* Search & Filter */}
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                      placeholder="بحث بالاسم أو الهاتف..."
                      className="w-full h-10 pr-9 pl-3 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <select value={userRoleFilter} onChange={e => setUserRoleFilter(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-border bg-background text-foreground text-xs">
                    <option value="all">الكل</option>
                    <option value="employer">صاحب مشروع</option>
                    <option value="provider">مقاول</option>
                    <option value="admin">مدير</option>
                  </select>
                </div>

                <p className="text-[11px] text-muted-foreground">{filteredUsers.length} مستخدم</p>

                {/* Users list */}
                <div className="space-y-2">
                  {filteredUsers.map((u: any) => {
                    const uRole = (u.user_roles as any)?.[0]?.role || "employer";
                    const uStatus = u.status || "active";
                    return (
                      <div key={u.id} className="bg-card rounded-2xl border border-border p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-bold text-sm text-foreground">{u.full_name || "بدون اسم"}</p>
                              {uRole === "admin" && <Crown className="h-3.5 w-3.5 text-yellow-500" />}
                            </div>
                            <p className="text-[11px] text-muted-foreground">{u.email || "بدون إيميل"}</p>
                            <p className="text-[11px] text-muted-foreground">{u.phone || "بدون هاتف"}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${userStatusColors[uStatus]}`}>
                              {userStatusMap[uStatus]}
                            </span>
                            <Badge variant="outline" className="text-[10px]">{roleMap[uRole]}</Badge>
                          </div>
                        </div>

                        {/* Stats row */}
                        <div className="flex gap-3 text-[10px] text-muted-foreground mb-3">
                          <span>{u.projects_count || 0} مشروع</span>
                          <span>{u.bids_count || 0} عرض</span>
                          <span>⭐ {u.avg_rating || 0}</span>
                          <span>{new Date(u.created_at).toLocaleDateString("ar-EG")}</span>
                        </div>

                        {/* Actions */}
                        {uRole !== "admin" && (
                          <div className="flex gap-2 flex-wrap">
                            {uStatus === "active" && (
                              <>
                                <button onClick={() => updateUserStatus(u.user_id, "suspended")}
                                  disabled={actionLoading === u.user_id}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yellow-50 text-yellow-700 text-[10px] font-semibold">
                                  <UserX className="h-3 w-3" /> إيقاف
                                </button>
                                <button onClick={() => updateUserStatus(u.user_id, "banned")}
                                  disabled={actionLoading === u.user_id}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                                  <Ban className="h-3 w-3" /> حظر
                                </button>
                              </>
                            )}
                            {(uStatus === "suspended" || uStatus === "banned") && (
                              <button onClick={() => updateUserStatus(u.user_id, "active")}
                                disabled={actionLoading === u.user_id}
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 text-[10px] font-semibold">
                                <UserCheck className="h-3 w-3" /> تفعيل
                              </button>
                            )}
                            <Link to={`/provider/${u.user_id}`}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
                              <Eye className="h-3 w-3" /> عرض الملف
                            </Link>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* === PROJECTS === */}
            {activeTab === "projects" && (
              <div className="space-y-3">
                {/* Pending Approval Section */}
                {pendingApproval.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-yellow-800 flex items-center gap-2">
                      <Gavel className="h-4 w-4" />
                      بانتظار الموافقة ({pendingApproval.length})
                    </h3>
                    {pendingApproval.map((p: any) => (
                      <div key={p.id} className="bg-white rounded-xl border border-yellow-200 p-3">
                        <div className="flex items-start justify-between mb-2">
                          <Link to={`/project/${p.id}`} className="flex-1">
                            <h3 className="font-bold text-sm text-foreground line-clamp-1">{p.title}</h3>
                          </Link>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-yellow-100 text-yellow-700 shrink-0 mr-2">
                            بانتظار الموافقة
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-3">
                          <span>{(p.profiles as any)?.full_name || "غير معروف"}</span>
                          {p.budget && <span>{p.budget.toLocaleString()} ج.م</span>}
                          {p.location && <span>📍 {p.location}</span>}
                          <span>{p.category}</span>
                        </div>
                        {p.description && <p className="text-[11px] text-muted-foreground mb-3 line-clamp-2">{p.description}</p>}
                        <div className="flex gap-2">
                          <button onClick={() => approveProject(p.id)}
                            disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-500 text-white text-[10px] font-semibold">
                            <UserCheck className="h-3 w-3" /> موافقة
                          </button>
                          <button onClick={() => rejectProject(p.id)}
                            disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500 text-white text-[10px] font-semibold">
                            <Ban className="h-3 w-3" /> رفض
                          </button>
                          <Link to={`/project/${p.id}`}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
                            <Eye className="h-3 w-3" /> عرض
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Search & Filter */}
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input value={projectSearch} onChange={e => setProjectSearch(e.target.value)}
                      placeholder="بحث بالعنوان أو المدينة..."
                      className="w-full h-10 pr-9 pl-3 rounded-xl border border-border bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <select value={projectStatusFilter} onChange={e => setProjectStatusFilter(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-border bg-background text-foreground text-xs">
                    <option value="all">كل الحالات</option>
                    <option value="open">مفتوح</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="completed">مكتمل</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                </div>

                <p className="text-[11px] text-muted-foreground">{filteredProjects.length} مشروع</p>

                <div className="space-y-2">
                  {filteredProjects.map((p: any) => (
                    <div key={p.id} className="bg-card rounded-2xl border border-border p-4">
                      <div className="flex items-start justify-between mb-2">
                        <Link to={`/project/${p.id}`} className="flex-1">
                          <h3 className="font-bold text-sm text-foreground line-clamp-1">{p.title}</h3>
                        </Link>
                        <div className="flex items-center gap-1 shrink-0 mr-2">
                          {p.is_approved ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-green-100 text-green-700">معتمد ✅</span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-yellow-100 text-yellow-700">غير معتمد</span>
                          )}
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColors[p.status]}`}>
                            {statusMap[p.status]}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mb-3">
                        <span>{(p.profiles as any)?.full_name || "غير معروف"}</span>
                        <span>{p.bids_count} عرض</span>
                        {p.budget && <span>{p.budget.toLocaleString()} ج.م</span>}
                        {p.location && <span>📍 {p.location}</span>}
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Link to={`/project/${p.id}`}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
                          <Eye className="h-3 w-3" /> عرض
                        </Link>
                        {!p.is_approved && p.status !== "cancelled" && (
                          <button onClick={() => approveProject(p.id)}
                            disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 text-[10px] font-semibold">
                            <UserCheck className="h-3 w-3" /> موافقة
                          </button>
                        )}
                        {p.status !== "cancelled" && p.status !== "completed" && (
                          <button onClick={() => closeProject(p.id)}
                            disabled={actionLoading === p.id}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yellow-50 text-yellow-700 text-[10px] font-semibold">
                            <X className="h-3 w-3" /> إغلاق
                          </button>
                        )}
                        <button onClick={() => deleteProject(p.id)}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                          <Trash2 className="h-3 w-3" /> حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* === BIDS === */}
            {activeTab === "bids" && (
              <div className="space-y-2">
                <p className="text-[11px] text-muted-foreground mb-2">{bids.length} عرض</p>
                {bids.map((b: any) => (
                  <div key={b.id} className="bg-card rounded-2xl border border-border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="text-xs font-bold text-foreground">{(b.profiles as any)?.full_name || "مجهول"}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                          على: {(b.projects as any)?.title || "مشروع محذوف"}
                        </p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${bidStatusColors[b.status]}`}>
                        {bidStatusMap[b.status]}
                      </span>
                    </div>
                    <div className="flex gap-3 text-[10px] text-muted-foreground">
                      <span className="font-semibold text-foreground">{b.price?.toLocaleString()} ج.م</span>
                      <span>{b.duration_days} يوم</span>
                      <span>{new Date(b.created_at).toLocaleDateString("ar-EG")}</span>
                    </div>
                    {b.message && (
                      <p className="text-[11px] text-muted-foreground mt-2 line-clamp-2 bg-secondary/50 rounded-lg p-2">
                        {b.message}
                      </p>
                    )}
                    {b.status === "pending" && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={async () => {
                          setActionLoading(b.id);
                          const { error } = await supabase.from("bids").update({ status: "accepted" } as any).eq("id", b.id);
                          if (error) toast.error(error.message);
                          else {
                            await supabase.from("projects").update({ status: "in_progress" } as any).eq("id", b.project_id);
                            toast.success("تم قبول العرض ✅");
                            setBids(prev => prev.map(x => x.id === b.id ? { ...x, status: "accepted" } : x));
                          }
                          setActionLoading(null);
                        }}
                          disabled={actionLoading === b.id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-[10px] font-semibold">
                          <CheckCircle className="h-3 w-3" /> قبول
                        </button>
                        <button onClick={async () => {
                          setActionLoading(b.id);
                          const { error } = await supabase.from("bids").update({ status: "rejected" } as any).eq("id", b.id);
                          if (error) toast.error(error.message);
                          else {
                            toast.success("تم رفض العرض");
                            setBids(prev => prev.map(x => x.id === b.id ? { ...x, status: "rejected" } : x));
                          }
                          setActionLoading(null);
                        }}
                          disabled={actionLoading === b.id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                          <XCircle className="h-3 w-3" /> رفض
                        </button>
                        <Link to={`/project/${b.project_id}`}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-[10px] font-semibold">
                          <Eye className="h-3 w-3" /> عرض المشروع
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* === REPORTS === */}
            {activeTab === "reports" && (
              <div className="space-y-3">
                <p className="text-[11px] text-muted-foreground">{reports.length} بلاغ ({pendingReports} قيد المراجعة)</p>
                {reports.length === 0 && (
                  <div className="text-center py-10">
                    <Flag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">لا توجد بلاغات</p>
                  </div>
                )}
                {reports.map((r: any) => (
                  <div key={r.id} className="bg-card rounded-2xl border border-border p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="text-xs font-bold text-foreground">بلاغ من: {r.reporter_name}</p>
                        <p className="text-[11px] text-destructive font-semibold mt-0.5">ضد: {r.reported_name}</p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${reportStatusColors[r.status]}`}>
                        {reportStatusMap[r.status]}
                      </span>
                    </div>
                    <div className="flex gap-3 text-[10px] text-muted-foreground mb-2">
                      <span className="font-semibold">{reportReasonMap[r.reason] || r.reason}</span>
                      <span>{r.message_type === "direct" ? "رسالة خاصة" : "محادثة مشروع"}</span>
                      <span>{new Date(r.created_at).toLocaleDateString("ar-EG")}</span>
                    </div>
                    {r.details && (
                      <p className="text-[11px] text-muted-foreground mb-2 bg-secondary/50 rounded-lg p-2">{r.details}</p>
                    )}
                    {r.admin_notes && (
                      <p className="text-[11px] text-primary mb-2 bg-primary/5 rounded-lg p-2">ملاحظات: {r.admin_notes}</p>
                    )}
                    {r.status === "pending" && (
                      <div className="flex gap-2">
                        <button onClick={() => updateReportStatus(r.id, "reviewed")}
                          disabled={actionLoading === r.id}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 text-[10px] font-semibold">
                          <CheckCircle className="h-3 w-3" /> قبول
                        </button>
                        <button onClick={() => updateReportStatus(r.id, "dismissed")}
                          disabled={actionLoading === r.id}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                          <XCircle className="h-3 w-3" /> رفض
                        </button>
                        <button onClick={() => updateUserStatus(r.reported_user_id, "banned")}
                          disabled={actionLoading === r.reported_user_id}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[10px] font-semibold">
                          <Ban className="h-3 w-3" /> حظر المُبلّغ عنه
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};

export default AdminDashboard;
