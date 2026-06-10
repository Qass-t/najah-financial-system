import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Edit, Trash2, GripVertical, Check, X } from "lucide-react";
import { SidebarLink } from "@/hooks/useSidebarLinks";
import { useState } from "react";

interface SortableRowProps {
  link: SidebarLink;
  availableIcons: { value: string; label: string }[];
  onToggleActive: (id: string, currentState: boolean | null) => void;
  onEdit: (link: SidebarLink) => void;
  onDelete: (id: string, name: string) => void;
  onUpdateTitle: (id: string, newTitle: string) => Promise<boolean>;
}

const SortableRow = ({
  link,
  availableIcons,
  onToggleActive,
  onEdit,
  onDelete,
  onUpdateTitle,
}: SortableRowProps) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(link.title);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: link.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleSaveTitle = async () => {
    if (editedTitle.trim() && editedTitle !== link.title) {
      const success = await onUpdateTitle(link.id, editedTitle.trim());
      if (success) {
        setIsEditingTitle(false);
      }
    } else {
      setIsEditingTitle(false);
      setEditedTitle(link.title);
    }
  };

  const handleCancelEdit = () => {
    setIsEditingTitle(false);
    setEditedTitle(link.title);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveTitle();
    } else if (e.key === "Escape") {
      handleCancelEdit();
    }
  };

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={`${!link.is_active ? "opacity-50 bg-muted/20" : "hover:bg-muted/10"} ${isDragging ? "bg-muted/30" : ""}`}
    >
      <TableCell className="w-12">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing flex justify-center"
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
      </TableCell>
      <TableCell className="font-medium text-right">
        {isEditingTitle ? (
          <div className="flex items-center gap-1">
            <Input
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-8 text-right"
              autoFocus
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={handleSaveTitle}
            >
              <Check className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={handleCancelEdit}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <span
            className="cursor-pointer hover:text-primary hover:underline transition-colors"
            onClick={() => setIsEditingTitle(true)}
            title="انقر للتعديل"
          >
            {link.title}
          </span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground text-right" dir="ltr">
        {link.url}
      </TableCell>
      <TableCell className="text-right">
        {availableIcons.find((i) => i.value === link.icon)?.label || link.icon}
      </TableCell>
      <TableCell className="text-center">
        <div className="flex justify-center">
          <Switch
            checked={link.is_active || false}
            onCheckedChange={() => onToggleActive(link.id, link.is_active)}
            className="data-[state=checked]:bg-primary"
          />
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-primary"
            onClick={() => onEdit(link)}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive/80 hover:bg-destructive/10"
            onClick={() => onDelete(link.id, link.title)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
};

export default SortableRow;
