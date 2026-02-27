import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Building2, Paintbrush, Truck, Wrench, HardHat, Hammer, Cog, Car, TrendingUp, MapPin as MapPinIcon } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import CategoryCard from "@/components/CategoryCard";
import ProjectCard from "@/components/ProjectCard";
import { Button } from "@/components/ui/button";
import heroBg from "@/assets/hero-bg.jpg";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const categories = [
  { icon: Building2, label: "مقاولات", count: 0 },
  { icon: Paintbrush, label: "تشطيبات", count: 0 },
  { icon: Wrench, label: "صيانة", count: 0 },
  { icon: Truck, label: "نقل", count: 0 },
  { icon: HardHat, label: "معدات", count: 0 },
  { icon: Hammer, label: "ديكور", count: 0 },
  { icon: Cog, label: "معدات ثقيلة", count: 0 },
  { icon: Car, label: "دهان السيارات", count: 0 },
];

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);

  useEffect(() => {
    const fetchLatest = async () => {
      const { data } = await supabase.from("projects").select("*").order("created_at", { ascending: false }).limit(4);
      setProjects(data || []);
    };
    fetchLatest();
  }, []);

  const formatBudget = (b: number | null) => b ? `${b.toLocaleString()} ج.م` : "غير محدد";
  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url(${heroBg})` }} />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-background" />
        
        <div className="relative px-4 pt-12 pb-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-foreground">تمنو</h1>
                <p className="text-sm text-muted-foreground mt-0.5">منصة المقاولات الأولى</p>
              </div>
              {!user ? (
                <Link to="/auth">
                  <Button variant="outline" size="sm" className="rounded-xl">تسجيل الدخول</Button>
                </Link>
              ) : (
                <Link to="/profile">
                  <Button variant="outline" size="sm" className="rounded-xl">حسابي</Button>
                </Link>
              )}
            </div>

            <h2 className="text-xl font-bold text-foreground mb-1">ابحث عن أفضل المقاولين</h2>
            <p className="text-sm text-muted-foreground mb-4">آلاف المشاريع والمقاولين في مكان واحد</p>
            <SearchBar />
          </motion.div>
        </div>
      </div>

      <div className="px-4 space-y-6 pb-6">
        {/* Categories */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-foreground">التصنيفات</h3>
            <Link to="/projects" className="text-xs text-primary font-semibold">عرض الكل</Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
            {categories.map((cat) => (
              <CategoryCard key={cat.label} {...cat} onClick={() => navigate(`/projects?category=${encodeURIComponent(cat.label)}`)} />
            ))}
          </div>
        </motion.section>

        {/* Stats */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
          className="gradient-primary rounded-2xl p-5 text-primary-foreground text-center">
          <p className="text-sm font-bold leading-relaxed">لا تكتفي بالوصول إلى النجاح، بل استمر لتظل فيه.</p>
        </motion.section>

        {/* Quick Links */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}
          className="grid grid-cols-2 gap-3">
          <Link to="/community" className="flex items-center gap-3 bg-card rounded-2xl border border-border p-4 shadow-card hover:bg-accent/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground text-xs">نشاط المجتمع</h3>
            </div>
          </Link>
          <Link to="/map" className="flex items-center gap-3 bg-card rounded-2xl border border-border p-4 shadow-card hover:bg-accent/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <MapPinIcon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-foreground text-xs">خريطة المشاريع</h3>
            </div>
          </Link>
        </motion.section>

        {/* Latest Projects */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-foreground">أحدث المشاريع</h3>
            <Link to="/projects" className="text-xs text-primary font-semibold">عرض الكل</Link>
          </div>
          <div className="space-y-3">
            {projects.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">لا توجد مشاريع بعد. كن أول من ينشر مشروع!</p>
            ) : (
              projects.map((project: any) => (
                <ProjectCard key={project.id} id={project.id} title={project.title} category={project.category}
                  budget={formatBudget(project.budget)} location={project.location || "غير محدد"}
                  timeAgo={timeAgo(project.created_at)} bidsCount={project.bids_count} status={project.status} />
              ))
            )}
          </div>
        </motion.section>

        {/* CTA */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-foreground rounded-2xl p-6 text-center">
          <h3 className="text-lg font-bold text-background mb-2">عندك مشروع؟</h3>
          <p className="text-sm text-background/70 mb-4">انشر مشروعك الآن واستقبل عروض من أفضل المقاولين</p>
          <Link to="/create-project"><Button variant="hero" size="lg">انشر مشروعك مجانًا</Button></Link>
        </motion.section>
      </div>
    </div>
  );
};

export default Index;
