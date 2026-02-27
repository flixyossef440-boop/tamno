import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Building2, Shield, Star, ArrowLeft } from "lucide-react";

const slides = [
  {
    emoji: "🏗️",
    icon: Building2,
    title: "مرحبًا بك في تمنو",
    subtitle: "منصة المقاولات الأولى",
    description: "اعثر على أفضل المقاولين والعمال لمشروعك، أو اعرض خدماتك واحصل على فرص عمل جديدة.",
    color: "from-primary/20 to-primary/5",
  },
  {
    emoji: "⭐",
    icon: Star,
    title: "نظام تقييم ذكي",
    subtitle: "سمعة Tamno",
    description: "كل مستخدم عنده سكور سمعة يتأثر بالتقييمات، سرعة الرد، وعدد المشاريع المكتملة. السمعة أهم من السعر!",
    color: "from-amber-500/20 to-amber-500/5",
  },
  {
    emoji: "🛡️",
    icon: Shield,
    title: "ضمان وأمان",
    subtitle: "مشاريعك في أيدٍ أمينة",
    description: "نظام مزايدة شفاف، موافقة إدارية على المشاريع، ونظام تقييم متبادل يضمن جودة العمل.",
    color: "from-emerald-500/20 to-emerald-500/5",
  },
];

const Onboarding = () => {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const handleFinish = () => {
    localStorage.setItem("tamno_onboarded", "true");
    navigate("/auth", { replace: true });
  };

  const handleNext = () => {
    if (current < slides.length - 1) {
      setCurrent(current + 1);
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const slide = slides[current];

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden" dir="rtl">
      {/* Skip button */}
      <div className="flex justify-start p-4 pt-12">
        {current < slides.length - 1 && (
          <button onClick={handleSkip} className="text-sm text-muted-foreground font-semibold">
            تخطي
          </button>
        )}
      </div>

      {/* Slide content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: -60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 60 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="flex flex-col items-center text-center"
          >
            {/* Icon area */}
            <div className={`w-36 h-36 rounded-[2.5rem] bg-gradient-to-br ${slide.color} flex items-center justify-center mb-8`}>
              <span className="text-7xl">{slide.emoji}</span>
            </div>

            <h1 className="text-2xl font-extrabold text-foreground mb-2">{slide.title}</h1>
            <p className="text-sm font-bold text-primary mb-3">{slide.subtitle}</p>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-[280px]">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom controls */}
      <div className="px-8 pb-12 space-y-6">
        {/* Dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, i) => (
            <motion.div
              key={i}
              animate={{
                width: i === current ? 24 : 8,
                backgroundColor: i === current ? "hsl(var(--primary))" : "hsl(var(--border))",
              }}
              transition={{ duration: 0.3 }}
              className="h-2 rounded-full"
            />
          ))}
        </div>

        {/* Button */}
        <Button variant="hero" size="lg" className="w-full text-base" onClick={handleNext}>
          {current < slides.length - 1 ? (
            <>
              التالي
              <ArrowLeft className="h-4 w-4 mr-2" />
            </>
          ) : (
            "ابدأ الآن 🚀"
          )}
        </Button>
      </div>
    </div>
  );
};

export default Onboarding;
