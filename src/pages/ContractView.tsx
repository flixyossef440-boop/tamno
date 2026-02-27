import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, FileText, CheckCircle, XCircle, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const statusMap: Record<string, { label: string; color: string; icon: any }> = {
  active: { label: "ساري", color: "bg-green-100 text-green-700", icon: CheckCircle },
  completed: { label: "مكتمل", color: "bg-muted text-muted-foreground", icon: CheckCircle },
  cancelled: { label: "ملغي", color: "bg-red-100 text-red-700", icon: XCircle },
  disputed: { label: "متنازع عليه", color: "bg-yellow-100 text-yellow-700", icon: AlertTriangle },
};

const ContractView = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [contract, setContract] = useState<any>(null);
  const [project, setProject] = useState<any>(null);
  const [employer, setEmployer] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data: c } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
      if (!c) { setLoading(false); return; }
      setContract(c);
      const [pRes, eRes, prRes] = await Promise.all([
        supabase.from("projects").select("title, category").eq("id", c.project_id).maybeSingle(),
        supabase.from("profiles_public").select("full_name").eq("user_id", c.employer_id).maybeSingle(),
        supabase.from("profiles_public").select("full_name").eq("user_id", c.provider_id).maybeSingle(),
      ]);
      setProject(pRes.data);
      setEmployer(eRes.data);
      setProvider(prRes.data);
      setLoading(false);
    };
    if (id) fetch();
  }, [id]);

  const handleComplete = async () => {
    await supabase.from("contracts").update({ status: "completed", completed_at: new Date().toISOString() } as any).eq("id", id);
    toast.success("تم إتمام العقد بنجاح");
    setContract((prev: any) => ({ ...prev, status: "completed" }));
  };

  const handleDispute = () => navigate(`/disputes/new?project=${contract?.project_id}&contract=${id}`);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">جاري التحميل...</div>;
  if (!contract) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">العقد غير موجود</div>;

  const s = statusMap[contract.status] || statusMap.active;

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/my-projects" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> مشاريعي
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center">
            <FileText className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-foreground">العقد الرقمي</h1>
            <Badge variant="outline" className={`${s.color} text-[10px]`}>{s.label}</Badge>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 space-y-4 pb-8">
        <div className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-4">
          <h3 className="font-bold text-foreground border-b border-border pb-2">تفاصيل العقد</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">المشروع</span>
              <Link to={`/project/${contract.project_id}`} className="font-bold text-primary">{project?.title}</Link>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">صاحب المشروع</span>
              <span className="font-semibold text-foreground">{employer?.full_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">المقاول</span>
              <span className="font-semibold text-foreground">{provider?.full_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">السعر المتفق عليه</span>
              <span className="font-bold text-primary">{Number(contract.agreed_price).toLocaleString()} ج.م</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">المدة المتفق عليها</span>
              <span className="font-semibold text-foreground">{contract.agreed_duration_days} يوم</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">تاريخ التوقيع</span>
              <span className="text-foreground">{new Date(contract.signed_at).toLocaleDateString("ar-EG")}</span>
            </div>
          </div>
        </div>

        {contract.terms && (
          <div className="bg-card rounded-2xl border border-border p-5 shadow-card">
            <h3 className="font-bold text-foreground mb-2">الشروط والأحكام</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{contract.terms}</p>
          </div>
        )}

        {contract.status === "active" && user && (user.id === contract.employer_id || user.id === contract.provider_id) && (
          <div className="flex gap-2">
            {user.id === contract.employer_id && (
              <Button variant="hero" className="flex-1" onClick={handleComplete}>
                <CheckCircle className="h-4 w-4" /> إتمام العقد
              </Button>
            )}
            <Button variant="outline" className="flex-1 text-destructive border-destructive/30" onClick={handleDispute}>
              <AlertTriangle className="h-4 w-4" /> فتح نزاع
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default ContractView;
