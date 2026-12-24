import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AvisoAtualizacaoButton } from './AvisoAtualizacaoButton';

const { invoke, buscar } = vi.hoisted(() => ({ invoke: vi.fn(), buscar: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/axisRelease', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/axisRelease')>(), buscarAxisRelease: buscar }));

beforeEach(() => { invoke.mockReset(); buscar.mockReset(); buscar.mockResolvedValue({ version: '1.0', build: '261223.0629', updates: ['Criar app Sprints'] }); });

function janela() {
  render(<QueryClientProvider client={new QueryClient()}><AvisoAtualizacaoButton ativos={3} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Avisar atualização' }));
}
async function carregada() {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Revisar comunicado' })).toBeEnabled());
}

async function revisar() {
  janela();
  await carregada();
  expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.0 · build 261223.0629');
  expect(screen.getByLabelText('Identificação da atualização')).toHaveAttribute('readonly');
  fireEvent.change(screen.getByLabelText('O que mudou (uma novidade por linha)'), { target: { value: 'Texto conferido pelo Dênis' } });
  fireEvent.click(screen.getByRole('button', { name: 'Revisar comunicado' }));
}

describe('janela de comunicado', () => {
  it('busca a versão recente e gera sugestão das atualizações, inclusive após reabrir', async () => {
    janela();
    await carregada();
    expect(screen.getByLabelText('O que mudou (uma novidade por linha)')).toHaveValue('• Criado app Sprints');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    buscar.mockResolvedValue({ version: '1.1', build: '261224.0729', updates: ['Ajustar modo celular'] });
    fireEvent.click(screen.getByRole('button', { name: 'Avisar atualização' }));
    await waitFor(() => expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.1 · build 261224.0729'));
    expect(screen.getByLabelText('O que mudou (uma novidade por linha)')).toHaveValue('• Ajustar modo celular');
    expect(invoke).not.toHaveBeenCalled();
  });
  it('mostra pequenos ajustes sem inventar destaque de celular e preserva a revisão sem enviar', async () => {
    buscar.mockResolvedValue({ version: '1.0', build: '261224.1056', updates: ['Criar app Sprints', 'Reposicionar botão no celular', 'Trocar cores'] });
    janela();
    await carregada();
    expect(screen.getByLabelText('O que mudou (uma novidade por linha)')).toHaveValue('• Criado app Sprints\n• pequenos ajustes');
    fireEvent.click(screen.getByRole('button', { name: 'Revisar comunicado' }));
    expect(screen.getByText(/Atualização do AXIS · v1.0 · build 261224.1056/)).toHaveTextContent('pequenos ajustes');
    expect(invoke).not.toHaveBeenCalled();
  });
  it('bloqueia envio quando não consegue conferir a versão e permite tentar novamente', async () => {
    buscar.mockRejectedValue(new Error('Não foi possível buscar a versão recente.'));
    janela();
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível buscar'));
    expect(screen.getByRole('button', { name: 'Revisar comunicado' })).toBeDisabled();
    buscar.mockResolvedValue({ version: '1.0', build: '261224.0729', updates: ['Ajustar memória de cálculo'] });
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await carregada();
  });
  it('não envia ao abrir nem ao revisar e usa exatamente o texto conferido', async () => {
    invoke.mockResolvedValue({ data: { enviados: 3, total: 3, falhas: 0 }, error: null });
    await revisar();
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
    await revisar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar comunicado por e-mail' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/preservado/));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao texto' }));
    expect(screen.getByLabelText('O que mudou (uma novidade por linha)')).toHaveValue('Texto conferido pelo Dênis');
    expect(screen.getByLabelText('Identificação da atualização')).toHaveValue('v1.0 · build 261223.0629');
  });
  it('não permite enviar sem selecionar e-mail e mostra push indisponível', async () => {
    janela();
    await carregada();
    expect(screen.getByRole('checkbox', { name: 'Push — ainda não configurado' })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'E-mail' }));
    expect(screen.getByRole('button', { name: 'Revisar comunicado' })).toBeDisabled();
  });
});