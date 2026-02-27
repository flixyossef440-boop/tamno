import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import ProjectCard from "@/components/ProjectCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSearchParams } from "react-router-dom";

const filters = ["الكل", "مقاولات", "تشطيبات", "صيانة", "نقل", "معدات", "ديكور", "معدات ثقيلة", "دهان السيارات"];

const Projects = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "الكل";
  const [activeFilter, setActiveFilter] = useState(initialCategory);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      setLoading(true);
      let query = supabase.from("projects").select("*").order("created_at", { ascending: false });
      if (activeFilter !== "الكل") {
        query = query.eq("category", activeFilter);
      }
      const { data } = await query;
      setProjects(data || []);
      setLoading(false);
    };
    fetchProjects();
  }, [activeFilter]);

  const formatBudget = (b: number | null) => b ? `${b.toLocaleString()} ج.م` : "غير محدد";
  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    const days = Math.floor(hours / 24);
    return `منذ ${days} يوم`;
  };

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border px-4 pt-12 pb-4 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">المشاريع</h1>
          <Button variant="ghost" size="icon" className="rounded-xl">
            <SlidersHorizontal className="h-5 w-5" />
          </Button>
        </div>
        <SearchBar />
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
          {filters.map((f) => (
            <button key={f} onClick={() => setActiveFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${activeFilter === f ? "gradient-primary text-primary-foreground shadow-sm" : "bg-secondary text-secondary-foreground"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        <p className="text-xs text-muted-foreground">{projects.length} مشروع</p>
        {loading ? (
          <div className="text-center py-10 text-muted-foreground text-sm">جاري التحميل...</div>
        ) : projects.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm">لا توجد مشاريع بعد</div>
        ) : (
          projects.map((project: any, i: number) => (
            <motion.div key={project.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}>
              <ProjectCard
                id={project.id}
                title={project.title}
                category={project.category}
                budget={formatBudget(project.budget)}
                location={project.location || "غير محدد"}
                timeAgo={timeAgo(project.created_at)}
                bidsCount={project.bids_count}
                status={project.status}
              />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default Projects;
