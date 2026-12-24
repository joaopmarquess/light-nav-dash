import { describe, expect, it, vi } from 'vitest';
import { sendAxisInvite } from '../../supabase/functions/axis-admin/send-invite';

const delivery = { to: 'convidado@example.test', link: 'https://axisbensaude.lovable.app/ativar#token_hash=token-teste&type=invite' };

describe('convite pelo e-mail corporativo', () => {
  it('envia apenas o convite ao destinatário validado, com o link individual', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    await sendAxisInvite(delivery, send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('axis-convite', delivery.to, {
      siteName: 'AXIS', siteUrl: 'https://axisbensaude.lovable.app', confirmationUrl: delivery.link,
    });
  });
  it('só termina com sucesso após o serviço aceitar o envio', async () => {
    let accepted: () => void;
    const send = vi.fn(() => new Promise<void>(resolve => { accepted = resolve; }));
    let done = false;
    const pending = sendAxisInvite(delivery, send).then(() => { done = true; });
    await Promise.resolve();
    expect(done).toBe(false);
    accepted!();
    await pending;
    expect(done).toBe(true);
  });
  it('propaga a falha sem recorrer ao domínio pendente nem alegar envio', async () => {
    const send = vi.fn().mockRejectedValue(new Error('SMTP indisponível'));
    await expect(sendAxisInvite(delivery, send)).rejects.toThrow('SMTP indisponível');
    expect(send).toHaveBeenCalledTimes(1);
  });
});