import { useState, useEffect } from "react";
import { CalendarIcon, Filter } from "lucide-react";
import { format, parse } from "date-fns";
import { ar } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDateFilter } from "@/context/DateFilterContext";

const GlobalDateFilter = () => {
  const { dateFrom, dateTo, setDateFrom, setDateTo } = useDateFilter();
  
  const [pendingFrom, setPendingFrom] = useState<string>(dateFrom);
  const [pendingTo, setPendingTo] = useState<string>(dateTo);
  const [isOpen, setIsOpen] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setPendingFrom(dateFrom);
    setPendingTo(dateTo);
    setHasChanges(false);
  }, [dateFrom, dateTo]);

  const fromDate = pendingFrom ? parse(pendingFrom, "yyyy-MM-dd", new Date()) : undefined;
  const toDate = pendingTo ? parse(pendingTo, "yyyy-MM-dd", new Date()) : undefined;

  const handleFromChange = (date: Date | undefined) => {
    if (date) {
      const formatted = format(date, "yyyy-MM-dd");
      setPendingFrom(formatted);
      setHasChanges(true);
    }
  };

  const handleToChange = (date: Date | undefined) => {
    if (date) {
      const formatted = format(date, "yyyy-MM-dd");
      setPendingTo(formatted);
      setHasChanges(true);
    }
  };

  const handleApplyFilter = () => {
    setDateFrom(pendingFrom);
    setDateTo(pendingTo);
    setHasChanges(false);
    setIsOpen(false);
  };

  const formatDateDisplay = (date: Date | undefined) => {
    if (!date) return "";
    return format(date, "yyyy/MM/dd");
  };

  return (
    <div className="flex items-center gap-2">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "h-9 px-3 gap-2 bg-white border-gray-200 hover:bg-gray-50 text-gray-700 font-normal text-sm"
            )}
          >
            <CalendarIcon className="h-4 w-4 text-gray-500" />
            <span className="text-gray-700">
              {fromDate && toDate 
                ? `${formatDateDisplay(fromDate)} - ${formatDateDisplay(toDate)}`
                : "اختر التاريخ"
              }
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-4 bg-white z-50" align="end">
          <div className="flex flex-col gap-4">
            <div className="flex gap-4">
              {/* From Date */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-gray-700">من</span>
                <Calendar
                  mode="single"
                  selected={fromDate}
                  onSelect={handleFromChange}
                  className="rounded-md border pointer-events-auto"
                />
              </div>
              
              {/* To Date */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-gray-700">إلى</span>
                <Calendar
                  mode="single"
                  selected={toDate}
                  onSelect={handleToChange}
                  className="rounded-md border pointer-events-auto"
                />
              </div>
            </div>
            
            {/* Apply Button inside popover */}
            <Button
              onClick={handleApplyFilter}
              className="w-full"
              disabled={!hasChanges}
            >
              <Filter className="h-4 w-4 ml-2" />
              تطبيق التصفية
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      
      {/* Filter Button outside */}
      <Button
        onClick={handleApplyFilter}
        size="sm"
        className={cn(
          "h-9 gap-1 border",
          hasChanges 
            ? "bg-primary text-primary-foreground hover:bg-primary/90 border-primary" 
            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100 hover:text-gray-900 hover:border-gray-400"
        )}
      >
        <Filter className="h-4 w-4" />
        تصفية
      </Button>
    </div>
  );
};

export default GlobalDateFilter;
