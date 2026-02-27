import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, DollarSign, Clock, User, Briefcase, Send, Loader2, Trash2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const jobTypeLabels: Record<string, string> = {
  full_time: "دوام كامل",
  part_time: "دوام جزئي",
  contract: "عقد مؤقت",
  freelance: "عمل حر",
};

const JobDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [employer, setEmployer] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: jobData } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
      setJob(jobData);
      if (jobData) {
        const { data: emp } = await supabase.from("profiles_public").select("*").eq("user_id", jobData.employer_id).maybeSingle();
        setEmployer(emp);

        // Fetch applications if owner
        if (user?.id === jobData.employer_id) {
          const { data: apps } = await supabase.from("job_applications").select("*").eq("job_id", id).order("created_at", { ascending: false });
          const appsData = apps || [];
          const applicantIds = [...new Set(appsData.map((a: any) => a.applicant_id))];
          if (applicantIds.length > 0) {
            const { data: profiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", applicantIds);
            const nameMap = new Map(profiles?.map((p: any) => [p.user_id, p.full_name]) || []);
            setApplications(appsData.map((a: any) => ({ ...a, applicant_name: nameMap.get(a.applicant_id) || "مستخدم" })));
          }
        }

        // Check if current user applied
        if (user && user.id !== jobData.employer_id) {
          const { data: myApp } = await supabase.from("job_applications").select("id").eq("job_id", id).eq("applicant_id", user.id).maybeSingle();
          setHasApplied(!!myApp);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [id, user]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error("يجب تسجيل الدخول أولاً"); navigate("/auth"); return; }
    setSubmitting(true);
    const { error } = await supabase.from("job_applications").insert({
      job_id: id,
      applicant_id: user.id,
      message: message || null,
    });
    if (error) {
      if (error.code === "23505") toast.error("لقد تقدمت لهذه الوظيفة مسبقاً");
      else toast.error(error.message);
    } else {
      toast.success("تم إرسال طلبك بنجاح!");
      setHasApplied(true);
      setMessage("");
    }
    setSubmitting(false);
  };

  const handleUpdateStatus = async (appId: string, status: string) => {
    const { error } = await supabase.from("job_applications").update({ status }).eq("id", appId);
    if (error) { toast.error(error.message); return; }
    toast.success(status === "accepted" ? "تم قبول الطلب" : "تم رفض الطلب");
    setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
  };

  const handleDeleteJob = async () => {
    if (!id) return;
    await supabase.from("job_applications").delete().eq("job_id", id);
    const { error } = await supabase.from("jobs").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("تم حذف الوظيفة");
    navigate("/jobs");
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">جاري التحميل...</div>;
  if (!job) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">الوظيفة غير موجودة</div>;

  const isOwner = user?.id === job.employer_id;

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/jobs" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> الوظائف
        </Link>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 space-y-4 pb-24">
        {/* Job Info */}
        <div className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-4">
          <div>
            <div className="flex flex-wrap gap-2 mb-2">
              <Badge variant="secondary" className="text-[10px]">{jobTypeLabels[job.job_type] || job.job_type}</Badge>
              <Badge variant="outline" className="text-[10px]">{job.category}</Badge>
            </div>
            <h1 className="text-lg font-bold text-foreground leading-relaxed">{job.title}</h1>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {(job.salary_min || job.salary_max) && (
              <span className="flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5" />
                {job.salary_min && job.salary_max
                  ? `${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()} ج.م`
                  : job.salary_min ? `من ${job.salary_min.toLocaleString()} ج.م` : `حتى ${job.salary_max.toLocaleString()} ج.م`}
              </span>
            )}
            {job.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>}
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {timeAgo(job.created_at)}</span>
          </div>

          {job.description && <p className="text-sm text-muted-foreground leading-relaxed">{job.description}</p>}
          {job.requirements && (
            <div className="pt-2 border-t border-border">
              <p className="text-xs font-semibold text-foreground mb-1">المتطلبات</p>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{job.requirements}</p>
            </div>
          )}

          {/* Employer */}
          {employer && (
            <div className="flex items-center gap-3 pt-2 border-t border-border">
              <Link to={`/user/${job.employer_id}`} className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                  <User className="h-5 w-5 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground hover:text-primary">{employer.full_name || "مستخدم"}</p>
                  <p className="text-[10px] text-muted-foreground">صاحب الوظيفة</p>
                </div>
              </Link>
              {user && user.id !== job.employer_id && (
                <Link to={`/messages?dm=${job.employer_id}`}>
                  <Button variant="outline" size="sm" className="text-xs rounded-xl">
                    <MessageCircle className="h-3.5 w-3.5" /> محادثة
                  </Button>
                </Link>
              )}
            </div>
          )}

          {/* Delete */}
          {isOwner && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" /> حذف الوظيفة
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>هل أنت متأكد من حذف الوظيفة؟</AlertDialogTitle>
                  <AlertDialogDescription>سيتم حذف الوظيفة وجميع الطلبات المرتبطة بها نهائيًا.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteJob} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">حذف نهائيًا</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* Applications (owner only) */}
        {isOwner && (
          <div>
            <h2 className="font-bold text-foreground mb-3">المتقدمون ({applications.length})</h2>
            {applications.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">لا يوجد متقدمون بعد</p>
            ) : (
              <div className="space-y-3">
                {applications.map((app, i) => (
                  <motion.div key={app.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    className="bg-card rounded-2xl border border-border p-4 shadow-card">
                    <div className="flex items-center justify-between mb-2">
                      <Link to={`/user/${app.applicant_id}`} className="text-sm font-bold text-foreground hover:text-primary">{app.applicant_name}</Link>
                      <Badge variant="outline" className={`text-[10px] ${app.status === "accepted" ? "bg-green-100 text-green-700" : app.status === "rejected" ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}>
                        {app.status === "accepted" ? "مقبول" : app.status === "rejected" ? "مرفوض" : "قيد المراجعة"}
                      </Badge>
                    </div>
                    {app.message && <p className="text-xs text-muted-foreground mb-2">{app.message}</p>}
                    <p className="text-[10px] text-muted-foreground mb-2">{timeAgo(app.created_at)}</p>
                    {app.status === "pending" && (
                      <div className="flex gap-2">
                        <Button variant="hero" size="sm" className="flex-1 text-xs" onClick={() => handleUpdateStatus(app.id, "accepted")}>قبول</Button>
                        <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => handleUpdateStatus(app.id, "rejected")}>رفض</Button>
                        <Link to={`/messages?dm=${app.applicant_id}`}>
                          <Button variant="outline" size="sm" className="text-xs"><MessageCircle className="h-3.5 w-3.5" /></Button>
                        </Link>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Apply Form */}
        {!isOwner && !hasApplied && job.is_active && (
          <form onSubmit={handleApply} className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-3">
            <h3 className="font-bold text-foreground">تقدم لهذه الوظيفة</h3>
            <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب رسالة مع طلبك (اختياري)..."
              className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            <Button variant="hero" size="lg" className="w-full" type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <Send className="h-4 w-4" /> إرسال الطلب
            </Button>
          </form>
        )}

        {hasApplied && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-2xl border border-green-200 dark:border-green-800 p-4 text-center">
            <p className="text-sm font-semibold text-green-700 dark:text-green-400">✓ لقد تقدمت لهذه الوظيفة</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default JobDetail;
