import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const categories = ["مقاولات", "تشطيبات", "صيانة", "نقل", "معدات", "ديكور", "معدات ثقيلة", "دهان السيارات", "عام"];

const jobTypes = [
  { value: "full_time", label: "دوام كامل" },
  { value: "part_time", label: "دوام جزئي" },
  { value: "contract", label: "عقد مؤقت" },
  { value: "freelance", label: "عمل حر" },
];

const CreateJob = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [category, setCategory] = useState("");
  const [jobType, setJobType] = useState("full_time");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error("يجب تسجيل الدخول أولاً"); navigate("/auth"); return; }
    if (!category) { toast.error("اختر تصنيف الوظيفة"); return; }
    setLoading(true);

    const { error } = await supabase.from("jobs").insert({
      employer_id: user.id,
      title,
      description: description || null,
      requirements: requirements || null,
      category,
      job_type: jobType,
      salary_min: salaryMin ? parseFloat(salaryMin) : null,
      salary_max: salaryMax ? parseFloat(salaryMax) : null,
      location: location || null,
    });

    if (error) {
      toast.error("حدث خطأ: " + error.message);
    } else {
      toast.success("تم نشر الوظيفة بنجاح!");
      navigate("/jobs");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-6">
        <Link to="/jobs" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowRight className="h-4 w-4" /> الوظائف
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-extrabold text-foreground">نشر وظيفة جديدة</h1>
          <p className="text-sm text-muted-foreground mt-1">أضف تفاصيل الوظيفة لاستقبال طلبات المتقدمين</p>
        </motion.div>
      </div>

      <motion.form onSubmit={handleSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="px-4 space-y-5 pb-24">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">عنوان الوظيفة</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required
            placeholder="مثال: مهندس تشطيبات"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">نوع العمل</label>
          <div className="flex flex-wrap gap-2">
            {jobTypes.map((t) => (
              <button key={t.value} type="button" onClick={() => setJobType(t.value)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${jobType === t.value ? "gradient-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">التصنيف</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button key={cat} type="button" onClick={() => setCategory(cat)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-all ${category === cat ? "gradient-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">وصف الوظيفة</label>
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)}
            placeholder="اشرح تفاصيل الوظيفة والمهام..."
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm resize-none" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">المتطلبات</label>
          <textarea rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)}
            placeholder="خبرة 3 سنوات في التشطيبات..."
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm resize-none" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">الحد الأدنى (ج.م)</label>
            <input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)}
              placeholder="3,000" dir="ltr"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">الحد الأقصى (ج.م)</label>
            <input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)}
              placeholder="10,000" dir="ltr"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">الموقع</label>
          <div className="relative">
            <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
              placeholder="القاهرة - المعادي"
              className="w-full h-12 pr-11 pl-4 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
          </div>
        </div>

        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          نشر الوظيفة
        </Button>
      </motion.form>
    </div>
  );
};

export default CreateJob;
