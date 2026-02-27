import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const EditProfile = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setPhone(profile.phone || "");
      setBio(profile.bio || "");
      setLocation(profile.location || "");
      setSkills(profile.skills?.join("، ") || "");
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const { error } = await supabase.from("profiles").update({
      full_name: fullName,
      phone: phone || null,
      bio: bio || null,
      location: location || null,
      skills: skills ? skills.split("،").map(s => s.trim()).filter(Boolean) : null,
    } as any).eq("user_id", user.id);

    if (error) {
      toast.error("حدث خطأ أثناء الحفظ");
    } else {
      toast.success("تم تحديث الملف الشخصي");
      navigate("/profile");
    }
    setLoading(false);
  };

  if (!user) { navigate("/auth"); return null; }

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-6">
        <Link to="/profile" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowRight className="h-4 w-4" /> حسابي
        </Link>
        <h1 className="text-2xl font-extrabold text-foreground">تعديل الملف الشخصي</h1>
      </div>

      <motion.form onSubmit={handleSave} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="px-4 space-y-5 pb-8">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">الاسم الكامل</label>
          <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">رقم الهاتف</label>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} dir="ltr"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm text-left" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">الموقع</label>
          <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="القاهرة"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">نبذة عنك</label>
          <textarea rows={4} value={bio} onChange={e => setBio(e.target.value)} placeholder="اكتب نبذة مختصرة..."
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm resize-none" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">المهارات (مفصولة بفاصلة ،)</label>
          <input type="text" value={skills} onChange={e => setSkills(e.target.value)} placeholder="سباكة، كهرباء، محارة"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm" />
        </div>

        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          حفظ التغييرات
        </Button>
      </motion.form>
    </div>
  );
};

export default EditProfile;
