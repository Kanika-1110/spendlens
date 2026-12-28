import {
  Briefcase,
  Car,
  Film,
  HeartPulse,
  Home,
  ShoppingBag,
  Utensils,
  Wallet,
  Zap,
} from "lucide-react";
import { CATEGORIES } from "@/lib/mock-data";
import type { CategoryId } from "@/lib/types";

const ICONS: Record<CategoryId, React.ComponentType<{ className?: string }>> = {
  housing: Home,
  food: Utensils,
  transport: Car,
  shopping: ShoppingBag,
  utilities: Zap,
  health: HeartPulse,
  entertainment: Film,
  salary: Wallet,
  freelance: Briefcase,
};

export function CategoryIcon({
  category,
  size = "md",
}: {
  category: CategoryId;
  size?: "sm" | "md";
}) {
  const Icon = ICONS[category];
  const color = CATEGORIES[category].color;
  const dimension = size === "sm" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl";
  const iconSize = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${dimension}`}
      style={{
        backgroundColor: `${color}20`,
        color,
      }}
      aria-hidden="true"
    >
      <Icon className={iconSize} />
    </span>
  );
}

