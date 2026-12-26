import type { Recipe } from '@/app/types';

/**
 * عالم اللون: لون كل وصفة يأتي من نكهات البن المكتوبة فيها، لا من قائمة ثابتة —
 * فأي وصفة يضيفها المدير تأخذ لونها ومجسّماتها تلقائيًا.
 */
export type WorldName = 'citrus' | 'berry' | 'cocoa' | 'honey' | 'currant' | 'night' | 'peach' | 'leaf';
export type BrewerModel = 'v60' | 'chemex' | 'kalita' | 'origami' | 'espresso' | 'cold-brew';
export type NoteProp =
  | 'orange' | 'raspberry' | 'currant' | 'chocolate' | 'honey' | 'almond'
  | 'jasmine' | 'cinnamon' | 'cherry' | 'apple' | 'peach';

export const worlds: Record<WorldName, { bg: string; deep: string; ink: string }> = {
  citrus: { bg: '#F7A03C', deep: '#E8801A', ink: '#331700' },
  berry: { bg: '#D42E52', deep: '#B31C40', ink: '#FFF4F3' },
  cocoa: { bg: '#7B3122', deep: '#5F2115', ink: '#FFEFE3' },
  honey: { bg: '#F0C136', deep: '#DDA514', ink: '#2E2200' },
  currant: { bg: '#5B3089', deep: '#46206F', ink: '#F8F0FF' },
  night: { bg: '#2657B5', deep: '#1A4395', ink: '#F0F5FF' },
  peach: { bg: '#FF9B78', deep: '#F37E57', ink: '#3A1206' },
  leaf: { bg: '#12694C', deep: '#0B5039', ink: '#EFFBF4' },
};

// الترتيب مهم: أول نكهة مطابقة في الوصفة تحدد اللون
const noteRules: { match: RegExp; world: WorldName; prop?: NoteProp }[] = [
  { match: /كشمش|عنب|توت أزرق|بلوبري|blackcurrant|grape|blueberr/i, world: 'currant', prop: 'currant' },
  { match: /برتقال|يوسفي|استوائي|مانجو|أناناس|حمضي|ليمون|orange|citrus|tropical|lemon/i, world: 'citrus', prop: 'orange' },
  { match: /كرز|رمان|cherry|pomegranate/i, world: 'berry', prop: 'cherry' },
  { match: /فراولة|توت|berry/i, world: 'berry', prop: 'raspberry' },
  { match: /عسل|موز|honey|banana/i, world: 'honey', prop: 'honey' },
  { match: /خوخ|مشمش|peach|apricot/i, world: 'peach', prop: 'peach' },
  { match: /تفاح|apple/i, world: 'honey', prop: 'apple' },
  { match: /شوكولا|كاكاو|chocolate|cocoa|cacao/i, world: 'cocoa', prop: 'chocolate' },
  { match: /لوز|مكسرات|بندق|جوز|nut|almond/i, world: 'cocoa', prop: 'almond' },
  { match: /توابل|قرفة|spice|cinnamon/i, world: 'cocoa', prop: 'cinnamon' },
  { match: /ياسمين|زهر|زهور|ورد|عطري|jasmine|floral|rose/i, world: 'peach', prop: 'jasmine' },
  { match: /كراميل|سكر|حلاوة|caramel|sugar/i, world: 'cocoa' },
];

const modelRules: [RegExp, BrewerModel][] = [
  [/cold|بارد/i, 'cold-brew'],
  [/espresso|إسبريسو|اسبريسو/i, 'espresso'],
  [/chemex|كيمكس|كيميكس/i, 'chemex'],
  [/kalita|كاليتا/i, 'kalita'],
  [/origami|أوريغامي|اوريغامي/i, 'origami'],
];

export function modelFor(method: string): BrewerModel {
  return modelRules.find(([re]) => re.test(method))?.[1] ?? 'v60';
}

export function worldFor(recipe: Pick<Recipe, 'coffee_type' | 'tasting_notes'>): WorldName {
  if (modelFor(recipe.coffee_type) === 'cold-brew') return 'night';
  for (const note of recipe.tasting_notes) {
    const hit = noteRules.find((r) => r.match.test(note));
    if (hit) return hit.world;
  }
  return 'leaf';
}

export function propFor(note: string): NoteProp | undefined {
  return noteRules.find((r) => r.prop && r.match.test(note))?.prop;
}

export function propsFor(notes: string[], max = 3): NoteProp[] {
  const found: NoteProp[] = [];
  for (const n of notes) {
    const p = propFor(n);
    if (p && !found.includes(p)) found.push(p);
  }
  return found.slice(0, max);
}

export const brewerImage = (m: BrewerModel) => `/images/brewers/${m}.webp`;
/** نسخة 300px للأزرار المصغّرة */
export const brewerThumb = (m: BrewerModel) => `/images/brewers/${m}-sm.webp`;
export const propImage = (p: NoteProp) => `/images/notes/${p}.webp`;

export function worldStyle(name: WorldName): React.CSSProperties {
  const w = worlds[name];
  return { '--w-bg': w.bg, '--w-deep': w.deep, '--w-ink': w.ink } as React.CSSProperties;
}

/** "V60 - إثيوبيا يرغاتشيف" ← "إثيوبيا يرغاتشيف": الأداة معروضة أصلًا بجوار الاسم */
export function coffeeName(recipe: Pick<Recipe, 'title' | 'coffee_type'>): string {
  const [head, ...rest] = recipe.title.split(/\s+[-–—]\s+/);
  return rest.length && head.trim().toLowerCase() === recipe.coffee_type.trim().toLowerCase() ? rest.join(' - ') : recipe.title;
}

/** صورة رفعها المالك (أو رابط خارجي) تتقدّم دائمًا على المجسّم الافتراضي */
export function ownPhoto(src?: string | null): string | null {
  return src && !src.startsWith('/images/recipes/') ? src : null;
}

export function readableTime(seconds: number): { value: string; unit: string } {
  if (seconds >= 3600) return { value: String(Math.round(seconds / 360) / 10), unit: 'ساعة' };
  if (seconds < 60) return { value: String(seconds), unit: 'ثانية' };
  const m = Math.floor(seconds / 60), s = seconds % 60;
  return { value: `${m}:${String(s).padStart(2, '0')}`, unit: 'دقيقة' };
}
