import {
  Baby,
  Coffee,
  Dumbbell,
  Home,
  PawPrint,
  Plane,
  Shirt,
  Smartphone,
  Sparkles,
  Tag,
  type LucideProps,
} from "lucide-react";

const icons = {
  home: Home,
  coffee: Coffee,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  shirt: Shirt,
  smartphone: Smartphone,
  baby: Baby,
  plane: Plane,
  paw: PawPrint,
} as const;

export function CategoryIcon({ name, ...props }: LucideProps & { name: string }) {
  const Icon = icons[name as keyof typeof icons] ?? Tag;
  return <Icon {...props} />;
}
