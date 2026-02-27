import { MapPin, Clock, DollarSign, ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

interface ProjectCardProps {
  id: string;
  title: string;
  category: string;
  budget: string;
  location: string;
  timeAgo: string;
  bidsCount: number;
  status: "open" | "in_progress" | "completed";
}

const statusMap = {
  open: { label: "مفتوح", className: "bg-green-100 text-green-700 border-green-200" },
  in_progress: { label: "قيد التنفيذ", className: "bg-primary/10 text-primary border-primary/20" },
  completed: { label: "مكتمل", className: "bg-muted text-muted-foreground border-border" },
};

const ProjectCard = ({ id, title, category, budget, location, timeAgo, bidsCount, status }: ProjectCardProps) => {
  const statusInfo = statusMap[status];

  return (
    <Link
      to={`/project/${id}`}
      className="block bg-card rounded-2xl border border-border p-4 shadow-card hover:shadow-card-hover transition-all duration-300 active:scale-[0.98]"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-foreground text-sm leading-relaxed line-clamp-2">{title}</h3>
          <span className="text-xs text-muted-foreground mt-1 inline-block">{category}</span>
        </div>
        <Badge variant="outline" className={statusInfo.className + " text-[10px] shrink-0"}>
          {statusInfo.label}
        </Badge>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
        <span className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5" />
          {budget}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" />
          {location}
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {timeAgo}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{bidsCount} عرض مقدم</span>
        <ChevronLeft className="h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
  );
};

export default ProjectCard;
