import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { usePermissions } from "@/hooks/usePermissions";

interface EditableCellProps {
  value: string | number;
  type?: "text" | "number";
  onSave: (value: string | number) => void;
  className?: string;
  placeholder?: string;
}

export const EditableCell = ({
  value,
  type = "text",
  onSave,
  className = "",
  placeholder = "",
}: EditableCellProps) => {
  const { hasPermission } = usePermissions();
  const canEditBudget = hasPermission('edit_budgets');
  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (localValue !== value) {
      const finalValue = type === "number" ? parseFloat(String(localValue)) || 0 : localValue;
      onSave(finalValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setLocalValue(value);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        type={type}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`h-8 text-center ${className}`}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div
      onClick={() => canEditBudget && setIsEditing(true)}
      className={`${canEditBudget ? 'cursor-pointer hover:bg-muted/50' : 'cursor-default'} px-2 py-1 rounded min-h-[32px] flex items-center justify-center ${className}`}
      title={canEditBudget ? "انقر للتعديل" : undefined}
    >
      {type === "number" && typeof value === "number" 
        ? value.toLocaleString() 
        : value || <span className="text-muted-foreground">{placeholder || "—"}</span>}
    </div>
  );
};
