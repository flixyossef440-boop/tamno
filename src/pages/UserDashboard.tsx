import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, TrendingUp, Briefcase, DollarSign, Star, BarChart3, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const UserDashboard = () => {
  const { user, profile, role } = useAuth();
  const [stats, setStats] = useState({
    totalProjects: 0, openProjects: 0, completedProjects: 0, cancelledProjects: 0,
    totalBids: 0, acceptedBids: 0, rejectedBids: 0,
    totalEarnings: 0, avgRating: 0, reviewsCount: 0,
  });
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      // Fetch projects
      const { data: projects } = await supabase.from("projects").select("*").eq("owner_id", user.id);
      const pList = projects || [];

      // Fetch bids
      const { data: bids } = await supabase.from("bids").select("*, projects(budget)").eq("bidder_id", user.id);
      const bList = bids || [];

      const acceptedBids = bList.filter(b => b.status === "accepted");
      const totalEarnings = acceptedBids.reduce((sum, b) => sum + (b.price || 0), 0);

      setStats({
        totalProjects: pList.length,
        openProjects: pList.filter(p => p.status === "open").length,
        completedProjects: pList.filter(p => p.status === "completed").length,
        cancelledProjects: pList.filter(p => p.status === "cancelled").length,
        totalBids: bList.length,
        acceptedBids: acceptedBids.length,
        rejectedBids: bList.filter(b => b.status === "rejected").length,
        totalEarnings,
        avgRating: profile?.avg_rating ? Number(profile.avg_rating) : 0,
        reviewsCount: profile?.reviews_count || 0,
      });

      setRecentProjects(pList.slice(0, 5));
      setLoading(false);
    };
    fetch();
  }, [user, profile]);

  if (!user) return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="font-bold text-foreground mb-2">سجل دخول لعرض الإحصائيات</h3>
      <Link to="/auth"><Button variant="hero">تسجيل الدخول</Button></Link>
    </div>
  );

  const kpis = role === "provider" ? [
    { label: "إجمالي العروض", value: stats.totalBids, icon: TrendingUp, sub: `${stats.acceptedBids} مقبول` },
    { label: "الأرباح", value: `${stats.totalEarnings.toLocaleString()} ج.م`, icon: DollarSign, sub: "إجمالي" },
    { label: "التقييم", value: stats.avgRating.toFixed(1), icon: Star, sub: `${stats.reviewsCount} تقييم` },
    { label: "مشاريع مكتملة", value: stats.completedProjects, icon: Briefcase, sub: "إجمالي" },
  ] : [
    { label: "مشاريعي", value: stats.totalProjects, icon: Briefcase, sub: `${stats.openProjects} مفتوح` },
    { label: "مكتملة", value: stats.completedProjects, icon: TrendingUp, sub: `${stats.cancelledProjects} ملغي` },
    { label: "التقييم", value: stats.avgRating.toFixed(1), icon: Star, sub: `${stats.reviewsCount} تقييم` },
    { label: "الميزانية الإجمالية", value: "---", icon: DollarSign, sub: "إجمالي" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/profile" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> حسابي
        </Link>
        <h1 className="text-xl font-extrabold text-foreground">التقارير والإحصائيات</h1>
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 space-y-4 pb-8">
          <div className="grid grid-cols-2 gap-3">
            {kpis.map(k => (
              <div key={k.label} className="bg-card rounded-2xl border border-border p-4 shadow-card">
                <k.icon className="h-5 w-5 text-primary mb-2" />
                <p className="text-2xl font-extrabold text-foreground">{k.value}</p>
                <p className="text-xs font-semibold text-foreground mt-0.5">{k.label}</p>
                <p className="text-[10px] text-muted-foreground">{k.sub}</p>
              </div>
            ))}
          </div>

          {/* Activity Chart Placeholder */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-card">
            <h3 className="font-bold text-foreground mb-3">نشاطك الأخير</h3>
            <div className="flex items-end gap-1 h-24">
              {[40, 65, 30, 80, 55, 90, 45].map((h, i) => (
                <motion.div key={i} initial={{ height: 0 }} animate={{ height: `${h}%` }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className="flex-1 gradient-primary rounded-t-lg" />
              ))}
            </div>
            <div className="flex justify-between mt-2 text-[10px] text-muted-foreground">
              <span>سبت</span><span>أحد</span><span>إثنين</span><span>ثلاثاء</span><span>أربعاء</span><span>خميس</span><span>جمعة</span>
            </div>
          </div>

          {recentProjects.length > 0 && (
            <div className="bg-card rounded-2xl border border-border p-5 shadow-card">
              <h3 className="font-bold text-foreground mb-3">آخر المشاريع</h3>
              <div className="space-y-2">
                {recentProjects.map(p => (
                  <Link key={p.id} to={`/project/${p.id}`} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-xs font-bold text-foreground">{p.title}</p>
                      <p className="text-[10px] text-muted-foreground">{p.category}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      p.status === "open" ? "bg-green-100 text-green-700" :
                      p.status === "completed" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
                    }`}>{p.status === "open" ? "مفتوح" : p.status === "completed" ? "مكتمل" : "قيد التنفيذ"}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default UserDashboard;
