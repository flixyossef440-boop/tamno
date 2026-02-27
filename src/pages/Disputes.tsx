import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, AlertTriangle, Loader2, Send, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const statusMap: Record<string, { label: string; color: string }> = {
  open: { label: "مفتوح", color: "bg-yellow-100 text-yellow-700" },
  under_review: { label: "قيد المراجعة", color: "bg-blue-100 text-blue-700" },
  resolved: { label: "تم الحل", color: "bg-green-100 text-green-700" },
  closed: { label: "مغلق", color: "bg-muted text-muted-foreground" },
};

const Disputes = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New dispute form
  const isNew = window.location.pathname.includes("/new");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const projectId = searchParams.get("project");
  const contractId = searchParams.get("contract");

  useEffect(() => {
    if (!user || isNew) { setLoading(false); return; }
    const fetch = async () => {
      const { data } = await supabase.from("disputes").select("*, projects(title)")
        .or(`filed_by.eq.${user.id},against_user.eq.${user.id}`)
        .order("created_at", { ascending: false });
      setDisputes(data || []);
      setLoading(false);
    };
    fetch();
  }, [user, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !projectId) return;
    setSubmitting(true);

    // Find the other party
    const { data: project } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
    const { data: acceptedBid } = await supabase.from("bids").select("bidder_id").eq("project_id", projectId).eq("status", "accepted").maybeSingle();
    
    const againstUser = project?.owner_id === user.id ? acceptedBid?.bidder_id : project?.owner_id;
    if (!againstUser) { toast.error("لا يمكن تحديد الطرف الآخر"); setSubmitting(false); return; }

    const { error } = await supabase.from("disputes").insert({
      project_id: projectId,
      contract_id: contractId || null,
      filed_by: user.id,
      against_user: againstUser,
      reason,
      description: description || null,
    } as any);

    if (error) toast.error(error.message);
    else { toast.success("تم تقديم الشكوى بنجاح"); navigate("/disputes"); }
    setSubmitting(false);
  };

  if (!user) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="font-bold text-foreground mb-2">سجل دخول لعرض الشكاوى</h3>
      <Link to="/auth"><Button variant="hero">تسجيل الدخول</Button></Link>
    </div>
  );

  if (isNew) return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/disputes" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> الشكاوى
        </Link>
        <h1 className="text-xl font-extrabold text-foreground">تقديم شكوى جديدة</h1>
      </div>
      <motion.form onSubmit={handleSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 space-y-4 pb-8">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">سبب الشكوى</label>
          <select value={reason} onChange={e => setReason(e.target.value)} required
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground text-sm">
            <option value="">اختر السبب</option>
            <option value="عدم الالتزام بالموعد">عدم الالتزام بالموعد</option>
            <option value="جودة العمل سيئة">جودة العمل سيئة</option>
            <option value="عدم الدفع">عدم الدفع</option>
            <option value="احتيال">احتيال</option>
            <option value="سلوك غير لائق">سلوك غير لائق</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">تفاصيل الشكوى</label>
          <textarea rows={5} value={description} onChange={e => setDescription(e.target.value)}
            placeholder="اشرح المشكلة بالتفصيل..."
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <Send className="h-4 w-4" /> إرسال الشكوى
        </Button>
      </motion.form>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/profile" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> حسابي
        </Link>
        <h1 className="text-xl font-extrabold text-foreground">الشكاوى والنزاعات</h1>
        <p className="text-sm text-muted-foreground mt-1">{disputes.length} شكوى</p>
      </div>

      <div className="px-4 space-y-3 pb-8">
        {loading ? (
          <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
        ) : disputes.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-bold text-foreground">لا توجد شكاوى</p>
            <p className="text-sm text-muted-foreground mt-1">لم يتم تقديم أي شكاوى بعد</p>
          </motion.div>
        ) : (
          disputes.map((d: any, i: number) => {
            const s = statusMap[d.status] || statusMap.open;
            return (
              <motion.div key={d.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-card rounded-2xl border border-border p-4 shadow-card">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-foreground">{d.reason}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{(d.projects as any)?.title}</p>
                  </div>
                  <Badge variant="outline" className={`${s.color} text-[10px]`}>{s.label}</Badge>
                </div>
                {d.description && <p className="text-xs text-muted-foreground line-clamp-2">{d.description}</p>}
                <p className="text-[10px] text-muted-foreground mt-2">{new Date(d.created_at).toLocaleDateString("ar-EG")}</p>
                {d.resolution && (
                  <div className="mt-2 p-2 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-xs font-bold text-green-700">القرار:</p>
                    <p className="text-xs text-green-600">{d.resolution}</p>
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Disputes;
