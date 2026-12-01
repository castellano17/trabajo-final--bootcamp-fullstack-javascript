import {
  Beef,
  CookingPot,
  Drumstick,
  Fish,
  Flame,
  Ham,
  type LucideIcon,
  ShoppingBasket,
  Soup,
  Utensils,
} from "lucide-react";

import type { PlaceCategory } from "@/lib/places/categories";

export type ChartToken =
  "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

type CategoryAppearance = {
  icon: LucideIcon;
  chartToken: ChartToken;
  tileClassName: string;
  iconClassName: string;
};

const chartColors = {
  orange: {
    chartToken: "chart-1",
    tileClassName: "bg-chart-1/15",
    iconClassName: "text-chart-1",
  },
  green: {
    chartToken: "chart-2",
    tileClassName: "bg-chart-2/15",
    iconClassName: "text-chart-2",
  },
  amber: {
    chartToken: "chart-3",
    tileClassName: "bg-chart-3/20",
    iconClassName: "text-chart-3",
  },
  red: {
    chartToken: "chart-4",
    tileClassName: "bg-chart-4/15",
    iconClassName: "text-chart-4",
  },
  brown: {
    chartToken: "chart-5",
    tileClassName: "bg-chart-5/15",
    iconClassName: "text-chart-5",
  },
} satisfies Record<string, Omit<CategoryAppearance, "icon">>;

export const categoryAppearance: Record<PlaceCategory, CategoryAppearance> = {
  pastor: { icon: Flame, ...chartColors.orange },
  birria: { icon: Soup, ...chartColors.red },
  suadero: { icon: Beef, ...chartColors.brown },
  carnitas: { icon: Ham, ...chartColors.amber },
  barbacoa: { icon: Drumstick, ...chartColors.brown },
  canasta: { icon: ShoppingBasket, ...chartColors.amber },
  guisado: { icon: CookingPot, ...chartColors.green },
  mariscos: { icon: Fish, ...chartColors.green },
  other: { icon: Utensils, ...chartColors.orange },
};
