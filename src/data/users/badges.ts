import badgesData from './badges.json';

export type BadgeCategory = 'developer' | 'user' | 'creator';

export interface Badge {
  id: string;
  name: string;
  shortLabel: string;
  category: BadgeCategory;
  description: string;
  icon: 'code' | 'badge-check' | 'music' | 'sparkles' | string;
  color: string;
  gradient: string;
  textColor: string;
  borderColor: string;
  glowColor: string;
  tier: string;
  perks: string[];
}

export const ALL_BADGES: Badge[] = badgesData.badges as Badge[];

export const BADGE_LOOKUP: Record<string, Badge> = ALL_BADGES.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<string, Badge>
);

export function getBadgeById(id: string): Badge | undefined {
  return BADGE_LOOKUP[id];
}
