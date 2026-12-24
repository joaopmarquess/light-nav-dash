import { describe, expect, it, vi } from "vitest";
import { carregarFavoritosKanban, dataFavoritoKanban, type FavoritoKanban } from "./outlookKanbanFavoritos";

const mocks = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
const c: FavoritoKanban = { id: "a", titulo: "Demanda", prazo: "2026-12-25", concluido_em: null, status: "ideia" };

describe("Favoritos do Kanban na Home", () => {
  it("mostra prazo para pendentes e conclusão registrada para concluídos", () => {
    expect(dataFavoritoKanban(c)).toBe("Prazo de conclusão: 25/12/2026");
    expect(dataFavoritoKanban({ ...c, status: "concluido", concluido_em: "2026-12-24" })).toBe("Concluído em 24/12/2026");
    expect(dataFavoritoKanban({ ...c, prazo: null })).toBe("Prazo de conclusão: não informado");
  });
  it("carrega somente favoritos do dono e continua mesmo com páginas menores que mil", async () => {
    const q = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), range: vi.fn() };
    q.select.mockReturnValue(q); q.eq.mockReturnValue(q); q.order.mockReturnValue(q);
    q.range.mockResolvedValueOnce({ data: [c], error: null }).mockResolvedValueOnce({ data: [{ ...c, id: "b" }], error: null }).mockResolvedValueOnce({ data: [], error: null });
    mocks.from.mockReturnValue(q);
    expect((await carregarFavoritosKanban("dono")).map(x => x.id)).toEqual(["a", "b"]);
    expect(q.select).toHaveBeenCalledWith("id,titulo,prazo,concluido_em,status,link_email");
    expect(q.eq).toHaveBeenCalledWith("criado_por", "dono");
    expect(q.eq).toHaveBeenCalledWith("favorito", true);
    expect(q.range).toHaveBeenNthCalledWith(2, 1, 1000);
  });
});