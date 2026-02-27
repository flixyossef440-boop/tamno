import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Trophy, Zap, Star, Award, Crown, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";

const LEVEL_CONFIG: Record<string, { label: string; icon: typeof Trophy; emoji: string; minPoints: number; nextLevel: number }> = {
  beginner: { label: "مبتدئ", icon: Star, emoji: "⭐", minPoints: 0, nextLevel: 50 },
  intermediate: { label: "متوسط", icon: Zap, emoji: "⚡", minPoints: 50, nextLevel: 200 },
  professional: { label: "محترف", icon: Award, emoji: "🥇", minPoints: 200, nextLevel: 500 },
  expert: { label: "خبير", icon: Shield, emoji: "🛡️", minPoints: 500, nextLevel: 1000 },
  elite: { label: "نخبة", icon: Crown, emoji: "👑", minPoints: 1000, nextLevel: 2000 },
};

const BADGE_CONFIG: Record<string, { label: string; emoji: string }> = {
  first_project: { label: "أول مشروع", emoji: "🎯" },
  project_master: { label: "خبير مشاريع", emoji: "🏗️" },
  active_bidder: { label: "مزايد نشط", emoji: "🔥" },
  bid_expert: { label: "خبير عروض", emoji: "💎" },
  first_completion: { label: "أول إنجاز", emoji: "✅" },
  completion_pro: { label: "محترف إنجاز", emoji: "🏆" },
  trusted: { label: "موثوق", emoji: "🤝" },
  highly_rated: { label: "تقييم عالي", emoji: "🌟" },
  elite_member: { label: "عضو نخبة", emoji: "👑" },
};

interface GamificationBadgeProps {
  userId: string;
  compact?: boolean;
}

const GamificationBadge = ({ userId, compact = false }: GamificationBadgeProps) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      const { data: gData } = await supabase
        .rpc("get_public_gamification", { p_user_id: userId });
      setData(gData?.[0] ?? null);
    };
    if (userId) fetchData();
  }, [userId]);

  if (!data) {
    const config = LEVEL_CONFIG.beginner;
    if (compact) {
      return (
        <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full">
          {config.emoji} {config.label}
        </span>
      );
    }
    return null;
  }

  const level = LEVEL_CONFIG[data.level] || LEVEL_CONFIG.beginner;
  const progressPercent = Math.min(
    ((data.points - level.minPoints) / (level.nextLevel - level.minPoints)) * 100,
    100
  );
  const badges = (data.badges || []) as string[];

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full font-semibold">
        {level.emoji} {level.label}
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl border border-border p-4 shadow-card space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-foreground text-sm">المستوى والنقاط</h3>
        <span className="text-xs text-muted-foreground">{data.points} نقطة</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">
          {level.emoji}
        </div>
        <div className="flex-1">
          <p className="font-bold text-foreground">{level.label}</p>
          <div className="flex items-center gap-2 mt-1">
            <Progress value={progressPercent} className="h-2 flex-1" />
            <span className="text-[10px] text-muted-foreground whitespace-nowrap">
              {data.points}/{level.nextLevel}
            </span>
          </div>
        </div>
      </div>

      {badges.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-2">الشارات</p>
          <div className="flex flex-wrap gap-1.5">
            {badges.map((badge) => {
              const config = BADGE_CONFIG[badge];
              if (!config) return null;
              return (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 text-[10px] bg-accent text-accent-foreground px-2 py-1 rounded-full"
                >
                  {config.emoji} {config.label}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 text-center pt-1">
        <div>
          <p className="text-sm font-bold text-foreground">{data.projects_published}</p>
          <p className="text-[9px] text-muted-foreground">مشروع</p>
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">{data.bids_submitted}</p>
          <p className="text-[9px] text-muted-foreground">عرض</p>
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">{data.projects_completed}</p>
          <p className="text-[9px] text-muted-foreground">مكتمل</p>
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">{data.positive_reviews}</p>
          <p className="text-[9px] text-muted-foreground">تقييم+</p>
        </div>
      </div>
    </motion.div>
  );
};

export default GamificationBadge;
