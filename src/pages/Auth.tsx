import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";
import { lovable } from "@/integrations/lovable/index";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"employer" | "provider">("employer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (error) {
      toast.error("فشل تسجيل الدخول بجوجل");
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("تم تسجيل الدخول بنجاح");
        navigate("/");
      }
    } else {
      const { error } = await signUp(email, password, fullName, role, phone);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("تم إنشاء الحساب بنجاح! تحقق من بريدك الإلكتروني لتأكيد الحساب.");
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="px-4 pt-12 pb-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <ArrowRight className="h-4 w-4" />
          الرئيسية
        </Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-extrabold text-foreground">
            {isLogin ? "تسجيل الدخول" : "إنشاء حساب جديد"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLogin ? "أدخل بياناتك للوصول لحسابك" : "انضم لأكبر منصة مقاولات في المنطقة"}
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
        {!isLogin && (
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">أنا:</label>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setRole("employer")}
                className={`p-4 rounded-2xl border-2 text-center transition-all ${role === "employer" ? "border-primary bg-primary/5" : "border-border"}`}>
                <span className="text-2xl block mb-1">🏢</span>
                <span className="text-sm font-bold text-foreground">صاحب مشروع</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">أبحث عن مقاولين</span>
              </button>
              <button type="button" onClick={() => setRole("provider")}
                className={`p-4 rounded-2xl border-2 text-center transition-all ${role === "provider" ? "border-primary bg-primary/5" : "border-border"}`}>
                <span className="text-2xl block mb-1">👷</span>
                <span className="text-sm font-bold text-foreground">مقاول / عامل</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">أبحث عن مشاريع</span>
              </button>
            </div>
          </div>
        )}

        {!isLogin && (
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">الاسم الكامل</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required
              placeholder="محمد أحمد"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm" />
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">البريد الإلكتروني</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
            placeholder="example@email.com" dir="ltr"
            className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left" />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-foreground">كلمة المرور</label>
          <div className="relative">
            <input type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
              placeholder="••••••••" dir="ltr"
              className="w-full h-12 px-4 pl-12 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {!isLogin && (
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-foreground">رقم الهاتف <span className="text-destructive">*</span></label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required
              placeholder="+20 1XX XXX XXXX" dir="ltr"
              className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm text-left" />
          </div>
        )}

        <Button variant="hero" size="lg" className="w-full" type="submit" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {isLogin ? "تسجيل الدخول" : "إنشاء حساب"}
        </Button>

        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">أو</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full gap-3"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
          )}
          تسجيل الدخول بجوجل
        </Button>

        <div className="text-center">
          <button type="button" onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-primary font-semibold">
            {isLogin ? "ليس لديك حساب؟ أنشئ واحد الآن" : "لديك حساب بالفعل؟ سجل دخول"}
          </button>
        </div>
      </motion.form>
    </div>
  );
};

export default Auth;
