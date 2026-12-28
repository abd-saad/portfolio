/**
 * The public page of one certification. The database stores the issuer's
 * address and the credential's id separately, and a link needs both: the
 * issuer's address alone says nothing about this credential.
 */
export function credentialLink(certification: { credential_url: string | null; credential_id: string | null }): string | null {
  const base = certification.credential_url?.trim().replace(/\/+$/, '');
  const id = certification.credential_id?.trim();
  return base && id ? `${base}/badges/${encodeURIComponent(id)}` : null;
}
