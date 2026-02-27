import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { MapPin, DollarSign, Clock, Briefcase, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const jobTypeLabels: Record<string, string> = {
  full_time: "دوام كامل",
  part_time: "دوام جزئي",
  contract: "عقد مؤقت",
  freelance: "عمل حر",
};

const Jobs = () => {
  const { user, role } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchJobs = async () => {
      const { data } = await supabase
        .from("jobs")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      setJobs(data || []);
      setLoading(false);
    };
    fetchJobs();
  }, []);

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  const filtered = jobs.filter(
    (j) =>
      j.title?.includes(search) ||
      j.category?.includes(search) ||
      j.location?.includes(search)
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-extrabold text-foreground">فرص العمل</h1>
            <p className="text-sm text-muted-foreground">تصفح الوظائف المتاحة</p>
          </div>
          {user && (role === "employer" || role === "admin") && (
            <Link to="/create-job">
              <Button variant="hero" size="sm" className="rounded-xl">
                <Plus className="h-4 w-4" />
                نشر وظيفة
              </Button>
            </Link>
          )}
        </div>

        <div className="relative mb-4">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن وظيفة..."
            className="w-full h-11 pr-10 pl-4 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
      </div>

      <div className="px-4 space-y-3 pb-24">
        {loading ? (
          <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
        ) : filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-10">لا توجد وظائف متاحة حالياً</p>
        ) : (
          filtered.map((job, i) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link to={`/job/${job.id}`}>
                <div className="bg-card rounded-2xl border border-border p-4 shadow-card hover:shadow-md transition-shadow space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-bold text-foreground text-sm leading-relaxed">{job.title}</h3>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {jobTypeLabels[job.job_type] || job.job_type}
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {job.category}
                        </Badge>
                      </div>
                    </div>
                    <Briefcase className="h-5 w-5 text-primary shrink-0" />
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {(job.salary_min || job.salary_max) && (
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3.5 w-3.5" />
                        {job.salary_min && job.salary_max
                          ? `${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()} ج.م`
                          : job.salary_min
                          ? `من ${job.salary_min.toLocaleString()} ج.م`
                          : `حتى ${job.salary_max.toLocaleString()} ج.م`}
                      </span>
                    )}
                    {job.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {job.location}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {timeAgo(job.created_at)}
                    </span>
                  </div>

                  {job.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>
                  )}
                </div>
              </Link>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default Jobs;
