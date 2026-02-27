import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const CompleteProfile = () => {
  const { user, profile, role } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<"employer" | "provider">("employer");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!phone.trim()) {
      toast.error("يرجى إدخال رقم الهاتف");
      return;
    }
    setLoading(true);

    // Update phone in profile
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ phone: phone.trim() } as any)
      .eq("user_id", user.id);

    if (profileError) {
      toast.error("حدث خطأ أثناء حفظ البيانات");
      setLoading(false);
      return;
    }

    // Update role if current role is different
    if (role !== selectedRole) {
      const { error: roleError } = await supabase
        .from("user_roles")
        .update({ role: selectedRole })
        .eq("user_id", user.id);

      if (roleError) {
        toast.error("حدث خطأ أثناء تحديث الدور");
        setLoading(false);
        return;
      }
    }

    toast.success("تم إكمال ملفك الشخصي بنجاح!");
    // Force a page reload to refresh auth context
    window.location.href = "/";
  };

  if (!user) {
    navigate("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="px-4 pt-12 pb-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-extrabold text-foreground">أكمل ملفك الشخصي</h1>
          <p className="text-sm text-muted-foreground mt-1">
            أكمل بياناتك للبدء في استخدام المنصة
          </p>
        </motion.div>
      </div>

      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex-1 px-4 space-y-5"
      >
        <div className="space-y-2">
          <label className="text-sm font-semibold text-foreground">أنا:</label>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setSelectedRole("employer")}
              className={`p-4 rounded-2xl border-2 text-center transition-all ${selectedRole === "employer" ? "border-primary bg-primary/5" : "border-border"}`}>
              <span className="text-2xl block mb-1">🏢</span>
              <span className="text-sm font-bold text-foreground">صاحب مشروع</span>
              <span className="text-[10px] text-muted-foreground block mt-0.5">أبحث عن مقاولين</span>
            </button>
            <button type="button" onClick={() => setSelectedRole("provider")}
              className={`p-4 rounded-2xl border-2 text-center transition-all ${selectedRole === "provider" ? "border-primary bg-primary/5" : "border-border"}`}>
              <span className="text-2xl block mb-1">👷</span>
              <span className="text-sm font-bold text-foreground">مقاول / عامل</span>
              <span className="text-[10px] text-muted-foreground block mt-0.5">أبحث عن مشاريع</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">رقم الهاتف <span className="text-destructive">*</span></label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            required
            placeholder="+20 1XX XXX XXXX"
            dir="ltr"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left"
          />
        </div>

        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          إكمال التسجيل
        </Button>
      </motion.form>
    </div>
  );
};

export default CompleteProfile;
