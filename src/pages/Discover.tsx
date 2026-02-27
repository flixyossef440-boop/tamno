import { useState, useEffect } from "react";
import { Search, Star, MapPin, MessageSquare, Briefcase, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

interface PublicProfile {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  skills: string[] | null;
  avg_rating: number | null;
  reviews_count: number | null;
  projects_count: number | null;
}

const Discover = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [hasProject, setHasProject] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) { setHasProject(false); setLoading(false); return; }
    // Admins bypass the completed project requirement
    if (role === "admin") { setHasProject(true); return; }
    const checkCompletedProject = async () => {
      const { count } = await supabase
        .from("contracts")
        .select("id", { count: "exact", head: true })
        .eq("employer_id", user.id)
        .eq("status", "completed");
      setHasProject((count ?? 0) > 0);
    };
    checkCompletedProject();
  }, [user, role]);

  useEffect(() => {
    if (!hasProject) { setLoading(false); return; }
    const fetchProfiles = async () => {
      setLoading(true);
      let q = supabase
        .from("profiles_public")
        .select("user_id, full_name, avatar_url, bio, location, skills, avg_rating, reviews_count, projects_count")
        .neq("user_id", user?.id ?? "")
        .order("avg_rating", { ascending: false })
        .limit(50);

      if (query.trim()) {
        q = q.ilike("full_name", `%${query.trim()}%`);
      }

      const { data } = await q;
      setProfiles((data as PublicProfile[]) || []);
      setLoading(false);
    };
    fetchProfiles();
  }, [query, user, hasProject]);

  const startChat = (targetUserId: string) => {
    navigate(`/messages?dm=${targetUserId}`);
  };

  if (hasProject === false) {
    return (
      <div className="min-h-screen pb-24">
        <div className="px-4 pt-12 pb-4">
          <h1 className="text-xl font-bold text-foreground mb-1">استكشاف</h1>
          <p className="text-sm text-muted-foreground mb-4">ابحث عن مقاولين ومتخصصين</p>
        </div>
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <CheckCircle className="h-8 w-8 text-primary" />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-2">أكمل مشروعك الأول</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">
            لتتمكن من استكشاف المقاولين والتواصل معهم، يجب إتمام مشروعك الأول مع عامل
          </p>
          <Button variant="hero" size="lg" className="w-full max-w-xs" onClick={() => navigate("/my-projects")}>
            <Briefcase className="h-4 w-4" /> عرض مشاريعي
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="px-4 pt-12 pb-4">
        <h1 className="text-xl font-bold text-foreground mb-1">استكشاف</h1>
        <p className="text-sm text-muted-foreground mb-4">ابحث عن مقاولين ومتخصصين</p>

        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم..."
            className="w-full h-12 pr-11 pl-4 rounded-xl border border-border bg-secondary/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="px-4 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Search className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">لا توجد نتائج</p>
        </div>
      ) : (
        <div className="px-4 space-y-3">
          {profiles.map((p, i) => (
            <motion.div
              key={p.user_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-card rounded-2xl border border-border p-4"
            >
              <div className="flex items-start gap-3">
                <Link to={`/user/${p.user_id}`}>
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={p.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {p.full_name?.charAt(0) || "؟"}
                    </AvatarFallback>
                  </Avatar>
                </Link>

                <div className="flex-1 min-w-0">
                  <Link to={`/user/${p.user_id}`} className="font-bold text-sm text-foreground hover:text-primary transition-colors">
                    {p.full_name || "مستخدم"}
                  </Link>

                  {p.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" /> {p.location}
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-1">
                    {(p.avg_rating ?? 0) > 0 && (
                      <span className="flex items-center gap-0.5 text-xs text-amber-500">
                        <Star className="h-3 w-3 fill-current" />
                        {Number(p.avg_rating).toFixed(1)}
                        <span className="text-muted-foreground">({p.reviews_count})</span>
                      </span>
                    )}
                  </div>

                  {p.skills && p.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {p.skills.slice(0, 3).map((s) => (
                        <Badge key={s} variant="secondary" className="text-[10px] px-2 py-0.5">
                          {s}
                        </Badge>
                      ))}
                      {p.skills.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">+{p.skills.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>

                {user && p.user_id !== user.id && (
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 rounded-xl shrink-0"
                    onClick={() => startChat(p.user_id)}
                  >
                    <MessageSquare className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Discover;
