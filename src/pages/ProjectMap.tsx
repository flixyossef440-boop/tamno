import { useState, useEffect, lazy, Suspense } from "react";
import { ArrowRight, MapPin, List } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import ProjectCard from "@/components/ProjectCard";

const LeafletMap = lazy(() => import("@/components/LeafletMap"));

const cityCoords: Record<string, [number, number]> = {
  "القاهرة": [30.0444, 31.2357],
  "الإسكندرية": [31.2001, 29.9187],
  "الجيزة": [30.0131, 31.2089],
  "المنصورة": [31.0409, 31.3785],
  "طنطا": [30.7865, 31.0004],
  "أسيوط": [27.1783, 31.1859],
  "الزقازيق": [30.5877, 31.5020],
  "دمياط": [31.4175, 31.8133],
  "بورسعيد": [31.2653, 32.3019],
  "السويس": [29.9668, 32.5498],
  "التجمع الخامس": [30.0074, 31.4913],
  "مدينة نصر": [30.0511, 31.3656],
  "المعادي": [29.9602, 31.2569],
  "6 أكتوبر": [29.9285, 30.9188],
};

const getCoords = (location: string): [number, number] | null => {
  for (const [city, coords] of Object.entries(cityCoords)) {
    if (location?.includes(city)) return coords;
  }
  return null;
};

const ProjectMap = () => {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"map" | "list">("map");

  useEffect(() => {
    const fetchProjects = async () => {
      const { data } = await supabase.from("projects").select("*")
        .eq("status", "open").eq("is_approved", true)
        .order("created_at", { ascending: false }).limit(50);
      setProjects(data || []);
      setLoading(false);
    };
    fetchProjects();
  }, []);

  const projectsWithCoords = projects
    .filter(p => p.location && getCoords(p.location))
    .map(p => ({ id: p.id, title: p.title, location: p.location, budget: p.budget, coords: getCoords(p.location)! }));

  const formatBudget = (b: number | null) => b ? `${b.toLocaleString()} ج.م` : "غير محدد";
  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> المشاريع
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-foreground">خريطة المشاريع</h1>
          <div className="flex gap-1 bg-secondary rounded-xl p-1">
            <button onClick={() => setView("map")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === "map" ? "bg-primary text-primary-foreground" : "text-secondary-foreground"}`}>
              <MapPin className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => setView("list")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === "list" ? "bg-primary text-primary-foreground" : "text-secondary-foreground"}`}>
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-1">{projectsWithCoords.length} مشروع على الخريطة</p>
      </div>

      {view === "map" ? (
        <div className="px-4 pb-4">
          <div className="rounded-2xl overflow-hidden border border-border" style={{ height: "60vh" }}>
            <Suspense fallback={<p className="text-center text-muted-foreground py-10">جاري تحميل الخريطة...</p>}>
              <LeafletMap projects={projectsWithCoords} />
            </Suspense>
          </div>
        </div>
      ) : (
        <div className="px-4 space-y-3 pb-8">
          {projects.map(p => (
            <ProjectCard key={p.id} id={p.id} title={p.title} category={p.category}
              budget={formatBudget(p.budget)} location={p.location || "غير محدد"}
              timeAgo={timeAgo(p.created_at)} bidsCount={p.bids_count} status={p.status} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectMap;
