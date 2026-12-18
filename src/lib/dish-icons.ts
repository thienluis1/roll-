import type { LucideIcon } from 'lucide-react';
import {
  Beef,
  Carrot,
  CookingPot,
  Drumstick,
  Egg,
  Fish,
  Ham,
  Leaf,
  Pizza,
  Salad,
  Sandwich,
  Shell,
  Soup,
  Utensils,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react';

export type DishIconEntry = {
  icon: LucideIcon;
  color: string;
};

const rules: Array<[RegExp, LucideIcon, string]> = [
  [/lẩu|canh|súp/i, CookingPot, '#38bdf8'],
  [/phở|bún|mì|miến|hủ tiếu|bánh đa|bánh canh|cháo|ramen|udon|soba|nui|pasta|lasagna|gnocchi|mac & cheese/i, Soup, '#38bdf8'],
  [/chay|nấm|salad|rau|falafel/i, Leaf, '#34d399'],
  [/cà rốt|quinoa|đậu gà/i, Salad, '#34d399'],
  [/gà|vịt/i, Drumstick, '#fb923c'],
  [/ốc|sò|nghêu/i, Shell, '#22d3ee'],
  [/cá|lươn|cua|tôm|hải sản|sushi|poke|fish/i, Fish, '#22d3ee'],
  [/dê|bò|bít tết|trâu/i, Beef, '#f87171'],
  [/heo|lợn|sườn|thịt|chả|nem|xá xíu|pa tê|tonkatsu|bacon/i, Ham, '#f87171'],
  [/bánh mì|sandwich|burger|kebab|burrito|taco|quesadilla|wrap|bánh cuốn|bánh xèo|bánh hỏi|gỏi cuốn/i, Sandwich, '#fcd34d'],
  [/pizza/i, Pizza, '#f97316'],
  [/trứng/i, Egg, '#fde68a'],
  [/cơm|xôi|risotto|kimbap|biryani/i, Wheat, '#fbbf24'],
  [/cà ri|dimsum|tteokbokki|món/i, UtensilsCrossed, '#fbbf24'],
];

// Keep Carrot imported if needed for custom vegan aliases
void Carrot;

export function getDishIcon(name: string): DishIconEntry {
  const normalized = name.normalize('NFC').trim();
  for (const [pattern, icon, color] of rules) {
    if (pattern.test(normalized)) {
      return { icon, color };
    }
  }
  return { icon: Utensils, color: '#f5c441' };
}
