import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Star, User, MapPin, Briefcase, Phone, Mail, BadgeCheck, MessageCircle } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import GamificationBadge from "@/components/GamificationBadge";
import ReputationScore from "@/components/ReputationScore";
import { useAuth } from "@/contexts/AuthContext";

const ProviderProfile = () => {
  const { userId } = useParams();
  const { user, role: currentUserRole } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      let p: any = null;
      if (currentUserRole === "admin") {
        const { data } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
        p = data;
      } else {
        const { data } = await supabase.from("profiles_public").select("*").eq("user_id", userId).maybeSingle();
        p = data;
      }
      setProfile(p);
      const { data: r } = await supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle();
      setRole(r?.role ?? null);
      const { data: revs } = await supabase.from("reviews").select("*")
        .eq("reviewed_id", userId).order("created_at", { ascending: false }).limit(10);
      // Fetch reviewer names separately (no FK relationship)
      const revData = revs || [];
      const revUserIds = [...new Set(revData.map((r: any) => r.reviewer_id))];
      if (revUserIds.length > 0) {
        const { data: revProfiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", revUserIds);
        const revNameMap = new Map(revProfiles?.map((p: any) => [p.user_id, p.full_name]) || []);
        setReviews(revData.map((r: any) => ({ ...r, reviewer: { full_name: revNameMap.get(r.reviewer_id) || "مستخدم" } })));
      } else {
        setReviews([]);
      }
      setLoading(false);
    };
    if (userId) fetch();
  }, [userId, currentUserRole]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">جاري التحميل...</div>;
  if (!profile) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">المستخدم غير موجود</div>;

  return (
    <div className="min-h-screen bg-background">
      <div className="gradient-primary px-4 pt-12 pb-8 rounded-b-[2rem]">
        <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-primary-foreground/80 mb-4">
          <ArrowRight className="h-4 w-4" /> رجوع
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-primary-foreground/20 flex items-center justify-center text-3xl">
            {role === "provider" ? "👷" : "🏢"}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-primary-foreground">{profile.full_name || "مستخدم"}</h2>
              {role === "admin" && <BadgeCheck className="h-5 w-5 text-blue-400 fill-blue-400/20" />}
            </div>
            <div className="flex items-center gap-2">
              <p className="text-sm text-primary-foreground/80">{role === "admin" ? "مدير النظام" : role === "provider" ? "مقاول / عامل" : "صاحب مشروع"}</p>
              {userId && <GamificationBadge userId={userId} compact />}
              {userId && <ReputationScore userId={userId} compact />}
            </div>
            {profile.location && (
              <p className="text-xs text-primary-foreground/70 flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3" /> {profile.location}
              </p>
            )}
          </div>
        </motion.div>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-8">
        {/* Contact / Chat */}
        {currentUserRole === "admin" && profile?.phone && (
          <div className="bg-card rounded-2xl border border-border p-4 shadow-card space-y-2">
            <h3 className="font-bold text-foreground mb-2">بيانات التواصل</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Phone className="h-4 w-4 text-primary" /> {profile.phone}
            </p>
          </div>
        )}
        {user && user.id !== userId && (
          <Link to={`/messages?dm=${userId}`}>
            <Button variant="outline" className="w-full rounded-xl">
              <MessageCircle className="h-4 w-4" />
              محادثة
            </Button>
          </Link>
        )}
        {/* Stats */}
        <div className="bg-card rounded-2xl border border-border p-4 shadow-card grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xl font-extrabold text-foreground">{profile.projects_count || 0}</p>
            <p className="text-[10px] text-muted-foreground">مشروع</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-foreground">{profile.bids_count || 0}</p>
            <p className="text-[10px] text-muted-foreground">عرض</p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-0.5">
              <Star className="h-4 w-4 text-primary fill-primary" />
              <p className="text-xl font-extrabold text-foreground">{profile.avg_rating ? Number(profile.avg_rating).toFixed(1) : "0"}</p>
            </div>
            <p className="text-[10px] text-muted-foreground">{profile.reviews_count || 0} تقييم</p>
          </div>
        </div>

        {userId && <GamificationBadge userId={userId} />}

        {/* Reputation */}
        {userId && (
          <div className="flex justify-center">
            <ReputationScore userId={userId} />
          </div>
        )}

        {/* Portfolio Link */}
        <Link to={`/portfolio/${userId}`} className="bg-card rounded-2xl border border-border p-4 shadow-card flex items-center justify-between hover:bg-accent/50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-accent-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">معرض الأعمال</span>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground rotate-180" />
        </Link>

        {/* Bio */}
        {profile.bio && (
          <div className="bg-card rounded-2xl border border-border p-4 shadow-card">
            <h3 className="font-bold text-foreground mb-2">نبذة</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{profile.bio}</p>
          </div>
        )}

        {/* Skills */}
        {profile.skills && profile.skills.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-4 shadow-card">
            <h3 className="font-bold text-foreground mb-2">المهارات</h3>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill: string) => (
                <Badge key={skill} variant="secondary" className="text-xs">{skill}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Reviews */}
        <div>
          <h3 className="font-bold text-foreground mb-3">التقييمات ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد تقييمات بعد</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev: any) => (
                <div key={rev.id} className="bg-card rounded-2xl border border-border p-4 shadow-card">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold text-foreground">{(rev.reviewer as any)?.full_name || "مستخدم"}</p>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < rev.rating ? "text-primary fill-primary" : "text-muted-foreground"}`} />
                      ))}
                    </div>
                  </div>
                  {rev.comment && <p className="text-xs text-muted-foreground">{rev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProviderProfile;
