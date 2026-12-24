type PendingInvite = {
  email: string;
  status: string;
  invite_digest: string | null;
  invite_expires_at: string | null;
};

/** Only the current, unexpired invite can be sent to its stored recipient. */
export function axisInviteDelivery(record: PendingInvite | null, token: string, digest: string, type: "invite" | "recovery", now = Date.now()) {
  if (!record || record.status !== "pending" || !record.email
    || !record.invite_digest || record.invite_digest !== digest
    || !record.invite_expires_at || !Number.isFinite(Date.parse(record.invite_expires_at))
    || Date.parse(record.invite_expires_at) <= now) {
    throw new Error("Convite inválido, expirado ou já utilizado. Gere um novo link.");
  }
  return {
    to: record.email,
    link: `https://axisbensaude.lovable.app/ativar#token_hash=${encodeURIComponent(token)}&type=${type}`,
    idempotencyKey: `axis-invite-${digest}`,
  };
}