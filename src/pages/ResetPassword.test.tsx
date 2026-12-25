import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ResetPassword from "./ResetPassword";

const { updateUser } = vi.hoisted(() => ({ updateUser: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: {
  updateUser,
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
} } }));

beforeEach(() => { vi.clearAllMocks(); window.location.hash = "type=recovery"; });
afterEach(() => { cleanup(); window.location.hash = ""; });

function open() { render(<MemoryRouter><ResetPassword /></MemoryRouter>); }
function submit() {
  fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "test-only-password" } });
  fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "test-only-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar senha" }));
}

describe("recuperação de senha", () => {
  it("distingue senha repetida de link inválido sem mostrar sucesso", async () => {
    updateUser.mockResolvedValue({ error: { code: "same_password" } });
    open(); submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("A nova senha é igual à sua senha atual");
    expect(screen.queryByText("Senha alterada! Entrando…")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar senha" })).toBeInTheDocument();
  });
  it("orienta solicitar outro link quando a sessão expirou", async () => {
    updateUser.mockResolvedValue({ error: { code: "session_not_found" } });
    open(); submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Sua sessão de recuperação expirou");
    expect(screen.queryByText("Senha alterada! Entrando…")).not.toBeInTheDocument();
  });
  it("não permite enviar senha com link rejeitado", () => {
    window.location.hash = "error=access_denied&error_code=otp_expired";
    open();
    expect(screen.getByRole("alert")).toHaveTextContent("Este link é inválido, expirou ou já foi utilizado");
    expect(screen.queryByRole("button", { name: "Salvar senha" })).not.toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Voltar à entrada e solicitar novo link" })).toHaveAttribute("href", "/login");
  });
});