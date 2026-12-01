import verifiedData from './verified-users.json';
import { Badge, BADGE_LOOKUP } from './badges';

export interface VerifiedDeveloper {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  username: string;
  role: string;
  verifiedAt: string;
  verifiedBadgeId: string;
  secondaryBadges?: string[];
  isActive: boolean;
}

export interface VerifiedUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  username: string;
  verifiedAt: string;
  verifiedBadgeId: string;
  tier: string;
  verificationMethod: string;
  isActive: boolean;
}

export const VERIFIED_DEVELOPERS: VerifiedDeveloper[] = verifiedData.developers as VerifiedDeveloper[];
export const VERIFIED_USERS: VerifiedUser[] = verifiedData.users as VerifiedUser[];

/**
 * Checks if a given email or UID belongs to an authenticated Verified Developer
 */
export function isVerifiedDeveloper(identifier?: string | null): boolean {
  if (!identifier || typeof identifier !== 'string') return false;
  const clean = identifier.trim().toLowerCase();
  return VERIFIED_DEVELOPERS.some(
    (dev) =>
      dev.isActive &&
      (dev.email.toLowerCase() === clean || dev.uid.toLowerCase() === clean || dev.id.toLowerCase() === clean)
  );
}

/**
 * Checks if a given email or UID belongs to an authenticated Verified User
 */
export function isVerifiedUser(identifier?: string | null): boolean {
  if (!identifier || typeof identifier !== 'string') return false;
  const clean = identifier.trim().toLowerCase();
  return (
    isVerifiedDeveloper(identifier) ||
    VERIFIED_USERS.some(
      (u) =>
        u.isActive &&
        (u.email.toLowerCase() === clean || u.uid.toLowerCase() === clean || u.id.toLowerCase() === clean)
    )
  );
}

/**
 * Gets the primary verified badge for a developer or user
 */
export function getPrimaryVerifiedBadge(identifier?: string | null): Badge | null {
  if (!identifier || typeof identifier !== 'string') return null;
  const clean = identifier.trim().toLowerCase();
  const dev = VERIFIED_DEVELOPERS.find(
    (d) =>
      d.isActive &&
      (d.email.toLowerCase() === clean || d.uid.toLowerCase() === clean || d.id.toLowerCase() === clean)
  );
  if (dev) {
    return BADGE_LOOKUP[dev.verifiedBadgeId] || BADGE_LOOKUP['verified_developer'] || null;
  }

  const usr = VERIFIED_USERS.find(
    (u) =>
      u.isActive &&
      (u.email.toLowerCase() === clean || u.uid.toLowerCase() === clean || u.id.toLowerCase() === clean)
  );
  if (usr) {
    return BADGE_LOOKUP[usr.verifiedBadgeId] || BADGE_LOOKUP['verified_user'] || null;
  }

  return null;
}
