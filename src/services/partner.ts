import { syncNow } from './cloudSync';
import { friendlyError, supabase } from './supabase';

export type Partner = { name: string | null; connectedAt: string };
export type PartnerMatch = { nameId: string; matchedAt: string };

function client() {
  if (!supabase) throw new Error('Accounts aren’t available in this version.');
  return supabase;
}

/** Your partner, or null when you aren't connected. */
export async function getPartner(): Promise<Partner | null> {
  const { data, error } = await client().rpc('my_partner');
  if (error) throw new Error(friendlyError(error));
  const row = (Array.isArray(data) ? data[0] : data) as { partner_name: string | null; connected_at: string } | undefined;
  return row ? { name: row.partner_name, connectedAt: row.connected_at } : null;
}

/** Your unused invite code (the same one until it's used or nearly expired). */
export async function getInviteCode(): Promise<{ code: string; expiresAt: string }> {
  const { data, error } = await client().rpc('get_or_create_partner_invite');
  if (error) throw new Error(friendlyError(error));
  const row = (Array.isArray(data) ? data[0] : data) as { code: string; expires_at: string } | undefined;
  if (!row) throw new Error('Couldn’t make an invite code. Please try again.');
  return { code: row.code, expiresAt: row.expires_at };
}

export async function joinPartner(code: string): Promise<void> {
  const { error } = await client().rpc('accept_partner_invite', { p_code: code });
  if (error) throw new Error(friendlyError(error, 'Couldn’t connect. Please try again.'));
}

export async function disconnectPartner(): Promise<void> {
  const { error } = await client().rpc('end_partnership');
  if (error) throw new Error(friendlyError(error));
}

/** Names you both liked, newest first. Your own latest swipes are uploaded first. */
export async function getMatches(): Promise<PartnerMatch[]> {
  await syncNow();
  const { data, error } = await client().rpc('partner_matches');
  if (error) throw new Error(friendlyError(error));
  return ((data ?? []) as { name_id: string; matched_at: string }[]).map((r) => ({ nameId: r.name_id, matchedAt: r.matched_at }));
}

/** The link people tap to join. Opens the website, which works on any phone. */
export function inviteLink(code: string): string {
  return `https://nestofnames.com/join/${code}`;
}

/** Invite text without the link (the share sheet adds the link). */
export function inviteMessage(code: string, fromName: string): string {
  const name = fromName.trim();
  const opener = name
    ? `${name} invited you to pick baby names together on Nest of Names.`
    : 'You’re invited to pick baby names together on Nest of Names.';
  return `${opener} Use code ${code} in the Together tab, or open this link:`;
}
