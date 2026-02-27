import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ImagePlus, X, Loader2, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";

const Portfolio = () => {
  const { userId } = useParams();
  const { user } = useAuth();
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const isOwner = user?.id === userId;

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("portfolio_images").select("*")
        .eq("user_id", userId).order("created_at", { ascending: false });
      setImages(data || []);
      setLoading(false);
    };
    if (userId) fetch();
  }, [userId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!user || files.length === 0) return;
    setUploading(true);

    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `portfolio/${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("project-media").upload(path, file);
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from("project-media").getPublicUrl(path);
        const { data, error } = await supabase.from("portfolio_images").insert({
          user_id: user.id,
          image_url: urlData.publicUrl,
          caption: null,
        } as any).select().single();
        if (!error && data) setImages(prev => [data, ...prev]);
      }
    }
    toast.success("تم رفع الصور بنجاح");
    setUploading(false);
    e.target.value = "";
  };

  const handleDelete = async (id: string) => {
    await supabase.from("portfolio_images").delete().eq("id", id);
    setImages(prev => prev.filter(i => i.id !== id));
    toast.success("تم الحذف");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to={isOwner ? "/profile" : `/user/${userId}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" /> رجوع
        </Link>
        <h1 className="text-xl font-extrabold text-foreground">معرض الأعمال</h1>
        <p className="text-sm text-muted-foreground mt-1">{images.length} صورة</p>
      </div>

      <div className="px-4 pb-8">
        {isOwner && (
          <div className="mb-4">
            <label className="w-full">
              <Button variant="outline" className="w-full rounded-xl" disabled={uploading} asChild>
                <span>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  إضافة صور جديدة
                </span>
              </Button>
              <input type="file" accept="image/*,video/*" multiple onChange={handleUpload} className="hidden" />
            </label>
          </div>
        )}

        {loading ? (
          <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
        ) : images.length === 0 ? (
          <div className="text-center py-20">
            <ImagePlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-bold text-foreground">لا توجد أعمال بعد</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {images.map((img: any, i: number) => (
              <motion.div key={img.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                className="relative aspect-square rounded-2xl overflow-hidden border border-border group">
                <img src={img.image_url} alt={img.caption || ""} className="w-full h-full object-cover" />
                {isOwner && (
                  <button onClick={() => handleDelete(img.id)}
                    className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="h-4 w-4" />
                  </button>
                )}
                {img.caption && (
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                    <p className="text-[10px] text-white">{img.caption}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Portfolio;
