import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AvisoAtualizacaoButton } from './AvisoAtualizacaoButton';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/version', () => ({ APP_VERSION: '1.0', BUILD_ID: '261223.0629' }));

beforeEach(() => { invoke.mockReset(); });

function revisar() {
  render(<AvisoAtualizacaoButton ativos={3} />);
  fireEvent.click(screen.getByRole('button', { name: 'Avisar atualização' }));
  expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.0 · build 261223.0629');
  expect(screen.getByLabelText('Identificação da atualização')).toHaveAttribute('readonly');
  fireEvent.change(screen.getByLabelText('O que mudou (uma novidade por linha)'), { target: { value: 'Texto conferido pelo Dênis' } });
  fireEvent.click(screen.getByRole('button', { name: 'Revisar comunicado' }));
}

describe('janela de comunicado', () => {
  it('não envia ao abrir nem ao revisar e usa exatamente o texto conferido', async () => {
    invoke.mockResolvedValue({ data: { enviados: 3, total: 3, falhas: 0 }, error: null });
    revisar();
    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByText(/Nenhuma notificação push será enviada/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar comunicado por e-mail' }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith('avisar-atualizacao', { body: { novidades: 'Atualização do AXIS · v1.0 · build 261223.0629\n\nTexto conferido pelo Dênis' } }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Avisar atualização' }));
    expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.0 · build 261223.0629');
  });
  it.each([{ enviados: 0, total: 3, falhas: 3 }, { enviados: 1, total: 3, falhas: 2 }])('preserva o texto após envio incompleto: %j', async data => {
    invoke.mockResolvedValue({ data, error: null });
    revisar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar comunicado por e-mail' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/preservado/));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao texto' }));
    expect(screen.getByLabelText('O que mudou (uma novidade por linha)')).toHaveValue('Texto conferido pelo Dênis');
    expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.0 · build 261223.0629');
  });
  it('não permite enviar sem selecionar e-mail e mostra push indisponível', () => {
    render(<AvisoAtualizacaoButton ativos={3} />);
    fireEvent.click(screen.getByRole('button', { name: 'Avisar atualização' }));
    expect(screen.getByRole('checkbox', { name: 'Push — ainda não configurado' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'E-mail' }));
    expect(screen.getByRole('button', { name: 'Revisar comunicado' })).toBeDisabled();
  });
});