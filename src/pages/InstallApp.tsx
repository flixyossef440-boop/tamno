import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Download, Smartphone, Check, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const InstallApp = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="max-w-sm space-y-6">
        <div className="w-20 h-20 gradient-primary rounded-3xl mx-auto flex items-center justify-center shadow-lg">
          <Smartphone className="h-10 w-10 text-primary-foreground" />
        </div>

        <h1 className="text-2xl font-extrabold text-foreground">ثبّت تمنو على جهازك</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          احصل على تجربة أسرع مع إشعارات فورية وتصفح بدون إنترنت
        </p>

        {isInstalled ? (
          <div className="flex items-center justify-center gap-2 text-green-600">
            <Check className="h-5 w-5" />
            <span className="font-bold text-sm">التطبيق مثبت بالفعل!</span>
          </div>
        ) : isIOS ? (
          <div className="bg-card rounded-2xl border border-border p-5 space-y-3 text-right">
            <p className="text-sm font-bold text-foreground">خطوات التثبيت على iPhone:</p>
            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="flex items-center gap-2"><span className="gradient-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold">1</span> اضغط على زر المشاركة <Share className="h-4 w-4 inline" /></p>
              <p className="flex items-center gap-2"><span className="gradient-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold">2</span> اختر "إضافة إلى الشاشة الرئيسية"</p>
              <p className="flex items-center gap-2"><span className="gradient-primary text-primary-foreground w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold">3</span> اضغط "إضافة"</p>
            </div>
          </div>
        ) : deferredPrompt ? (
          <Button variant="hero" size="lg" className="w-full" onClick={handleInstall}>
            <Download className="h-5 w-5" />
            تثبيت التطبيق
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">افتح هذا الرابط من متصفح Chrome لتثبيت التطبيق</p>
        )}

        <Link to="/" className="block text-sm text-primary font-semibold">تصفح بدون تثبيت</Link>
      </motion.div>
    </div>
  );
};

export default InstallApp;
