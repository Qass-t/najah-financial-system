import { useEffect, useState } from "react";
import { Clock, Calendar, Sparkles } from "lucide-react";

const WelcomeCard = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const period = hours >= 12 ? "م" : "ص";
    const displayHours = hours % 12 || 12;
    return {
      time: `${displayHours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
      period,
    };
  };

  const getDayName = () => {
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    return days[time.getDay()];
  };

  const getGreeting = () => {
    const hour = time.getHours();
    if (hour < 12) return "صباح الخير";
    if (hour < 18) return "مساء الخير";
    return "مساء الخير";
  };

  const formatDate = () => {
    const options: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    return time.toLocaleDateString('ar-SA', options);
  };

  const { time: formattedTime, period } = formatTime(time);

  return (
    <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
      {/* Greeting Section */}
      <div className="text-center lg:text-right flex-1">
        <div className="flex items-center gap-2 mb-3 justify-center lg:justify-start">
          <div className="p-1.5 bg-primary/10 rounded-lg">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm font-medium text-primary">مرحباً بعودتك</span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-extrabold text-foreground mb-2">
          {getGreeting()}! 👋
        </h1>
        <p className="text-muted-foreground text-base">
          نتمنى لك يوماً سعيداً ومليئاً بالإنجازات
        </p>
      </div>

      {/* Time & Date Section */}
      <div className="flex items-center gap-3">
        {/* Date */}
        <div className="flex items-center gap-3 px-5 py-3.5 bg-muted/60 rounded-2xl border border-border/50">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Calendar className="h-4 w-4 text-primary" />
          </div>
          <div className="text-right">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">التاريخ</p>
            <p className="font-bold text-sm text-foreground">{getDayName()} - {formatDate()}</p>
          </div>
        </div>

        {/* Time */}
        <div className="flex items-center gap-3 px-5 py-3.5 bg-primary/5 rounded-2xl border border-primary/10">
          <div className="p-2 bg-primary/10 rounded-xl">
            <Clock className="h-4 w-4 text-primary" />
          </div>
          <div className="text-right">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">الوقت</p>
            <p className="font-extrabold text-lg text-primary tabular-nums">
              {formattedTime} <span className="text-xs font-bold">{period}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomeCard;
