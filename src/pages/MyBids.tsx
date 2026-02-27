import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock, DollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";

const bidStatusMap: Record<string, { label: string; className: string }> = {
  pending: { label: "قيد المراجعة", className: "bg-muted text-muted-foreground border-border" },
  accepted: { label: "مقبول", className: "bg-green-100 text-green-700 border-green-200" },
  rejected: { label: "مرفوض", className: "bg-red-100 text-red-700 border-red-200" },
};

const MyBids = () => {
  const { user } = useAuth();
  const [bids, setBids] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase.from("bids").select("*, projects:project_id(id, title, status)")
        .eq("bidder_id", user.id).order("created_at", { ascending: false });
      setBids(data || []);
      setLoading(false);
    };
    fetch();
  }, [user]);

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-6">
        <Link to="/profile" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowRight className="h-4 w-4" /> حسابي
        </Link>
        <h1 className="text-2xl font-extrabold text-foreground">عروضي</h1>
        <p className="text-sm text-muted-foreground mt-1">{bids.length} عرض</p>
      </div>

      <div className="px-4 space-y-3 pb-8">
        {loading ? (
          <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
        ) : bids.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground mb-4">لم تقدم أي عروض بعد</p>
            <Link to="/projects" className="text-primary font-semibold text-sm">تصفح المشاريع</Link>
          </div>
        ) : (
          bids.map((bid: any, i: number) => (
            <motion.div key={bid.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/project/${(bid.projects as any)?.id}`} className="block bg-card rounded-2xl border border-border p-4 shadow-card">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-bold text-sm text-foreground line-clamp-2 flex-1">{(bid.projects as any)?.title}</h3>
                  <Badge variant="outline" className={`${bidStatusMap[bid.status]?.className} text-[10px] shrink-0 mr-2`}>
                    {bidStatusMap[bid.status]?.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" />{bid.price?.toLocaleString()} ج.م</span>
                  <span>{bid.duration_days} يوم</span>
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{timeAgo(bid.created_at)}</span>
                </div>
                {bid.message && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{bid.message}</p>}
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default MyBids;
