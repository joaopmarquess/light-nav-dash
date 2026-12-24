import { describe, expect, it } from 'vitest';
import { axisInviteDelivery } from '../../supabase/functions/_shared/axisInviteDelivery';

const now = Date.parse('2026-12-24T13:36:00Z');
const pending = { email: 'convidado@example.test', status: 'pending', invite_digest: 'digest-atual', invite_expires_at: '2026-12-24T14:36:00Z' };
describe('envio do convite individual', () => {
  it('usa somente o destinatário cadastrado e o AXIS publicado, com deduplicação por convite', () => {
    expect(axisInviteDelivery(pending, 'token-atual', 'digest-atual', 'invite', now)).toEqual({
      to: 'convidado@example.test', link: 'https://axisbensaude.lovable.app/ativar#token_hash=token-atual&type=invite', idempotencyKey: 'axis-invite-digest-atual',
    });
    expect(axisInviteDelivery(pending, 'token-atual', 'digest-atual', 'recovery', now).link).toContain('&type=recovery');
  });
  it('recusa token antigo ou pertencente a outro usuário', () => {
    expect(() => axisInviteDelivery(pending, 'token-antigo', 'outro-digest', 'invite', now)).toThrow('Convite inválido');
  });
  it.each(['ok', 'blocked'])('não envia convite para cadastro %s nem altera sua situação', status => {
    expect(() => axisInviteDelivery({ ...pending, status }, 'token', 'digest-atual', 'invite', now)).toThrow('Convite inválido');
  });
  it.each([null, '2026-12-24T13:36:00Z', '2026-12-24T12:36:00Z', 'inválida'])('recusa validade ausente ou vencida: %s', invite_expires_at => {
    expect(() => axisInviteDelivery({ ...pending, invite_expires_at }, 'token', 'digest-atual', 'invite', now)).toThrow('Convite inválido');
  });
  it('recusa convite já usado e usuário ausente', () => {
    expect(() => axisInviteDelivery({ ...pending, invite_digest: null }, 'token', 'digest-atual', 'invite', now)).toThrow('Convite inválido');
    expect(() => axisInviteDelivery(null, 'token', 'digest-atual', 'invite', now)).toThrow('Convite inválido');
  });
});