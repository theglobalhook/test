import {
  Award,
  Cake,
  Cherry,
  Crown,
  Diamond,
  Flame,
  Flower2,
  Gift,
  GraduationCap,
  Heart,
  HeartHandshake,
  House,
  Layers3,
  Leaf,
  PartyPopper,
  Shell,
  Sparkles,
  Sprout,
  Star,
  Sun,
  type LucideIcon,
} from "lucide-react";

type Art = readonly [LucideIcon, string, string, string];
const all: Art = [Layers3, "#f2f0ff", "#695289", "#ddd4f8"];
const flower: Art = [Flower2, "#fff0f7", "#9d416e", "#ffbbd0"];
const artwork: [RegExp, Art][] = [
  [/birthday/, [Cake, "#fff4ce", "#995214", "#ffc87d"]],
  [/anniversary|valentine|romance/, [Heart, "#ffeef2", "#b44066", "#ffb0c4"]],
  [/graduat/, [GraduationCap, "#efedff", "#5e4b9c", "#c9c4ff"]],
  [/wedding|bridal|engagement/, [Diamond, "#eef5ff", "#415f9e", "#b6d7ff"]],
  [/housewarm|new home/, [House, "#e8faef", "#34744e", "#abe4b5"]],
  [/thank|gratitude/, [HeartHandshake, "#ffefe1", "#9a572b", "#ffbe8f"]],
  [/congrat|celebrat/, [PartyPopper, "#fff5ce", "#896218", "#ffdb78"]],
  [/get well|recovery/, [Sun, "#fff7d8", "#966019", "#ffd668"]],
  [/just because|friend/, [Cherry, "#fff0ec", "#a74145", "#ffac9b"]],
  [/mother|parent|father/, [Gift, "#fff0f4", "#a64370", "#ffbdd0"]],
  [/sympathy|condolence/, [Leaf, "#eaf6f3", "#397264", "#acdaca"]],
  [/trend|hot/, [Flame, "#fff0e3", "#aa4b1f", "#ffae71"]],
  [/new|latest/, [Sparkles, "#e7f8ff", "#296b91", "#9fddf4"]],
  [/best.?sell|popular/, [Award, "#fff6d5", "#916018", "#ffdb83"]],
  [/favou?rite/, [Star, "#ffeef6", "#9f4875", "#ffb3d7"]],
  [/luxur|grand/, [Crown, "#f3edff", "#76519b", "#d9bafb"]],
  [/mini|stem/, [Sprout, "#e9f9e9", "#477643", "#b2df9f"]],
  [/box|gift/, [Gift, "#fff1e1", "#a35825", "#ffbf81"]],
  [/vase/, [Shell, "#ecefff", "#65548e", "#cec8fa"]],
];

export function chipArt(label: string, isAll: boolean): Art {
  if (isAll) return all;
  return (
    artwork.find(([match]) => match.test(label.toLowerCase()))?.[1] ?? flower
  );
}
