import type { CFile } from "./benchC";

export type NoBenchBalanco = { codigo: string; nome: string; saldos: Record<number, number>; filhos: NoBenchBalanco[] };
const arredondar = (n: number) => Math.round(n * 100) / 100;

/** Posições 9D por OPS/trimestre; sintéticas dão nomes, nunca saldos adicionais. */
export function montarBenchBalanco(files: Record<string, CFile>[], reg: string): NoBenchBalanco[] {
  const nomes: Record<string, string> = {};
  const linhas: [number, number, number][] = [];
  for (const file of files) {
    Object.assign(nomes, file[reg]?.bn ?? {});
    linhas.push(...(file[reg]?.b ?? []));
  }
  const raizes: NoBenchBalanco[] = [];
  const nos = new Map<string, NoBenchBalanco>();
  for (const [conta, trimestre, saldo] of linhas) {
    const codigo = String(conta);
    if (!/^[12]\d{8}$/.test(codigo)) continue;
    let pai: NoBenchBalanco | undefined;
    const caminho = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => codigo.slice(0, d)).filter(c => c.length <= 2 || c === codigo || !!nomes[c]);
    for (const c of caminho) {
      let no = nos.get(c);
      if (!no) {
        no = { codigo: c, nome: nomes[c] || (c === "1" ? "Ativo" : c === "2" ? "Passivo + Patrimônio Líquido" : "Nome não disponível"), saldos: {}, filhos: [] };
        nos.set(c, no);
        if (pai) pai.filhos.push(no); else raizes.push(no);
      }
      no.saldos[trimestre] = arredondar((no.saldos[trimestre] ?? 0) + saldo);
      pai = no;
    }
  }
  const ordenar = (ns: NoBenchBalanco[]) => { ns.sort((a, b) => a.codigo.localeCompare(b.codigo)); ns.forEach(n => ordenar(n.filhos)); };
  ordenar(raizes);
  return raizes;
}

export function resumoBenchBalanco(raizes: NoBenchBalanco[], trimestre: number) {
  const ativo = raizes.find(n => n.codigo === "1")?.saldos[trimestre] ?? null;
  const passivoPL = raizes.find(n => n.codigo === "2")?.saldos[trimestre] ?? null;
  return { ativo, passivoPL, diferenca: ativo === null || passivoPL === null ? null : arredondar(ativo - passivoPL) };
}