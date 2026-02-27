import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Loader2, ImagePlus, X, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const categories = ["مقاولات", "تشطيبات", "صيانة", "نقل", "معدات", "ديكور", "معدات ثقيلة", "دهان السيارات"];

const CreateProject = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [duration, setDuration] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<{ file: File; preview: string; type: "image" | "video" }[]>([]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newMedia = files.map((file) => {
      const type = file.type.startsWith("video/") ? "video" as const : "image" as const;
      return { file, preview: URL.createObjectURL(file), type };
    });

    setMediaFiles((prev) => {
      const combined = [...prev, ...newMedia];
      // Check limits: max 10 images, max 1 video
      const existingVideos = combined.filter((m) => m.type === "video");
      const existingImages = combined.filter((m) => m.type === "image");

      if (existingVideos.length > 1) {
        toast.error("يمكنك إضافة فيديو واحد فقط");
        return prev;
      }
      if (existingImages.length > 10) {
        toast.error("يمكنك إضافة 10 صور كحد أقصى");
        return prev;
      }
      return combined;
    });
    e.target.value = "";
  };

  const removeMedia = (index: number) => {
    setMediaFiles((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("يجب تسجيل الدخول أولاً");
      navigate("/auth");
      return;
    }
    if (!category) {
      toast.error("اختر تصنيف المشروع");
      return;
    }
    setLoading(true);

    // Create project
    const { data: projectData, error } = await supabase.from("projects").insert({
      owner_id: user.id,
      title,
      description,
      category,
      budget: budget ? parseFloat(budget) : null,
      duration_days: duration ? parseInt(duration) : null,
      location: location || null,
    } as any).select("id").single();

    if (error || !projectData) {
      toast.error("حدث خطأ أثناء نشر المشروع");
      console.error(error);
      setLoading(false);
      return;
    }

    // Upload media files
    if (mediaFiles.length > 0) {
      for (const media of mediaFiles) {
        const ext = media.file.name.split(".").pop();
        const path = `${user.id}/${projectData.id}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("project-media")
          .upload(path, media.file);

        if (!uploadError) {
          const { data: urlData } = supabase.storage.from("project-media").getPublicUrl(path);
          await supabase.from("project_media").insert({
            project_id: projectData.id,
            url: urlData.publicUrl,
            media_type: media.type,
          } as any);
        }
      }
    }

    toast.success("تم نشر المشروع بنجاح!");
    
    // Trigger AI review
    try {
      await supabase.functions.invoke("ai-review-project", {
        body: { projectId: projectData.id },
      });
    } catch (e) {
      console.log("AI review skipped:", e);
    }

    navigate("/my-projects");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowRight className="h-4 w-4" />
          الرئيسية
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-extrabold text-foreground">أنشئ مشروع جديد</h1>
          <p className="text-sm text-muted-foreground mt-1">حدد تفاصيل مشروعك واستقبل عروض من المقاولين</p>
        </motion.div>
      </div>

      <motion.form onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="px-4 space-y-5 pb-8">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">عنوان المشروع</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
            placeholder="مثال: تشطيب شقة 120 متر"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm" />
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
          <label className="text-sm font-semibold text-foreground">وصف المشروع</label>
          <textarea rows={4} value={description} onChange={e => setDescription(e.target.value)}
            placeholder="اشرح تفاصيل المشروع بالتفصيل..."
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm resize-none" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">الميزانية (ج.م)</label>
            <input type="number" value={budget} onChange={e => setBudget(e.target.value)}
              placeholder="50,000" dir="ltr"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">المدة (يوم)</label>
            <input type="number" value={duration} onChange={e => setDuration(e.target.value)}
              placeholder="30" dir="ltr"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">الموقع</label>
          <div className="relative">
            <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input type="text" value={location} onChange={e => setLocation(e.target.value)}
              placeholder="القاهرة - التجمع الخامس"
              className="w-full h-12 pr-11 pl-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm" />
          </div>
        </div>

        {/* Media Upload */}
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">صور أو فيديو (اختياري)</label>
          <p className="text-xs text-muted-foreground">أضف حتى 10 صور أو فيديو واحد فقط لتوضيح المشروع</p>


          <div className="flex flex-wrap gap-3 mt-2">
            {mediaFiles.map((media, index) => (
              <div key={index} className="relative w-20 h-20 rounded-xl overflow-hidden border border-border group">
                {media.type === "image" ? (
                  <img src={media.preview} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-secondary flex items-center justify-center">
                    <Film className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <button type="button" onClick={() => removeMedia(index)}
                  className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}

            {(mediaFiles.filter(m => m.type === "image").length < 10 || mediaFiles.filter(m => m.type === "video").length < 1) && (
              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors">
                <ImagePlus className="h-5 w-5 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground mt-1">إضافة</span>
                <input type="file" accept="image/*,video/*" multiple onChange={handleFileSelect} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          نشر المشروع
        </Button>
      </motion.form>
    </div>
  );
};

export default CreateProject;
