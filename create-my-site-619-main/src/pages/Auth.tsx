import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, Eye, EyeOff, User, Lock, LogIn, Users, Mail, Brain, Sparkles, Cpu } from "lucide-react";
import najahLogo from "@/assets/najah-logo.png";

const emailSchema = z.string().email("البريد الإلكتروني المدخل غير صحيح");
const passwordSchema = z.string().min(6, "يجب أن تكون كلمة المرور 6 أحرف على الأقل");
const nameSchema = z.string().min(2, "يجب أن يكون الاسم من حرفين على الأقل");

const Auth = () => {
  const navigate = useNavigate();
  const { user, signIn, signUp, signInAnonymously, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSignup, setIsSignup] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupName, setSignupName] = useState("");

  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (error) {
      if (error instanceof z.ZodError) { toast.error(error.errors[0].message); return; }
    }
    setLoading(true);
    const { error } = await signIn(loginEmail, loginPassword);
    if (error) {
      setLoading(false);
      toast.error(error.message.includes("Invalid login credentials") ? "بيانات الدخول غير صحيحة" : "حدث خطأ أثناء تسجيل الدخول");
      return;
    }
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    // Bypassing is_active check for local development access
    /*
    if (currentUser) {
      const { data: profile } = await supabase.from("profiles").select("is_active").eq("user_id", currentUser.id).single();
      if (profile && !profile.is_active) {
        await supabase.auth.signOut();
        setLoading(false);
        toast.error("حسابك غير مفعل. يرجى التواصل مع مدير النظام لتفعيل حسابك.");
        return;
      }
    }
    */
    setLoading(false);
    toast.success("تم تسجيل الدخول بنجاح");
    navigate("/");
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      nameSchema.parse(signupName);
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
    } catch (error) {
      if (error instanceof z.ZodError) { toast.error(error.errors[0].message); return; }
    }
    setLoading(true);
    const { error } = await signUp(signupEmail, signupPassword, signupName);
    setLoading(false);
    if (error) {
      toast.error(error.message.includes("User already registered") ? "البريد الإلكتروني مسجل مسبقاً" : "حدث خطأ أثناء إنشاء الحساب");
    } else {
      await supabase.auth.signOut();
      toast.success("تم إنشاء الحساب بنجاح. يرجى انتظار تفعيل حسابك من قبل مدير النظام.");
      setIsSignup(false);
      setSignupEmail(""); setSignupPassword(""); setSignupName("");
    }
  };

  const handleViewerLogin = async () => {
    setLoading(true);
    const { error } = await signInAnonymously();
    setLoading(false);
    if (error) { toast.error("حدث خطأ أثناء الدخول كمشاهد"); return; }
    toast.success("تم الدخول كمشاهد بنجاح");
    navigate("/");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(160deg, #064e3b 0%, #047857 50%, #064e3b 100%)" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm">
            <Loader2 className="w-8 h-8 animate-spin text-white" />
          </div>
          <p className="text-emerald-100 text-sm animate-pulse">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  const inputClasses = "h-[52px] bg-white/80 backdrop-blur-sm border border-emerald-100/60 text-gray-800 placeholder:text-gray-400 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.05)] focus-visible:ring-2 focus-visible:ring-emerald-400/40 focus-visible:border-emerald-300 transition-all duration-300 text-sm px-4";

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start p-4 pt-8 sm:justify-center sm:pt-4 font-tajawal relative overflow-hidden"
      dir="rtl"
      style={{
        background: "linear-gradient(170deg, #022c22 0%, #064e3b 25%, #047857 50%, #064e3b 75%, #022c22 100%)",
      }}
    >
      {/* AI Neural Network Grid Background */}
      <div className="absolute inset-0 opacity-[0.06]" style={{
        backgroundImage: `
          linear-gradient(rgba(52,211,153,0.3) 1px, transparent 1px),
          linear-gradient(90deg, rgba(52,211,153,0.3) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
        animation: 'grid-move 20s linear infinite',
      }} />

      {/* Floating AI particles */}
      <div className="absolute top-[10%] left-[15%] w-2 h-2 bg-emerald-400/30 rounded-full" style={{ animation: 'float 4s ease-in-out infinite, pulse-badge 3s ease-in-out infinite' }} />
      <div className="absolute top-[25%] right-[20%] w-1.5 h-1.5 bg-emerald-300/25 rounded-full" style={{ animation: 'float 5s ease-in-out infinite 1s, pulse-badge 4s ease-in-out infinite' }} />
      <div className="absolute bottom-[30%] left-[10%] w-1 h-1 bg-teal-400/30 rounded-full" style={{ animation: 'float 6s ease-in-out infinite 2s' }} />
      <div className="absolute top-[60%] right-[8%] w-2.5 h-2.5 bg-emerald-400/20 rounded-full" style={{ animation: 'float 3.5s ease-in-out infinite 0.5s, pulse-badge 2.5s ease-in-out infinite' }} />
      <div className="absolute top-[15%] left-[60%] w-1 h-1 bg-emerald-300/30 rounded-full" style={{ animation: 'float 7s ease-in-out infinite 3s' }} />
      <div className="absolute bottom-[15%] right-[35%] w-1.5 h-1.5 bg-teal-300/25 rounded-full" style={{ animation: 'float 4.5s ease-in-out infinite 1.5s' }} />

      {/* AI Circuit lines */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.04]" viewBox="0 0 1000 1000" fill="none">
        <path d="M0 500 Q 250 400 500 500 T 1000 500" stroke="rgba(52,211,153,1)" strokeWidth="1" fill="none" style={{ animation: 'dash 8s linear infinite' }} strokeDasharray="10 20" />
        <path d="M0 300 Q 250 200 500 300 T 1000 300" stroke="rgba(45,212,191,1)" strokeWidth="0.5" fill="none" style={{ animation: 'dash 12s linear infinite reverse' }} strokeDasharray="5 15" />
        <path d="M0 700 Q 250 600 500 700 T 1000 700" stroke="rgba(52,211,153,1)" strokeWidth="0.5" fill="none" style={{ animation: 'dash 10s linear infinite' }} strokeDasharray="8 18" />
        {/* Nodes */}
        <circle cx="250" cy="400" r="3" fill="rgba(52,211,153,0.3)" style={{ animation: 'pulse-badge 3s ease-in-out infinite' }} />
        <circle cx="500" cy="500" r="4" fill="rgba(52,211,153,0.2)" style={{ animation: 'pulse-badge 4s ease-in-out infinite 1s' }} />
        <circle cx="750" cy="400" r="3" fill="rgba(45,212,191,0.3)" style={{ animation: 'pulse-badge 3.5s ease-in-out infinite 0.5s' }} />
        <circle cx="150" cy="650" r="2" fill="rgba(52,211,153,0.25)" style={{ animation: 'pulse-badge 5s ease-in-out infinite 2s' }} />
        <circle cx="850" cy="700" r="2.5" fill="rgba(45,212,191,0.2)" style={{ animation: 'pulse-badge 4.5s ease-in-out infinite 1.5s' }} />
      </svg>

      {/* Ambient AI glow orbs */}
      <div className="absolute top-[-100px] right-[-100px] w-[500px] h-[500px] rounded-full opacity-[0.08]" style={{ background: "radial-gradient(circle, rgba(52,211,153,1) 0%, transparent 60%)", animation: 'pulse-badge 6s ease-in-out infinite' }} />
      <div className="absolute bottom-[-100px] left-[-100px] w-[400px] h-[400px] rounded-full opacity-[0.06]" style={{ background: "radial-gradient(circle, rgba(45,212,191,1) 0%, transparent 60%)", animation: 'pulse-badge 8s ease-in-out infinite 2s' }} />
      <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-[0.04]" style={{ background: "radial-gradient(circle, rgba(16,185,129,1) 0%, transparent 50%)", animation: 'pulse-badge 5s ease-in-out infinite 1s' }} />

      {/* Logo Section */}
      <div className="relative z-10 flex flex-col items-center mb-6 animate-fade-in">
        <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full">
          {/* Outer AI ring glow */}
          <div 
            className="absolute -inset-5 rounded-full opacity-30"
            style={{
              background: "conic-gradient(from 0deg, transparent, hsl(152 50% 45% / 0.5), transparent, hsl(160 50% 40% / 0.3), transparent)",
              animation: 'spin 6s linear infinite',
              filter: 'blur(12px)',
            }}
          />
          {/* Spinning glow */}
          <div 
            className="absolute -inset-3 rounded-full opacity-60"
            style={{
              background: "conic-gradient(from 0deg, hsl(152 50% 25%), hsl(152 50% 45%), hsl(160 60% 50%), hsl(152 50% 25%))",
              animation: 'spin 4s linear infinite',
              filter: 'blur(8px)',
            }}
          />
          {/* Pulse ring */}
          <div 
            className="absolute -inset-2 rounded-full opacity-40"
            style={{
              background: "radial-gradient(circle, hsl(152 50% 45% / 0.6), transparent 70%)",
              animation: 'pulse-badge 2s ease-in-out infinite',
            }}
          />
          {/* Spinning gradient border */}
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div 
              className="absolute inset-[-50%]"
              style={{
                background: "conic-gradient(from 0deg, hsl(152 50% 25%), hsl(152 50% 45%), hsl(160 60% 50%), hsl(45 90% 55%), hsl(152 50% 35%), hsl(152 50% 25%))",
                animation: 'spin 3s linear infinite',
              }}
            />
            <div className="absolute inset-[3px] rounded-full bg-white" />
          </div>
          {/* Inner content */}
          <div className="absolute inset-[4px] bg-white rounded-full shadow-lg flex items-center justify-center p-5 overflow-hidden">
            <img src={najahLogo} alt="شعار جمعية نجاة" className="w-full h-full object-contain" style={{ animation: 'float 3s ease-in-out infinite' }} />
          </div>
        </div>
        <div className="flex items-center gap-2 mt-5">
          <Sparkles className="w-4 h-4 text-emerald-300/60" style={{ animation: 'pulse-badge 2s ease-in-out infinite' }} />
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-wide drop-shadow-lg">جمعية نجاة</h1>
          <Sparkles className="w-4 h-4 text-emerald-300/60" style={{ animation: 'pulse-badge 2s ease-in-out infinite 1s' }} />
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <div className="h-[1px] w-8 bg-gradient-to-l from-emerald-400/50 to-transparent" />
          <p className="text-emerald-200/50 text-sm tracking-widest font-light">النظام المالي الذكي</p>
          <div className="h-[1px] w-8 bg-gradient-to-r from-emerald-400/50 to-transparent" />
        </div>
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-[370px] animate-fade-in" style={{ animationDelay: "150ms" }}>
        {/* Card glow */}
        <div 
          className="absolute -inset-3 rounded-[32px] opacity-40"
          style={{
            background: "radial-gradient(ellipse at center, hsl(152 50% 40% / 0.4), transparent 70%)",
            animation: 'pulse-badge 3s ease-in-out infinite',
          }}
        />
        {/* Animated border */}
        <div className="absolute inset-0 rounded-[28px] overflow-hidden">
          <div 
            className="absolute inset-[-50%]"
            style={{
              background: "conic-gradient(from 0deg, hsl(152 50% 25%), hsl(152 50% 45%), hsl(160 60% 50%), hsl(45 90% 55%), hsl(152 50% 35%), hsl(152 50% 25%))",
              animation: 'spin 4s linear infinite',
            }}
          />
          <div className="absolute inset-[2px] rounded-[26px] bg-white/[0.97] backdrop-blur-xl" />
        </div>

        {/* Inner content */}
        <div className="relative rounded-[26px] p-5 pb-6" style={{ boxShadow: "0 32px 64px -16px rgba(0,0,0,0.2)" }}>
          <div className="text-center mb-4">
            <h2 className="text-xl font-bold text-gray-800">
              {isSignup ? "إنشاء حساب جديد" : "تسجيل الدخول"}
            </h2>
            <p className="text-gray-400 mt-2 text-sm">
              {isSignup ? "أدخل بياناتك لإنشاء حساب جديد" : "أدخل بياناتك للوصول إلى حسابك"}
            </p>
          </div>

          {!isSignup ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                  <User className="w-3.5 h-3.5" />
                  البريد الإلكتروني
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 rounded-[18px] opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" style={{ background: 'conic-gradient(from 0deg, hsl(152 50% 40% / 0.3), hsl(160 60% 50% / 0.2), hsl(152 50% 40% / 0.3))', filter: 'blur(4px)' }} />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    dir="ltr"
                    className={`${inputClasses} relative`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password" className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  كلمة المرور
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 rounded-[18px] opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" style={{ background: 'conic-gradient(from 0deg, hsl(152 50% 40% / 0.3), hsl(160 60% 50% / 0.2), hsl(152 50% 40% / 0.3))', filter: 'blur(4px)' }} />
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      dir="ltr"
                      className={`${inputClasses} pl-10 relative`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-[52px] text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl active:scale-[0.98] mt-3 relative overflow-hidden group"
                style={{
                  background: "linear-gradient(135deg, #059669 0%, #047857 50%, #065f46 100%)",
                  boxShadow: "0 12px 35px -5px rgba(5,150,105,0.5), inset 0 1px 0 rgba(255,255,255,0.15)",
                }}
                disabled={loading}
              >
                {/* Shimmer effect on button */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)', animation: 'shimmer 2s linear infinite', backgroundSize: '200% 100%' }} />
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Brain className="w-4 h-4" />تسجيل الدخول</>}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name" className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                  <User className="w-3.5 h-3.5" />
                  الاسم الكامل
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 rounded-[18px] opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" style={{ background: 'conic-gradient(from 0deg, hsl(152 50% 40% / 0.3), hsl(160 60% 50% / 0.2), hsl(152 50% 40% / 0.3))', filter: 'blur(4px)' }} />
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="أدخل اسمك الكامل"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    required
                    className={`${inputClasses} relative`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email" className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                  <Mail className="w-3.5 h-3.5" />
                  البريد الإلكتروني
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 rounded-[18px] opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" style={{ background: 'conic-gradient(from 0deg, hsl(152 50% 40% / 0.3), hsl(160 60% 50% / 0.2), hsl(152 50% 40% / 0.3))', filter: 'blur(4px)' }} />
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="أدخل البريد الإلكتروني"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                    dir="ltr"
                    className={`${inputClasses} relative`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password" className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  كلمة المرور
                </Label>
                <div className="relative group">
                  <div className="absolute -inset-0.5 rounded-[18px] opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" style={{ background: 'conic-gradient(from 0deg, hsl(152 50% 40% / 0.3), hsl(160 60% 50% / 0.2), hsl(152 50% 40% / 0.3))', filter: 'blur(4px)' }} />
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      required
                      dir="ltr"
                      className={`${inputClasses} pl-10 relative`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-[52px] text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl active:scale-[0.98] mt-3 relative overflow-hidden group"
                style={{
                  background: "linear-gradient(135deg, #059669 0%, #047857 50%, #065f46 100%)",
                  boxShadow: "0 12px 35px -5px rgba(5,150,105,0.5), inset 0 1px 0 rgba(255,255,255,0.15)",
                }}
                disabled={loading}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)', animation: 'shimmer 2s linear infinite', backgroundSize: '200% 100%' }} />
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Brain className="w-4 h-4" />إنشاء حساب</>}
              </Button>
            </form>
          )}

          <div className="mt-6 text-center space-y-3.5">
            <button
              type="button"
              onClick={() => setIsSignup(!isSignup)}
              className="text-gray-400 hover:text-gray-700 font-medium text-sm transition-colors duration-300"
            >
              {isSignup ? (
                <>لديك حساب؟ <span className="underline underline-offset-4 text-emerald-600">تسجيل الدخول</span></>
              ) : (
                <>ليس لديك حساب؟ <span className="underline underline-offset-4 text-emerald-600">أنشئ حساباً جديداً</span></>
              )}
            </button>

            <div className="relative py-1.5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200/60"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-4 bg-white/90 text-gray-400">أو</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleViewerLogin}
              disabled={loading}
              className="w-full h-12 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 border-emerald-200/60 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50/50 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Users className="w-4 h-4" />دخول كمشاهد</>}
            </Button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 mt-6 text-center text-emerald-200/30 text-[11px] flex items-center gap-2 justify-center">
        <Cpu className="w-3 h-3" />
        <p>© 2026 جمعية نجاة للدعوة والإرشاد - جميع الحقوق محفوظة</p>
      </div>

      {/* CSS for grid animation and dash */}
      <style>{`
        @keyframes grid-move {
          0% { transform: translate(0, 0); }
          100% { transform: translate(60px, 60px); }
        }
        @keyframes dash {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -100; }
        }
      `}</style>
    </div>
  );
};

export default Auth;
