import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ReputationScoreProps {
  userId: string;
  compact?: boolean;
}

const getScoreColor = (score: number) => {
  if (score >= 80) return { bg: "bg-emerald-500/15", text: "text-emerald-600", ring: "ring-emerald-500/30" };
  if (score >= 60) return { bg: "bg-primary/15", text: "text-primary", ring: "ring-primary/30" };
  if (score >= 40) return { bg: "bg-amber-500/15", text: "text-amber-600", ring: "ring-amber-500/30" };
  return { bg: "bg-red-500/15", text: "text-red-600", ring: "ring-red-500/30" };
};

const getScoreLabel = (score: number) => {
  if (score >= 80) return "ممتاز";
  if (score >= 60) return "جيد";
  if (score >= 40) return "مقبول";
  return "ضعيف";
};

const ReputationScore = ({ userId, compact = false }: ReputationScoreProps) => {
  const [score, setScore] = useState<number | null>(null);

  useEffect(() => {
    const fetchScore = async () => {
      const { data } = await supabase
        .rpc("get_public_gamification", { p_user_id: userId });
      setScore(data?.[0]?.reputation_score ?? null);
    };
    if (userId) fetchScore();
  }, [userId]);

  const displayScore = score ?? 50;
  const colors = getScoreColor(displayScore);

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md ring-1 ${colors.bg} ${colors.text} ${colors.ring}`}>
        <Shield className="h-2.5 w-2.5" />
        {Math.round(displayScore)}
      </span>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl ring-1 ${colors.bg} ${colors.ring}`}
    >
      <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${colors.bg}`}>
        <span className={`text-sm font-extrabold ${colors.text}`}>{Math.round(displayScore)}</span>
      </div>
      <div>
        <p className={`text-[10px] font-bold ${colors.text}`}>سمعة Tamno</p>
        <p className="text-[9px] text-muted-foreground">{getScoreLabel(displayScore)}</p>
      </div>
    </motion.div>
  );
};

export default ReputationScore;
