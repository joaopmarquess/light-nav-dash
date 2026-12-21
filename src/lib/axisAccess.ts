export type AxisAccess = { status: string; role: "admin" | "master" | "user"; permissions: string[] };
export const deniedAccess: AxisAccess = { status: "unassigned", role: "user", permissions: [] };
export function canAccess(access: AxisAccess, menu: string): boolean {
  if (access.status !== "ok") return false;
  if (access.role === "admin") return true;
  if (menu === "Configurações") return false;
  return access.role === "master" || access.permissions.includes(menu);
}
/** Pedido de atualização mensal do Bench Vidas: só Administrador ou Máster com acesso ativo. */
export function podeAtualizarBench(access: AxisAccess): boolean {
  return access.status === "ok" && (access.role === "admin" || access.role === "master");
}
/** Fontes dos dados (ícone das telas e do Bench): só Administrador ou Máster com acesso ativo. */
export function podeVerFontes(access: AxisAccess): boolean {
  return access.status === "ok" && (access.role === "admin" || access.role === "master");
}
