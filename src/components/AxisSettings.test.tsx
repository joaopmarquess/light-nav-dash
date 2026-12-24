import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AxisSettings from './AxisSettings';

const { invoke, rpc, success } = vi.hoisted(() => ({ invoke: vi.fn(), rpc: vi.fn(), success: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke }, rpc, auth: { getUser: async () => ({ data: { user: { id: 'admin' } } }) } } }));
vi.mock('@/hooks/useAxisAccess', () => ({ useAxisAccess: () => ({ can: () => true }) }));
vi.mock('@/components/AvisoAtualizacaoButton', () => ({ AvisoAtualizacaoButton: () => null }));
vi.mock('sonner', () => ({ toast: { success, error: vi.fn() } }));
const id = '33333333-3333-4333-8333-333333333333';
let sendResult: unknown;
beforeEach(() => {
  invoke.mockReset(); rpc.mockReset(); success.mockReset();
  rpc.mockResolvedValue({ data: [], error: null });
  sendResult = { data: { ok: true, sent: true }, error: null };
  invoke.mockImplementation(async (_name, { body }) => {
    if (body.action === 'list') return { data: { users: [] }, error: null };
    if (body.action === 'invite') return { data: { user_id: id, link: 'https://axisbensaude.lovable.app/ativar#token_hash=token-simulado&type=invite', expires_at: '2026-12-24T14:36:00Z' }, error: null };
    if (body.action === 'send_invite') return sendResult;
  });
});
async function convite() {
  render(<AxisSettings />);
  fireEvent.click(screen.getByRole('button', { name: /^Cadastrar usuário$/ }));
  fireEvent.change(screen.getByLabelText('Nome', { exact: true }), { target: { value: 'Convidado de teste' } });
  fireEvent.change(screen.getByLabelText('E-mail', { exact: true }), { target: { value: 'convidado@example.test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cadastrar e gerar link' }));
  await screen.findByRole('button', { name: 'Enviar convite por e-mail' });
}
describe('cadastro de usuários — convite por e-mail', () => {
  it('só envia após clique explícito e confirma sem concluir o cadastro', async () => {
    await convite();
    expect(invoke.mock.calls.filter(([, options]) => options.body.action === 'send_invite')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar convite por e-mail' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('cadastro continuará pendente'));
    expect(invoke).toHaveBeenCalledWith('axis-admin', { body: { action: 'send_invite', user_id: id, token: 'token-simulado', type: 'invite' } });
    expect(screen.getByRole('button', { name: 'Convite enviado' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeEnabled();
  });
  it('mostra falha sem alegar envio e mantém o link manual', async () => {
    sendResult = { data: { error: 'Não foi possível enviar. Confira a configuração de e-mail.' }, error: null };
    await convite();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar convite por e-mail' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível enviar'));
    expect(screen.getByRole('button', { name: 'Enviar convite por e-mail' })).toBeEnabled();
    expect(screen.getByLabelText('Link de cadastro')).toHaveValue('https://axisbensaude.lovable.app/ativar#token_hash=token-simulado&type=invite');
    expect(success).not.toHaveBeenCalledWith('Convite enviado por e-mail.');
  });
});