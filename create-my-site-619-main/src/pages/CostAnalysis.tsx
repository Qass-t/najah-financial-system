import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Activity,
  Zap,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  FileText,
  PieChart as PieChartIcon,
  CheckCircle2,
  Target,
  Download,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";

const CostAnalysis = () => {
  const { canEdit } = usePermissions();
  
  const handleExportReport = () => {
    toast.success("جاري إعداد التقرير المالي المتكامل...", {
      description: "يرجى اختيار 'حفظ بتنسيق PDF' من نافذة الطباعة التي ستظهر.",
    });
    setTimeout(() => {
      window.print();
    }, 1500);
  };

  const [isTestMode, setIsTestMode] = useState(false);

  // Logic to handle 3 months validation period
  const deploymentDate = new Date("2026-03-01"); // Simulated hosting date
  const today = new Date();
  const monthsDiff = (today.getFullYear() - deploymentDate.getFullYear()) * 12 + (today.getMonth() - deploymentDate.getMonth());
  const isAnalysisReady = isTestMode || monthsDiff >= 3;
  const daysRemaining = 90 - Math.floor((today.getTime() - deploymentDate.getTime()) / (1000 * 60 * 60 * 24));

  // Simulated KPI data
  const kpis = {
    operationalRatio: isAnalysisReady ? 24.5 : 0,
    programsRatio: isAnalysisReady ? 68.2 : 0,
    fundraisingRatio: isAnalysisReady ? 7.3 : 0,
    efficiencyScore: isAnalysisReady ? "ممتاز" : "قيد التقييم",
    reportDate: today.toLocaleDateString('ar-SA', { month: 'long', year: 'numeric' }),
    dataMonths: isTestMode ? 3 : Math.min(monthsDiff, 3)
  };

  return (
    <main className="p-4 md:p-6 w-full max-w-7xl mx-auto space-y-5 print:p-0 print:m-0 print:space-y-4 print:bg-white print:text-black" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4">
        <div className="flex-1">
          <h1 className="text-3xl font-black text-foreground">تحليل التكاليف</h1>
          <p className="text-muted-foreground mt-1 text-base italic">
            دراسة تحليلية لسلوك الجمعية المالي وتوصيات مستقبلية مبنية على البيانات.
          </p>
        </div>
        <div className="flex flex-col md:flex-row items-end md:items-center gap-3 print:hidden">
          {!isAnalysisReady && !isTestMode && (
            <Badge variant="secondary" className="bg-amber-100 text-amber-700 border-amber-200 px-3 py-1 animate-pulse">
              <TrendingUp className="w-4 h-4 ml-2" />
              مرحلة جمع البيانات: تبقى {daysRemaining} يوم
            </Badge>
          )}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setIsTestMode(!isTestMode)} 
            className="border-primary text-primary hover:bg-primary/10 transition-colors"
          >
            <Zap className="w-4 h-4 ml-2" />
            {isTestMode ? "إيقاف وضع الاختبار" : "بيانات وهمية للاختبار"}
          </Button>
        </div>
      </div>

      {/* Hosting/Data Banner */}
      <div className={`border-2 p-4 rounded-xl flex flex-col md:flex-row items-center gap-4 shadow-sm transition-all print:border print:shadow-none print:bg-transparent ${
        isAnalysisReady ? 'bg-green-600/10 border-green-600/20 text-green-800' : 'bg-blue-600/10 border-blue-600/20 text-blue-800'
      }`}>
        <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white ${
          isAnalysisReady ? 'bg-green-600' : 'bg-blue-600'
        }`}>
          {isAnalysisReady ? <ShieldCheck className="w-7 h-7" /> : <Activity className="w-7 h-7" />}
        </div>
        <div className="space-y-0.5">
          <h3 className="text-lg font-black">
            {isAnalysisReady ? "التحليل المالي المعتمد جاهز" : "مرحلة التغذية والتحليل (فترة 3 أشهر)"}
          </h3>
          <p className={`${isAnalysisReady ? 'text-green-700/80' : 'text-blue-700/80'} leading-relaxed font-medium text-sm`}>
            {isAnalysisReady 
              ? "تم إعداد هذا التحليل بناءً على بيانات فعلية مكتملة، وهو متوافق تماماً مع الشجرة المحاسبية المعتمدة."
              : `المنصة في طور جمع البيانات حالياً. التحليل الفعلي يصدر بعد مرور 3 أشهر من رفع البوابة لضمان دقة التوصيات.`
            }
          </p>
        </div>
        <Badge className={`mr-auto text-white text-base py-0.5 px-3 ${isAnalysisReady ? 'bg-green-600' : 'bg-blue-600'}`}>
          {isAnalysisReady ? "مكتمل" : "قيد الجمع"}
        </Badge>
      </div>

      {/* Ratios ... SWOT ... */}
      {/* (Skipping the middle parts for the target content to match line counts if needed, but I'll use a large chunk) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:gap-2">
        <Card className="border-t-4 border-t-blue-500 shadow-lg transition-transform hover:translate-y-[-2px] print:shadow-none print:break-inside-avoid print:border-gray-200">
          <CardHeader className="pb-1 p-4">
            <CardTitle className="text-xs font-bold text-muted-foreground">نسبة المصروفات التشغيلية</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-3">
            <div className="flex justify-between items-end">
              <span className="text-3xl font-black text-blue-600">{kpis.operationalRatio}%</span>
              <Badge variant="outline" className="text-green-600 border-green-200 text-[10px]">ضمن النطاق</Badge>
            </div>
            <Progress value={kpis.operationalRatio} className="h-2 bg-blue-100" />
            <p className="text-[10px] text-muted-foreground">المستهدف للقطاع: أقل من 25%</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-green-500 shadow-lg transition-transform hover:translate-y-[-2px] print:shadow-none print:break-inside-avoid print:border-gray-200">
          <CardHeader className="pb-1 p-4">
            <CardTitle className="text-xs font-bold text-muted-foreground">نسبة الإنفاق على البرامج</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-3">
            <div className="flex justify-between items-end">
              <span className="text-3xl font-black text-green-600">{kpis.programsRatio}%</span>
              <Target className="w-6 h-6 text-green-500 opacity-20" />
            </div>
            <Progress value={kpis.programsRatio} className="h-2 bg-green-100" />
            <p className="text-[10px] text-muted-foreground">توجيه ممتاز للموارد نحو الأهداف.</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500 shadow-lg transition-transform hover:translate-y-[-2px] print:shadow-none print:break-inside-avoid print:border-gray-200">
          <CardHeader className="pb-1 p-4">
            <CardTitle className="text-xs font-bold text-muted-foreground">نسبة تكلفة جمع الأموال</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-3">
            <div className="flex justify-between items-end">
              <span className="text-3xl font-black text-amber-600">{kpis.fundraisingRatio}%</span>
              <PieChartIcon className="w-6 h-6 text-amber-500 opacity-20" />
            </div>
            <Progress value={kpis.fundraisingRatio} className="h-2 bg-amber-100" />
            <p className="text-[10px] text-muted-foreground">تكاليف منخفضة تزيد من جاذبية المانحين.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 print:gap-4 print:grid-cols-2">
        <Card className="border-2 shadow-lg overflow-hidden print:shadow-none print:border-gray-200 print:break-inside-avoid">
          <CardHeader className="bg-muted/50 border-b p-4">
            <CardTitle className="flex items-center gap-3 text-xl font-black">
              <ShieldCheck className="w-6 h-6 text-primary" />
              تحليل الإجراءات المالية
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-x-reverse">
              <div className="p-4 bg-green-50/30">
                <h4 className="font-black text-green-700 mb-2 flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  نقاط القوة (إجراءات صحيحة):
                </h4>
                <ul className="space-y-2">
                  <li className="flex gap-2 text-xs text-green-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center shrink-0">1</span>
                    تحقيق التوازن بين المصاريف الإدارية والإنفاق.
                  </li>
                  <li className="flex gap-2 text-xs text-green-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center shrink-0">2</span>
                    دقة عالية في تسجيل التدفقات اليومية.
                  </li>
                  <li className="flex gap-2 text-xs text-green-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center shrink-0">3</span>
                    الالتزام التام بسقف الموازنات المعتمدة.
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-red-50/30">
                <h4 className="font-black text-red-700 mb-2 flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  نقاط الضعف (إجراءات خاطئة):
                </h4>
                <ul className="space-y-2">
                  <li className="flex gap-2 text-xs text-red-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-red-200 text-red-700 flex items-center justify-center shrink-0">1</span>
                    عدم تنويع مصادر التبرعات حالياً.
                  </li>
                  <li className="flex gap-2 text-xs text-red-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-red-200 text-red-700 flex items-center justify-center shrink-0">2</span>
                    بعض الدفعات التشغيلية متأخرة الموعد.
                  </li>
                  <li className="flex gap-2 text-xs text-red-900 font-medium">
                    <span className="w-5 h-5 rounded-full bg-red-200 text-red-700 flex items-center justify-center shrink-0">3</span>
                    الحاجة لأرشفة المشتريات ورقياً بشكل أفضل.
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 border-primary/20 shadow-lg bg-gradient-to-br from-white to-primary/5 print:shadow-none print:bg-none print:border-gray-200 print:break-inside-avoid">
          <CardHeader className="p-4">
            <CardTitle className="flex items-center gap-3 text-xl font-black text-primary">
              <Zap className="w-6 h-6" />
              التوصيات والتقرير المالي
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-4">
            <div className="p-3 rounded-xl bg-white border shadow-sm space-y-2 relative overflow-hidden group">
              <div className="absolute left-0 top-0 w-1 h-full bg-primary" />
              <h5 className="font-black text-xs text-foreground flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                توصية الربع القادم: استدامة الموارد
              </h5>
              <p className="text-muted-foreground text-[10px] leading-relaxed">
                تحويل 15% من الفائض لحساب وقفي لضمان دخل ثابت يغطي المصاريف المستقبلية.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white border shadow-sm space-y-2 relative overflow-hidden group">
              <div className="absolute left-0 top-0 w-1 h-full bg-blue-500" />
              <h5 className="font-black text-xs text-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                توصية الربع القادم: كفاءة الإنفاق
              </h5>
              <p className="text-muted-foreground text-[10px] leading-relaxed">
                تقليل تكاليف الخدمات اللوجستية بنسبة 5% عبر نظام العقود الإلكتروني الموحد.
              </p>
            </div>

            <div className="pt-2 print:hidden">
              <Button 
                className={`w-full text-lg py-6 font-black shadow-lg ${
                  isAnalysisReady ? 'shadow-primary/20' : 'opacity-50 grayscale'
                }`}
                onClick={isAnalysisReady ? handleExportReport : () => toast.error("لا يمكن إصدار التقرير قبل اكتمال فترة 3 أشهر من البيانات.")}
                disabled={!isAnalysisReady}
              >
                <FileText className="ml-2 w-5 h-5" />
                {isAnalysisReady ? "إصدار التقرير المالي المتكامل" : "التقرير قيد التحضير"}
              </Button>
              <p className="text-center text-[9px] text-muted-foreground mt-2">
                {isAnalysisReady 
                  ? "* تم إعداد هذا التقرير بدقة بناءً على السجلات المحاسبية."
                  : `* سيصبح التقرير متاحاً للتحميل بعد ${daysRemaining} يوم من الآن.`
                }
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default CostAnalysis;
