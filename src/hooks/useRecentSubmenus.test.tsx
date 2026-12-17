import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
const { rpc, read } = vi.hoisted(() => ({ rpc: vi.fn(), read: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "owner" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: read }) }) }) } }));
import { useRecentSubmenus } from "./useRecentSubmenus";
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}>{children}</QueryClientProvider>;
beforeEach(() => { rpc.mockReset().mockResolvedValue({data:["Gantt"],error:null});read.mockReset().mockResolvedValue({data:{destinations:["Gantt"]},error:null}); });
describe("Registro central de Recente", () => {
  it("registra submenus da navegação, incluindo Labs, e não a Home", async () => {
    const { rerender } = renderHook(({ active }) => useRecentSubmenus(active), { initialProps:{active:"Gantt"}, wrapper });
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("axis_record_recent_submenu", {p_destination:"Gantt"}));
    rerender({active:"Home"});
    rerender({active:"Control · Balanço"});
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2));
    expect(rpc).toHaveBeenLastCalledWith("axis_record_recent_submenu", {p_destination:"Control · Balanço"});
  });
  it("não registra navegação sem permissão", async () => {
    const { result } = renderHook(() => useRecentSubmenus("Gantt",false), {wrapper});
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(rpc).not.toHaveBeenCalled();
  });
});
