import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface CategoryCardProps {
  icon: LucideIcon;
  label: string;
  count?: number;
  isActive?: boolean;
  onClick?: () => void;
}

const CategoryCard = ({ icon: Icon, label, count, isActive, onClick }: CategoryCardProps) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-200 min-w-[90px] active:scale-95",
        isActive
          ? "bg-primary/10 border-primary text-primary shadow-card-hover"
          : "bg-card border-border text-foreground hover:border-primary/30 shadow-card"
      )}
    >
      <div
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center transition-colors",
          isActive ? "gradient-primary" : "bg-secondary"
        )}
      >
        <Icon className={cn("h-6 w-6", isActive ? "text-primary-foreground" : "text-foreground")} />
      </div>
      <span className="text-xs font-semibold whitespace-nowrap">{label}</span>
      {count !== undefined && (
        <span className="text-[10px] text-muted-foreground">{count} مشروع</span>
      )}
    </button>
  );
};

export default CategoryCard;
