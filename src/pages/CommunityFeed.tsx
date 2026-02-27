import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Briefcase, Star, UserPlus, Trophy, TrendingUp, 
  MapPin, Clock, Crown, Award, Zap 
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";

interface FeedItem {
  id: string;
  type: "new_project" | "five_star" | "new_member" | "project_completed";
  title: string;
  subtitle: string;
  emoji: string;
  time: string;
  link?: string;
}

interface TopProvider {
  user_id: string;
  full_name: string;
  points: number;
  level: string;
  rank: number;
}

const LEVEL_EMOJI: Record<string, string> = {
  beginner: "⭐",
  intermediate: "⚡",
  professional: "🥇",
  expert: "🛡️",
  elite: "👑",
};

const LEVEL_LABEL: Record<string, string> = {
  beginner: "مبتدئ",
  intermediate: "متوسط",
  professional: "محترف",
  expert: "خبير",
  elite: "نخبة",
};

const CommunityFeed = () => {
  const { user, profile } = useAuth();
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [topProviders, setTopProviders] = useState<TopProvider[]>([]);
  const [loading, setLoading] = useState(true);

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "الآن";
    if (mins < 60) return `منذ ${mins} دقيقة`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  useEffect(() => {
    const fetchFeed = async () => {
      const items: FeedItem[] = [];

      // 1. Recent projects (optionally filtered by user location)
      let projectQuery = supabase
        .from("projects")
        .select("id, title, category, location, created_at")
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(5);

      const { data: projects } = await projectQuery;
      (projects || []).forEach((p: any) => {
        items.push({
          id: `project-${p.id}`,
          type: "new_project",
          title: p.title,
          subtitle: `${p.category} • ${p.location || "غير محدد"}`,
          emoji: "📋",
          time: timeAgo(p.created_at),
          link: `/project/${p.id}`,
        });
      });

      // 2. Recent 5-star reviews
      const { data: reviews } = await supabase
        .from("reviews")
        .select("id, rating, created_at, reviewed_id")
        .gte("rating", 5)
        .order("created_at", { ascending: false })
        .limit(3);

      if (reviews) {
        const userIds = reviews.map((r: any) => r.reviewed_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);

        const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p.full_name]));
        
        reviews.forEach((r: any) => {
          const name = profileMap.get(r.reviewed_id) || "مقاول";
          items.push({
            id: `review-${r.id}`,
            type: "five_star",
            title: `${name} حصل على تقييم 5 نجوم ⭐`,
            subtitle: "أداء متميز!",
            emoji: "🌟",
            time: timeAgo(r.created_at),
            link: `/user/${r.reviewed_id}`,
          });
        });
      }

      // 3. New members (recent profiles)
      const { data: newMembers } = await supabase
        .from("profiles")
        .select("user_id, full_name, created_at")
        .order("created_at", { ascending: false })
        .limit(3);

      (newMembers || []).forEach((m: any) => {
        items.push({
          id: `member-${m.user_id}`,
          type: "new_member",
          title: `${m.full_name} انضم للمنصة`,
          subtitle: "عضو جديد في المجتمع",
          emoji: "👋",
          time: timeAgo(m.created_at),
          link: `/user/${m.user_id}`,
        });
      });

      // 4. Completed projects
      const { data: completed } = await supabase
        .from("projects")
        .select("id, title, category, created_at")
        .eq("status", "completed")
        .order("updated_at", { ascending: false })
        .limit(3);

      (completed || []).forEach((p: any) => {
        items.push({
          id: `completed-${p.id}`,
          type: "project_completed",
          title: `تم إنجاز: ${p.title}`,
          subtitle: p.category,
          emoji: "✅",
          time: timeAgo(p.created_at),
          link: `/project/${p.id}`,
        });
      });

      // Sort by recency (newest first based on time string - approximate)
      items.sort((a, b) => {
        const getMinutes = (t: string) => {
          if (t === "الآن") return 0;
          const num = parseInt(t.match(/\d+/)?.[0] || "999");
          if (t.includes("دقيقة")) return num;
          if (t.includes("ساعة")) return num * 60;
          return num * 1440;
        };
        return getMinutes(a.time) - getMinutes(b.time);
      });

      setFeedItems(items);

      // Fetch top 3 providers this week
      const { data: topData } = await supabase
        .from("user_gamification")
        .select("user_id, points, level")
        .order("points", { ascending: false })
        .limit(3);

      if (topData && topData.length > 0) {
        const topUserIds = topData.map((t: any) => t.user_id);
        const { data: topProfiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", topUserIds);

        const nameMap = new Map((topProfiles || []).map((p: any) => [p.user_id, p.full_name]));

        setTopProviders(
          topData.map((t: any, i: number) => ({
            user_id: t.user_id,
            full_name: nameMap.get(t.user_id) || "مستخدم",
            points: t.points,
            level: t.level,
            rank: i + 1,
          }))
        );
      }

      setLoading(false);
    };

    fetchFeed();
  }, []);

  const FEED_ICON: Record<string, typeof Briefcase> = {
    new_project: Briefcase,
    five_star: Star,
    new_member: UserPlus,
    project_completed: Trophy,
  };

  const FEED_COLOR: Record<string, string> = {
    new_project: "bg-primary/10 text-primary",
    five_star: "bg-yellow-100 text-yellow-600",
    new_member: "bg-green-100 text-green-600",
    project_completed: "bg-blue-100 text-blue-600",
  };

  const RANK_STYLE = [
    "bg-gradient-to-r from-yellow-400 to-amber-500 text-white",
    "bg-gradient-to-r from-gray-300 to-gray-400 text-white",
    "bg-gradient-to-r from-amber-600 to-amber-700 text-white",
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="gradient-primary px-4 pt-12 pb-6 rounded-b-[2rem]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl font-extrabold text-primary-foreground">نشاط المجتمع</h1>
          <p className="text-sm text-primary-foreground/80 mt-1">تابع آخر أخبار المنصة والمقاولين</p>
        </motion.div>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-24">
        {/* Top 3 Providers */}
        {topProviders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-card rounded-2xl border border-border p-4 shadow-card"
          >
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-primary" />
              <h3 className="font-bold text-foreground text-sm">أفضل 3 هذا الأسبوع</h3>
            </div>
            <div className="space-y-2">
              {topProviders.map((provider) => (
                <Link
                  key={provider.user_id}
                  to={`/user/${provider.user_id}`}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-accent transition-colors"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${RANK_STYLE[provider.rank - 1]}`}>
                    {provider.rank}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{provider.full_name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {LEVEL_EMOJI[provider.level]} {LEVEL_LABEL[provider.level]} • {provider.points} نقطة
                    </p>
                  </div>
                  {provider.rank === 1 && <Crown className="h-5 w-5 text-yellow-500" />}
                  {provider.rank === 2 && <Award className="h-5 w-5 text-gray-400" />}
                  {provider.rank === 3 && <Zap className="h-5 w-5 text-amber-600" />}
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {/* Feed */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="font-bold text-foreground text-sm mb-3">آخر الأنشطة</h3>
          {feedItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="font-semibold text-foreground">لا توجد أنشطة بعد</p>
              <p className="text-sm text-muted-foreground mt-1">ستظهر الأنشطة هنا عند استخدام المنصة</p>
            </div>
          ) : (
            <div className="space-y-2">
              {feedItems.map((item, index) => {
                const IconComponent = FEED_ICON[item.type] || Briefcase;
                const colorClass = FEED_COLOR[item.type] || "bg-accent text-accent-foreground";
                const content = (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                    className="flex items-start gap-3 p-3 bg-card rounded-xl border border-border shadow-sm hover:bg-accent/50 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground leading-snug">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground flex-shrink-0">
                      <Clock className="h-3 w-3" />
                      {item.time}
                    </div>
                  </motion.div>
                );

                return item.link ? (
                  <Link key={item.id} to={item.link} className="block">
                    {content}
                  </Link>
                ) : (
                  content
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default CommunityFeed;
