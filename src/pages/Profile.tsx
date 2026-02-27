import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Settings, ChevronLeft, Star, Briefcase, MapPin, LogOut, Edit, Bell, Shield, BarChart3, Crown, AlertTriangle, Image, Map, Download, Ban, UserCheck, BadgeCheck, Users } from "lucide-react";
import GamificationBadge from "@/components/GamificationBadge";
import ReputationScore from "@/components/ReputationScore";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";

const Profile = () => {
  const { user, profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [blockedUsers, setBlockedUsers] = useState<{ blocked_id: string; full_name: string }[]>([]);
  const [showBlocked, setShowBlocked] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchBlocked = async () => {
      const { data } = await supabase.from("blocked_users").select("blocked_id").eq("blocker_id", user.id);
      if (!data || data.length === 0) { setBlockedUsers([]); return; }
      const ids = data.map((b: any) => b.blocked_id);
      const { data: profiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", ids);
      setBlockedUsers(ids.map(id => ({
        blocked_id: id,
        full_name: profiles?.find((p: any) => p.user_id === id)?.full_name || "مستخدم",
      })));
    };
    fetchBlocked();
  }, [user]);

  const handleUnblock = async (userId: string) => {
    await supabase.from("blocked_users").delete().eq("blocker_id", user!.id).eq("blocked_id", userId);
    setBlockedUsers(prev => prev.filter(b => b.blocked_id !== userId));
    toast.success("تم إلغاء الحظر");
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success("تم تسجيل الخروج");
    navigate("/");
  };

  if (!user) {
    return (
      <div className="min-h-screen">
        <div className="gradient-primary px-4 pt-12 pb-8 rounded-b-[2rem]">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-lg font-bold text-primary-foreground">حسابي</h1>
          </div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-primary-foreground/20 flex items-center justify-center text-3xl">👷</div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-primary-foreground">زائر</h2>
              <p className="text-sm text-primary-foreground/80">سجل دخول لعرض ملفك</p>
            </div>
          </motion.div>
        </div>
        <div className="px-4 mt-6">
          <Link to="/auth"><Button variant="hero" size="lg" className="w-full">تسجيل الدخول</Button></Link>
        </div>
      </div>
    );
  }

  const menuItems = [
    { label: "مشاريعي", icon: Briefcase, path: "/my-projects" },
    { label: "عروضي", icon: Star, path: "/my-bids" },
    { label: "الإشعارات", icon: Bell, path: "/notifications" },
    { label: "تعديل الملف", icon: Edit, path: "/edit-profile" },
    { label: "معرض الأعمال", icon: Image, path: `/portfolio/${user.id}` },
    { label: "استكشاف المقاولين", icon: Users, path: "/discover" },
    { label: "التقارير والإحصائيات", icon: BarChart3, path: "/dashboard" },
    { label: "خريطة المشاريع", icon: Map, path: "/map" },
    { label: "الشكاوى والنزاعات", icon: AlertTriangle, path: "/disputes" },
    { label: "الاشتراكات", icon: Crown, path: "/subscriptions" },
    { label: "تثبيت التطبيق", icon: Download, path: "/install" },
    ...(role === "admin" ? [{ label: "لوحة الإدارة", icon: Shield, path: "/admin" }] : []),
  ];

  return (
    <div className="min-h-screen">
      <div className="gradient-primary px-4 pt-12 pb-8 rounded-b-[2rem]">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-bold text-primary-foreground">حسابي</h1>
          <Link to="/edit-profile" className="text-primary-foreground/80"><Settings className="h-5 w-5" /></Link>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-primary-foreground/20 flex items-center justify-center text-3xl">
            {role === "provider" ? "👷" : "🏢"}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-primary-foreground">{profile?.full_name || "مستخدم"}</h2>
              {role === "admin" && <BadgeCheck className="h-5 w-5 text-blue-400 fill-blue-400/20" />}
            </div>
            <div className="flex items-center gap-2">
              <p className="text-sm text-primary-foreground/80">{role === "admin" ? "مدير النظام" : role === "provider" ? "مقاول / عامل" : "صاحب مشروع"}</p>
              {user && <GamificationBadge userId={user.id} compact />}
              {user && <ReputationScore userId={user.id} compact />}
            </div>
            {profile?.location && (
              <p className="text-xs text-primary-foreground/70 flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3" /> {profile.location}
              </p>
            )}
          </div>
        </motion.div>
      </div>

      <div className="px-4 -mt-4 space-y-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl border border-border p-4 shadow-card grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xl font-extrabold text-foreground">{profile?.projects_count || 0}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">مشروع</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-foreground">{profile?.bids_count || 0}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">عرض</p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-0.5">
              <Star className="h-4 w-4 text-primary fill-primary" />
              <p className="text-xl font-extrabold text-foreground">{profile?.avg_rating ? Number(profile.avg_rating).toFixed(1) : "0"}</p>
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">{profile?.reviews_count || 0} تقييم</p>
          </div>
        </motion.div>

        {user && <GamificationBadge userId={user.id} />}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
          {menuItems.map((item) => (
            <Link key={item.label} to={item.path}
              className="w-full flex items-center justify-between p-4 hover:bg-accent transition-colors border-b border-border last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                  <item.icon className="h-5 w-5 text-accent-foreground" />
                </div>
                <span className="font-semibold text-sm text-foreground">{item.label}</span>
              </div>
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </motion.div>

        {/* Blocked Users Section */}
        {blockedUsers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <button onClick={() => setShowBlocked(!showBlocked)}
              className="w-full flex items-center justify-between p-4 bg-card rounded-2xl border border-border shadow-card">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                  <Ban className="h-5 w-5 text-destructive" />
                </div>
                <span className="font-semibold text-sm text-foreground">المحظورين ({blockedUsers.length})</span>
              </div>
              <ChevronLeft className={`h-4 w-4 text-muted-foreground transition-transform ${showBlocked ? "rotate-90" : ""}`} />
            </button>
            {showBlocked && (
              <div className="mt-2 bg-card rounded-2xl border border-border shadow-card overflow-hidden">
                {blockedUsers.map(b => (
                  <div key={b.blocked_id} className="flex items-center justify-between p-4 border-b border-border last:border-0">
                    <span className="text-sm font-semibold text-foreground">{b.full_name}</span>
                    <button onClick={() => handleUnblock(b.blocked_id)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-semibold">
                      <UserCheck className="h-3 w-3" /> إلغاء الحظر
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        <Button variant="outline" size="lg" className="w-full text-destructive border-destructive/30" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" /> تسجيل الخروج
        </Button>
      </div>
    </div>
  );
};

export default Profile;
