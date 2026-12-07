import { newId } from "./auth.js";
import type { UserRow } from "./context.js";
import type { Database } from "./db.js";
import { DEFAULT_SETTINGS } from "../shared/types.js";

export type OAuthProvider = "google" | "x";

export type OAuthProfile = {
  provider: OAuthProvider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
};

export type LinkResult =
  | { ok: true; user: UserRow; created: boolean }
  | { ok: false; error: string };

const USER_COLS = "id, email, password_hash, display_name, settings, created_at";
const GENERIC = "Could not finish sign-in.";

export async function insertIdentity(
  db: Database,
  userId: string,
  provider: string,
  providerUserId: string,
): Promise<void> {
  await db.run(
    "INSERT INTO identities (id, user_id, provider, provider_user_id, created_at) VALUES (?, ?, ?, ?, ?)",
    [newId(), userId, provider, providerUserId, new Date().toISOString()],
  );
}

export async function linkOrCreateOAuthUser(
  db: Database,
  profile: OAuthProfile,
  sessionUser: UserRow | null = null,
): Promise<LinkResult> {
  const identity = await db.get<{ user_id: string }>(
    "SELECT user_id FROM identities WHERE provider = ? AND provider_user_id = ?",
    [profile.provider, profile.providerUserId],
  );
  if (identity) {
    if (sessionUser && identity.user_id !== sessionUser.id) return { ok: false, error: GENERIC };
    const user = await db.get<UserRow>(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [identity.user_id]);
    if (!user) return { ok: false, error: "Account is missing." };
    return { ok: true, user, created: false };
  }

  if (sessionUser) {
    try {
      await insertIdentity(db, sessionUser.id, profile.provider, profile.providerUserId);
    } catch {
      return { ok: false, error: GENERIC };
    }
    const user = await db.get<UserRow>(`SELECT ${USER_COLS} FROM users WHERE id = ?`, [sessionUser.id]);
    if (!user) return { ok: false, error: "Account is missing." };
    return { ok: true, user, created: false };
  }

  if (profile.provider === "google") {
    if (!profile.email || !profile.emailVerified || profile.email.trim().toLowerCase().endsWith("@oauth.invalid")) {
      return { ok: false, error: "Google sign-in needs a verified email." };
    }
    const email = profile.email.trim().toLowerCase();
    const existing = await db.get<UserRow>(`SELECT ${USER_COLS} FROM users WHERE email = ?`, [email]);
    if (existing) return { ok: false, error: GENERIC };
    const user = await createOAuthUser(db, { email, displayName: profile.displayName });
    await insertIdentity(db, user.id, profile.provider, profile.providerUserId);
    return { ok: true, user, created: true };
  }

  const user = await createOAuthUser(db, { email: null, displayName: profile.displayName });
  await insertIdentity(db, user.id, profile.provider, profile.providerUserId);
  return { ok: true, user, created: true };
}

async function createOAuthUser(
  db: Database,
  opts: { email: string | null; displayName: string | null },
): Promise<UserRow> {
  const settings = JSON.stringify(DEFAULT_SETTINGS);
  const user: UserRow = {
    id: newId(),
    email: opts.email,
    password_hash: null,
    display_name: opts.displayName,
    settings,
    created_at: new Date().toISOString(),
  };
  await db.run(
    "INSERT INTO users (id, email, password_hash, display_name, settings, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [user.id, user.email, user.password_hash, user.display_name, settings, user.created_at],
  );
  return user;
}
