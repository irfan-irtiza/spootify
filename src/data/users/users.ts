import usersData from './users.json';
import { Badge, BADGE_LOOKUP } from './badges';
import { isVerifiedDeveloper, isVerifiedUser, getPrimaryVerifiedBadge } from './verified-users';

export type UserRole = 'developer' | 'user' | 'creator';

export interface UserStats {
  likedSongsCount?: number;
  playlistsCreated?: number;
  hoursStreamed?: number;
}

export interface UserProfileItem {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  username: string;
  role: UserRole;
  avatarUrl: string;
  bio: string;
  isVerified: boolean;
  badgeIds: string[];
  joinedAt: string;
  country?: string;
  stats?: UserStats;
}

export const ALL_USERS: UserProfileItem[] = usersData.users as UserProfileItem[];

export const USER_LOOKUP_BY_EMAIL: Record<string, UserProfileItem> = {};
export const USER_LOOKUP_BY_UID: Record<string, UserProfileItem> = {};

for (const u of ALL_USERS) {
  if (u.email) USER_LOOKUP_BY_EMAIL[u.email.toLowerCase()] = u;
  if (u.uid) USER_LOOKUP_BY_UID[u.uid] = u;
  if (u.id) USER_LOOKUP_BY_UID[u.id] = u;
}

/**
 * Finds user profile from users list by email, UID, or custom ID
 */
export function findUserByIdentifier(identifier?: string | null): UserProfileItem | null {
  if (!identifier || typeof identifier !== 'string') return null;
  const clean = identifier.trim().toLowerCase();
  return (
    USER_LOOKUP_BY_EMAIL[clean] ||
    USER_LOOKUP_BY_UID[identifier] ||
    ALL_USERS.find(
      (u) =>
        u.email.toLowerCase() === clean ||
        u.uid.toLowerCase() === clean ||
        u.id.toLowerCase() === clean ||
        u.username.toLowerCase() === clean
    ) ||
    null
  );
}

/**
 * Returns all badges (Developer, User, Artist, VIP) awarded to a specific user
 */
export function getUserBadges(identifier?: string | null): Badge[] {
  if (!identifier || typeof identifier !== 'string') return [];
  const clean = identifier.trim().toLowerCase();
  const badges: Badge[] = [];
  const seen = new Set<string>();

  // 1. Check known registered user badge list
  const user = findUserByIdentifier(identifier);
  if (user && Array.isArray(user.badgeIds)) {
    for (const bId of user.badgeIds) {
      if (!seen.has(bId) && BADGE_LOOKUP[bId]) {
        badges.push(BADGE_LOOKUP[bId]);
        seen.add(bId);
      }
    }
  }

  // 2. Add verified developer badge if verified
  if (isVerifiedDeveloper(identifier)) {
    if (!seen.has('verified_developer') && BADGE_LOOKUP['verified_developer']) {
      badges.unshift(BADGE_LOOKUP['verified_developer']);
      seen.add('verified_developer');
    }
  }

  // 3. Add verified user badge if verified
  if (isVerifiedUser(identifier)) {
    if (!seen.has('verified_user') && BADGE_LOOKUP['verified_user']) {
      badges.push(BADGE_LOOKUP['verified_user']);
      seen.add('verified_user');
    }
  }

  return badges;
}

export { isVerifiedDeveloper, isVerifiedUser, getPrimaryVerifiedBadge };
