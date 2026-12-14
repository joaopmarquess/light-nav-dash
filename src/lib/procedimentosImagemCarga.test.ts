import { beforeEach, describe, expect, it, vi } from "vitest";
import { carregarAgrupamentoImagem } from "./procedimentosImagemCarga";

// jsdom's AbortSignal predates the browser method used by the live loader.
function controle() {
  const controller = new AbortController();
  controller.signal.throwIfAborted = () => { if (controller.signal.aborted) throw controller.signal.reason ?? new Error("Abortado"); };
  return controller;
}

const estado = vi.hoisted(() => ({ failAt: -1, cap: 137, requests: [] as number[], total: 601 }));
vi.mock("./hostingerClient", () => ({ hostinger: { from: (table: string) => {
  let inicio = 0, fim = 0, aposId = 0, competencia = 202510;
  const chain = {
    select: () => chain, gte: (_coluna: string, valor: number) => { competencia = valor; return chain; }, lte: () => chain, in: () => chain, order: () => chain,
    gt: (_coluna: string, id: number) => { aposId = id; return chain; },
    range: (a: number, b: number) => { inicio = a; fim = b; return chain; },
    abortSignal: async () => {
      if (table !== "assistencial") return { data: [], error: null };
      const absoluto = inicio + aposId;
      estado.requests.push(absoluto);
      if (absoluto === estado.failAt) return { data: null, error: new Error("Falha na fonte") };
      return { data: Array.from({ length: Math.max(0, Math.min(estado.cap, fim - inicio + 1, estado.total - absoluto)) }, (_, i) => ({
        ideAssist: absoluto + i + 1, bscmp: competencia, cdregusr: 1, nmcli: "Beneficiário", dsmunben: "Cidade B",
        cdcrdexe: 316, dscrdexe: "Executor", cdcrdsol: 68533, dscrdsol: "Solicitante", nrgui: 1,
        dtexe: "2025-10-01", cdamb: 40901475, dsamb: "Doppler", vrevt: 1.25,
      })), error: null };
    },
  };
  return chain;
} } }));

describe("Carga completa do agrupamento", () => {
  beforeEach(() => { estado.requests = []; estado.failAt = -1; });
  it("continua páginas curtas da fonte até completar todo o período sem duplicar a linha de Próxima", async () => {
    const progresso: number[] = [];
    const r = await carregarAgrupamentoImagem("2025-10", "2025-10", controle().signal, n => progresso.push(n));
    expect(r.eventos).toBe(601); expect(r.total).toBe(751.25);
    expect(progresso).toEqual([500, 601]);
    expect(estado.requests).toContain(500); expect(estado.requests.at(-1)).toBe(601);
    expect(r.grupos[0].filhos[0].filhos[0].filhos[0].valor).toBe(751.25);
  });
  it("não retorna resultado parcial quando a segunda página falha", async () => {
    estado.failAt = 500;
    await expect(carregarAgrupamentoImagem("2025-10", "2025-10", controle().signal, () => {})).rejects.toThrow("Falha na fonte");
  });
  it("soma meses independentes sem omitir dezembro nem a virada de ano", async () => {
    const r = await carregarAgrupamentoImagem("2025-12", "2026-02", controle().signal, () => {});
    expect(r.eventos).toBe(1803); expect(r.total).toBe(2253.75);
  });
  it("respeita cancelamento antes de iniciar consultas", async () => {
    const controller = controle(); controller.abort();
    await expect(carregarAgrupamentoImagem("2025-10", "2026-09", controller.signal, () => {})).rejects.toThrow();
    expect(estado.requests).toEqual([]);
  });
});