import { hostinger } from "./hostingerClient";
import { PROCEDIMENTOS_IMAGEM } from "./procedimentosImagemCodigos";
import { linhasImagem, periodoImagem, TAMANHO_PAGINA_IMAGEM, type CadastroImagem, type MovimentoImagem } from "./procedimentosImagem";
import { acumuladorAgrupamentoImagem } from "./procedimentosImagemAgrupamento";

export async function ultimaBaseImagem(signal: AbortSignal) {
  const { data, error } = await hostinger.from("assistencial").select("bscmp")
    .not("bscmp", "is", null).order("bscmp", { ascending: false, nullsFirst: false }).limit(1).abortSignal(signal);
  if (error) throw error;
  return data?.[0]?.bscmp ? Number(data[0].bscmp) : null;
}

export async function carregarPaginaImagem(de: string, ate: string, pagina: number, signal: AbortSignal, tamanho = TAMANHO_PAGINA_IMAGEM, aposId?: number) {
  const { inicio, fim } = periodoImagem(de, ate);
  const movimentos: MovimentoImagem[] = [];
  const offset = pagina * tamanho;
  // Request one extra row to expose Next without counting millions of events.
  while (movimentos.length < tamanho + 1) {
    signal.throwIfAborted();
    let consulta = hostinger.from("assistencial")
      .select("ideAssist,bscmp,cdregusr,nmcli,dsmunben,cdcrdexe,dscrdexe,cdcrdsol,dscrdsol,nrgui,dtexe,cdamb,dsamb,vrevt")
      .gte("bscmp", inicio).lte("bscmp", fim).in("cdamb", [...PROCEDIMENTOS_IMAGEM]);
    if (aposId !== undefined) consulta = consulta.gt("ideAssist", aposId);
    const { data, error } = await consulta.order("ideAssist").range(offset + movimentos.length, offset + tamanho).abortSignal(signal);
    if (error) throw error;
    const lote = (data ?? []) as MovimentoImagem[];
    if (!lote.length) break;
    movimentos.push(...lote);
  }
  const exibidos = movimentos.slice(0, tamanho);
  const ids = [...new Set(exibidos.map(r => r.cdregusr).filter(id => id !== null))];
  const cadastros: CadastroImagem[] = [];
  if (ids.length) {
    let offsetCadastro = 0;
    while (true) {
      const { data, error } = await hostinger.from("carteira_beneficiario")
        .select("CDREGUSR,NOME_BENEFICIARIO,NASCIMENTO,CIDADE_OFICIAL").in("CDREGUSR", ids)
        .order("CDREGUSR").order("NOME_BENEFICIARIO").order("NASCIMENTO").order("CIDADE_OFICIAL")
        .range(offsetCadastro, offsetCadastro + 999).abortSignal(signal);
      if (error) throw error;
      const lote = (data ?? []) as CadastroImagem[];
      if (!lote.length) break;
      cadastros.push(...lote); offsetCadastro += lote.length;
    }
  }
  return { linhas: linhasImagem(exibidos, cadastros, de, ate), proxima: movimentos.length > tamanho, ultimoId: exibidos.at(-1)?.ideAssist };
}

export async function carregarAgrupamentoImagem(de: string, ate: string, signal: AbortSignal, progresso: (eventos: number) => void) {
  const acumulador = acumuladorAgrupamentoImagem();
  periodoImagem(de, ate);
  const meses: string[] = [];
  for (let mes = de; mes <= ate;) {
    meses.push(mes);
    const [ano, numero] = mes.split("-").map(Number);
    mes = numero === 12 ? `${ano + 1}-01` : `${ano}-${String(numero + 1).padStart(2, "0")}`;
  }
  let indice = 0, eventos = 0, falhou = false;
  async function trabalhador() {
    while (indice < meses.length && !falhou) {
      const mes = meses[indice++];
      let aposId: number | undefined;
      while (!falhou) {
        signal.throwIfAborted();
        const lote = await carregarPaginaImagem(mes, mes, 0, signal, 500, aposId);
        acumulador.adicionar(lote.linhas); eventos += lote.linhas.length; progresso(eventos);
        if (!lote.proxima) break;
        if (lote.ultimoId === undefined || (aposId !== undefined && lote.ultimoId <= aposId)) throw new Error("Não foi possível avançar na leitura dos eventos.");
        aposId = lote.ultimoId;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, meses.length) }, () => trabalhador().catch(e => { falhou = true; throw e; })));
  return acumulador.resultado();
}