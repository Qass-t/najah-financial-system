import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, ChevronDown, ChevronLeft } from "lucide-react";

interface FormSubItem {
  name: string;
  count: number;
  unitCost: number;
  tempId: string;
  children: FormSubItem[];
  expanded: boolean;
}

interface NestedSubItemFormProps {
  items: FormSubItem[];
  level: number;
  onUpdate: (tempId: string, field: string, value: string | number) => void;
  onRemove: (tempId: string) => void;
  onAddNested: (parentTempId: string) => void;
  onToggleExpand: (tempId: string) => void;
  calculateTotal: (item: FormSubItem) => number;
}

const NestedSubItemForm = ({
  items,
  level,
  onUpdate,
  onRemove,
  onAddNested,
  onToggleExpand,
  calculateTotal,
}: NestedSubItemFormProps) => {
  const getLevelLabel = (lvl: number) => {
    switch (lvl) {
      case 0:
        return "البند الفرعي";
      case 1:
        return "البند الفرعي ٢";
      default:
        return `المستوى ${lvl + 1}`;
    }
  };

  const getLevelColor = (lvl: number) => {
    switch (lvl) {
      case 0:
        return "bg-primary/10 border-r-4 border-r-primary";
      case 1:
        return "bg-primary/15 border-r-4 border-r-primary/80";
      case 2:
        return "bg-primary/20 border-r-4 border-r-primary/70";
      case 3:
        return "bg-primary/25 border-r-4 border-r-primary/60";
      case 4:
        return "bg-primary/30 border-r-4 border-r-primary/50";
      default:
        return "bg-primary/35 border-r-4 border-r-primary/40";
    }
  };

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.tempId} className="space-y-2">
          {/* Main item row */}
          <div 
            className={`flex flex-col gap-1 p-2 rounded-md ${getLevelColor(level)}`}
            style={{ marginRight: `${level * 12}px` }}
          >
            {/* Header row with controls */}
            <div className="flex items-center gap-1.5">
              {/* Expand/Collapse button */}
              {item.children.length > 0 && (
                <button
                  type="button"
                  onClick={() => onToggleExpand(item.tempId)}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  {item.expanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronLeft className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              
              {/* Delete button */}
              <button
                type="button"
                onClick={() => onRemove(item.tempId)}
                className="text-destructive hover:text-destructive/80 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              
              {/* Level indicator */}
              <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                {getLevelLabel(level)}
              </span>
              
              {/* Add nested button */}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onAddNested(item.tempId)}
                className="h-5 px-1.5 text-[10px] gap-1 text-primary hover:text-primary/90 hover:bg-primary/10 mr-auto"
              >
                <Plus className="h-2.5 w-2.5" />
                إضافة
              </Button>
            </div>
            
            {/* Input fields row */}
            <div className="flex items-center gap-2">
              <Input
                value={item.name}
                onChange={(e) => onUpdate(item.tempId, "name", e.target.value)}
                placeholder={`اسم ${getLevelLabel(level)}`}
                className="flex-1 text-right h-8 text-xs"
              />
              <Input
                type="number"
                value={item.count || ""}
                onChange={(e) => onUpdate(item.tempId, "count", parseInt(e.target.value) || 0)}
                placeholder="العدد"
                className="w-14 text-center h-8 text-xs"
              />
              <span className="text-muted-foreground text-[10px]">×</span>
              <Input
                type="number"
                value={item.unitCost || ""}
                onChange={(e) => onUpdate(item.tempId, "unitCost", parseFloat(e.target.value) || 0)}
                placeholder="التكلفة"
                className="w-20 text-center h-8 text-xs"
              />
            </div>
          </div>
          
          {/* Nested children */}
          {item.expanded && item.children.length > 0 && (
            <NestedSubItemForm
              items={item.children}
              level={level + 1}
              onUpdate={onUpdate}
              onRemove={onRemove}
              onAddNested={onAddNested}
              onToggleExpand={onToggleExpand}
              calculateTotal={calculateTotal}
            />
          )}
        </div>
      ))}
    </div>
  );
};

export { NestedSubItemForm };
export type { FormSubItem };
