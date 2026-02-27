import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Crown, Check, Sparkles, Shield, TrendingUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const plans = [
  {
    id: "free",
    name: "مجاني",
    price: "0",
    features: ["نشر 3 مشاريع شهرياً", "تقديم 10 عروض شهرياً", "الدعم العام"],
    icon: Shield,
    color: "border-border",
  },
  {
    id: "pro",
    name: "PRO",
    price: "99",
    features: ["مشاريع غير محدودة", "عروض غير محدودة", "ظهور مميز في البحث", "شارة PRO على الملف", "دعم أولوي", "تقارير متقدمة"],
    icon: Crown,
    color: "border-primary",
    popular: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: "199",
    features: ["كل مميزات PRO", "ظهور أول في نتائج البحث", "إعلانات مجانية", "مدير حساب خاص", "تحليلات متقدمة بالذكاء الاصطناعي"],
    icon: Sparkles,
    color: "border-primary",
  },
];

const Subscriptions = () => {
  const { user } = useAuth();
  const [currentPlan, setCurrentPlan] = useState<string>("free");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase.from("subscriptions").select("plan").eq("user_id", user.id).eq("is_active", true).maybeSingle();
      if (data) setCurrentPlan(data.plan);
    };
    fetch();
  }, [user]);

  const handleSubscribe = async (planId: string) => {
    if (!user) { toast.error("يجب تسجيل الدخول أولاً"); return; }
    if (planId === currentPlan) return;
    setLoading(true);

    // Upsert subscription
    const { error } = await supabase.from("subscriptions").upsert({
      user_id: user.id,
      plan: planId,
      is_active: true,
      started_at: new Date().toISOString(),
    } as any, { onConflict: "user_id" });

    if (error) toast.error(error.message);
    else {
      toast.success(planId === "free" ? "تم إلغاء الاشتراك" : `تم الاشتراك في باقة ${plans.find(p => p.id === planId)?.name}`);
      setCurrentPlan(planId);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/profile" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> حسابي
        </Link>
        <h1 className="text-xl font-extrabold text-foreground">الاشتراكات</h1>
        <p className="text-sm text-muted-foreground mt-1">اختر الباقة المناسبة لك</p>
      </div>

      <div className="px-4 space-y-4 pb-8">
        {plans.map((plan, i) => (
          <motion.div key={plan.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className={`bg-card rounded-2xl border-2 ${currentPlan === plan.id ? "border-primary" : plan.color} p-5 shadow-card relative`}>
            {plan.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 gradient-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full">الأكثر شعبية</span>
            )}
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${plan.id === "free" ? "bg-secondary" : "gradient-primary"}`}>
                <plan.icon className={`h-6 w-6 ${plan.id === "free" ? "text-secondary-foreground" : "text-primary-foreground"}`} />
              </div>
              <div>
                <h3 className="font-extrabold text-foreground">{plan.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-primary">{plan.price}</span>
                  <span className="text-xs text-muted-foreground">ج.م / شهرياً</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {plan.features.map(f => (
                <div key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs text-foreground">{f}</span>
                </div>
              ))}
            </div>

            {currentPlan === plan.id ? (
              <Button variant="outline" className="w-full rounded-xl" disabled>
                <Check className="h-4 w-4" /> باقتك الحالية
              </Button>
            ) : (
              <Button variant={plan.id === "free" ? "outline" : "hero"} className="w-full rounded-xl"
                onClick={() => handleSubscribe(plan.id)} disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {plan.id === "free" ? "تخفيض الباقة" : "اشترك الآن"}
              </Button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Subscriptions;
