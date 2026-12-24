type InviteDelivery = { to: string; link: string };
type SendEmail = (template: string, to: string, data: Record<string, unknown>) => Promise<void>;

/** Use the company transport only after the handler validates the pending invite. */
export async function sendAxisInvite(delivery: InviteDelivery, send: SendEmail): Promise<void> {
  await send("axis-convite", delivery.to, {
    siteName: "AXIS",
    siteUrl: "https://axisbensaude.lovable.app",
    confirmationUrl: delivery.link,
  });
}