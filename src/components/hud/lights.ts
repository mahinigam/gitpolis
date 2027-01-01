import { MoonStar, Sunrise, Sunset, WandSparkles } from 'lucide-react';

export const lights = [
  { label: 'Auto', hour: null, icon: WandSparkles },
  { label: 'Morning', hour: 8.2, icon: Sunrise },
  { label: 'Sunset', hour: 18.45, icon: Sunset },
  { label: 'Night', hour: 22, icon: MoonStar },
] as const;
