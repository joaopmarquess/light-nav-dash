/** Fontes de dados de cada tela do AXIS (pedido de 17/12/2026): o mesmo indicador do Bench, com as tabelas `public` usadas. */
export type FonteDados = { origem: string; nome: string; rotulo: string; url?: string };

export const ORIGEM_EXTERNA = "Base externa (Hostinger) · public";
export const ORIGEM_CLOUD = "Lovable Cloud · public";
export const ORIGEM_ARQUIVO = "Arquivos fornecidos";
export const ORIGEM_ANS = "ANS · dados abertos";
export const ORIGEM_PUBLICA = "Fontes públicas";

const ext = (nome: string, rotulo: string): FonteDados => ({ origem: ORIGEM_EXTERNA, nome: `public.${nome}`, rotulo });
const cloud = (nome: string, rotulo: string): FonteDados => ({ origem: ORIGEM_CLOUD, nome: `public.${nome}`, rotulo });
const arq = (nome: string, rotulo: string): FonteDados => ({ origem: ORIGEM_ARQUIVO, nome, rotulo });

const dem = ext("demonstracoes_contabeis_oracle_mv", "Balancete contábil do MV");
const pci = ext("plano_contas_icontabil", "Plano de contas gerencial");
const pcc = ext("plano_contas_contabeis", "Plano de contas contábil");
const cart = ext("view_ecarteira", "Carteira de beneficiários (vigências)");
const ben = ext("beneficiarios", "Cadastro de beneficiários");
const eard = ext("view_eard_mensal", "Receitas e despesas mensais por beneficiário");
const eass = ext("view_eassistencial", "Eventos assistenciais (guias e procedimentos)");
const cr = ext("financeiro_mv_contas_receber", "Contas a receber do MV");
const motivos = ext("motivo_cancelamento_grupo", "Grupos dos motivos de cancelamento");
const vendedores = ext("vendedor_grupo", "Grupos de vendedores");
const orc26 = cloud("orcamento_2026", "Orçamento 2026 aprovado");
const ansContabil: FonteDados = { origem: ORIGEM_ANS, nome: "Demonstrações contábeis trimestrais", rotulo: "Histórico e Sinistralidade Contábil", url: "https://dadosabertos.ans.gov.br/FTP/PDA/demonstracoes_contabeis/" };
const malhas: FonteDados = { origem: ORIGEM_PUBLICA, nome: "Malhas municipais do IBGE (geodata-br)", rotulo: "Contorno de estados e municípios do mapa", url: "https://github.com/tbrugz/geodata-br" };
const processo2518 = arq("2518_assistencial_processo.csv", "Despesas assistenciais do plano 2518");
const uberaba = [cart, arq("inteligencia_uberaba.json", "Operadoras e beneficiários de Uberaba"), arq("inteligencia_unimed_uberaba.json", "Unimed Uberaba"), arq("Tabelas Lancers e cadastros de hospitais e credenciados", "Preços, rede e simulações do estudo"), malhas];
const apb = [eard, cart, ben, arq("menu_sb_sinistralidade.csv e planilha de vidas/preços", "Versão Antigo (CSV)")];
const evolucaoProdutos = [cart, eard, ben];
const despesas2518 = [processo2518];

/** Telas cujo indicador de fontes já fica na própria barra da tela. */
export const FONTES_NA_TELA = new Set(["Control · Bench C", "Carteira · Bench Vidas"]);
/** Telas sem dados próprios (navegação e administração). */
export const TELAS_SEM_FONTE = new Set(["Home", "Laboratory", "Configurações"]);

export const FONTES_DADOS: Record<string, FonteDados[]> = {
  "Control · DRE Gerencial PE": [dem, pci, cart, orc26, ansContabil],
  "Control · Balanço": [dem, pcc, pci],
  "Control · Governança": [dem, cart],
  "Relatório · Controladoria": [dem, pci, cart, orc26],
  "Control · Orçamento Vigente": [orc26, dem, pci],
  "Control · Simulador": [cloud("simulador_simulacoes", "Simulações salvas"), dem, pci],
  "Control · Slides Simulação": [arq("Cenários do Ajuste do Simulador", "Valores fornecidos, guardados no próprio AXIS")],
  "Control · Dashboards": [dem, pci, cart, eard, cr],
  "Control · Contas": [pcc, pci, dem, cloud("plano_contas_historico", "Histórico de alterações do plano de contas")],
  "Financeiro · Inadimplência": [cr, eard, ben],
  "Financeiro · Inadimplência Compara": [cr],
  "Financeiro · Fundos ANS": [cloud("fundos_ans_extratos", "Extratos dos fundos 7, 806 e 807"), cloud("fundos_ans_relatorios", "Relatórios gerados"), arq("Extratos mensais dos fundos", "Arquivos enviados na própria tela")],
  "Carteira · Painel": [ben, cart, eard],
  "Carteira · Área Geográfica": [cart, malhas],
  "Carteira · Evolução Mensal": [cart],
  "Carteira · Movimentação": [cart, ben, motivos],
  "Carteira · Entradas": [cart, motivos, vendedores],
  "Carteira · Saídas": [cart, motivos, vendedores],
  "Carteira · Consulta": [cart, ben],
  "Carteira · Tabelas": [cart],
  "Sinistralidade · Períodos": [eard, ben],
  "Sinistralidade · Evolução Produtos": evolucaoProdutos,
  "Evolução Produtos": evolucaoProdutos,
  "Assistencial · Análise de Despesas Assistenciais": [eass],
  "Estudo APB": apb,
  "Proposta APB": apb,
  "Simular Datas FM": [arq("Sem base de dados", "Cálculo feito na tela com as datas informadas")],
  "Facchini": [cart, eard, ben, cloud("facchini_simulacoes", "Simulações salvas"), cloud("facchini_tabelas", "Tabelas de preços"), cloud("facchini_empresas", "Empresas"), cloud("facchini_historico", "Histórico"), arq("3008.XLS e Estudo_Facchini_F30.xlsx", "Preços do plano 3008 e vidas da Facchini")],
  "Gantt": [cloud("gantts", "Cronogramas salvos na conta")],
  "Assistencial · Imagem Compara": [eass, ben, cloud("assistencial_imagem", "Eventos de imagem da base SB"), cloud("assistencial_imagem_benef", "Beneficiários e cidades da base SB"), arq("imagem.csv", "Lista dos procedimentos de imagem")],
  "Uberaba Timeline": uberaba,
  "Proj. Uberaba · Resultados Comerciais": uberaba,
  "2518 Despesas": despesas2518,
  "2518 Declarações": despesas2518,
  "2518 Prestadores": [processo2518, arq("credenciados_2518.csv", "Credenciados do plano 2518")],
  "2518 Receitas": [arq("2518_receitas.csv", "Receitas do plano 2518"), arq("2518_receitas_v2.csv", "Receitas do plano 2518 (versão 2)")],
};

/** Fontes da tela agrupadas por origem, na ordem em que aparecem. */
export function fontesDaTela(id: string): { origem: string; fontes: FonteDados[] }[] {
  const grupos: { origem: string; fontes: FonteDados[] }[] = [];
  for (const f of FONTES_DADOS[id] ?? []) {
    const g = grupos.find(x => x.origem === f.origem);
    if (g) g.fontes.push(f); else grupos.push({ origem: f.origem, fontes: [f] });
  }
  return grupos;
}
