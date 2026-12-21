"""Bench Vidas Mensal, acrescimo de UM mes (python import_ans_mensal_mes.py AAAAMM [--aplicar]).
Baixa so os arquivos UF do mes pedido, confere os totais contra a fonte, acrescenta os valores novos
ao FIM dos dicionarios publicados (indices estaveis), soma as linhas do mes aos arquivos ja publicados
de cada operadora (sem refazer meses anteriores) e reenvia so os arquivos alterados. Retomavel.
Tudo fica em /tmp/ans-mes/AAAAMM; --aplicar copia catalogo, indice, manifesto e estado para o projeto."""
import concurrent.futures, hashlib, json, re, shutil, subprocess, sys, time, zipfile
from pathlib import Path
import pandas as pd, pyarrow as pa, pyarrow.csv as pacsv, pyarrow.compute as pc, pyarrow.parquet as pq
import requests

MES = sys.argv[1]; assert re.fullmatch(r"20\d{2}(0[1-9]|1[0-2])", MES), MES
ANO = MES[:4]
RAIZ = Path(__file__).resolve().parents[2]
DEST = RAIZ / "src/data/benchVidas/mensal"
ESTADO = RAIZ / "scripts/bench-vidas/estado" / f"mensal-{MES}-enviados.json"
BASE = "https://dadosabertos.ans.gov.br/FTP/PDA/informacoes_consolidadas_de_beneficiarios-024/"
CDN = "https://axisbensaude.lovable.app/__l5e/assets-v1/"
WORK = Path("/tmp/ans-mes") / MES; RAW = WORK / "raw"; PAR = WORK / "parcial"; ENV = WORK / "envio"; FINAL = WORK / "final"
FEITOS = WORK / "enviados.json"; LIMITE = 1_500_000
NI = "Não informado"
Q = ["QT_BENEFICIARIO_ATIVO", "QT_BENEFICIARIO_ADERIDO", "QT_BENEFICIARIO_CANCELADO"]; QS = [f"{q}_sum" for q in Q]
TXT = ["ID_CMPT_MOVEL", "CD_OPERADORA", "NM_RAZAO_SOCIAL", "MODALIDADE_OPERADORA", "SG_UF", "CD_MUNICIPIO", "NM_MUNICIPIO", "TP_SEXO", "DE_FAIXA_ETARIA", "DE_FAIXA_ETARIA_REAJ", "CD_PLANO", "TP_VIGENCIA_PLANO", "DE_CONTRATACAO_PLANO", "DE_SEGMENTACAO_PLANO", "DE_ABRG_GEOGRAFICA_PLANO", "COBERTURA_ASSIST_PLAN", "TIPO_VINCULO"]
CUBOS = {"A": ["SG_UF", "TP_SEXO", "DE_FAIXA_ETARIA", "DE_FAIXA_ETARIA_REAJ", "TP_VIGENCIA_PLANO", "DE_CONTRATACAO_PLANO", "DE_SEGMENTACAO_PLANO", "DE_ABRG_GEOGRAFICA_PLANO", "COBERTURA_ASSIST_PLAN", "TIPO_VINCULO"],
         "M": ["CD_MUNICIPIO", "DE_CONTRATACAO_PLANO", "COBERTURA_ASSIST_PLAN", "TIPO_VINCULO"],
         "P": ["CD_PLANO", "DE_CONTRATACAO_PLANO", "DE_SEGMENTACAO_PLANO", "DE_ABRG_GEOGRAFICA_PLANO", "COBERTURA_ASSIST_PLAN", "TP_VIGENCIA_PLANO"], "T": []}
CAMPO = {"SG_UF": "uf", "TP_SEXO": "sexo", "DE_FAIXA_ETARIA": "faixa", "DE_FAIXA_ETARIA_REAJ": "faixaReaj", "TP_VIGENCIA_PLANO": "vigencia", "DE_CONTRATACAO_PLANO": "contratacao", "DE_SEGMENTACAO_PLANO": "segmentacao", "DE_ABRG_GEOGRAFICA_PLANO": "abrangencia", "COBERTURA_ASSIST_PLAN": "cobertura", "TIPO_VINCULO": "vinculo", "CD_PLANO": "plano"}

def limpa(s): return s.fillna("").astype(str).str.strip().replace("", NI)

# ---------- etapa 1: download e cubos parciais por UF ----------
def baixar(f):
    meta_path = PAR / f"{f[12:14]}.json"
    if meta_path.exists(): return json.loads(meta_path.read_text())
    p = RAW / f
    for tentativa in range(5):
        try: subprocess.run(["curl", "-sS", "--fail", "--max-time", "900", "-o", str(p), BASE + MES + "/" + f], check=True); break
        except subprocess.CalledProcessError:
            if tentativa == 4: raise
            time.sleep(10 * (tentativa + 1))
    sha = hashlib.sha256(p.read_bytes()).hexdigest()
    with zipfile.ZipFile(p) as z:
        nomes = [n for n in z.namelist() if n.lower().endswith(".csv")]; assert len(nomes) == 1, (f, z.namelist())
        with z.open(nomes[0]) as fh:
            t = pacsv.read_csv(fh, parse_options=pacsv.ParseOptions(delimiter=";"), convert_options=pacsv.ConvertOptions(
                include_columns=TXT + Q, column_types={**{c: pa.string() for c in TXT}, **{c: pa.int64() for c in Q}}, strings_can_be_null=False))
    comp = pc.unique(t["ID_CMPT_MOVEL"]).to_pylist(); assert comp == [f"{MES[:4]}-{MES[4:]}"], (f, comp)
    for q in Q: t = t.set_column(t.schema.get_field_index(q), q, pc.fill_null(t[q], 0))
    fonte = [pc.sum(t[q]).as_py() or 0 for q in Q]
    for nome, cols in CUBOS.items():
        g = t.group_by(["CD_OPERADORA", *cols]).aggregate([(q, "sum") for q in Q])
        assert [pc.sum(g[c]).as_py() or 0 for c in QS] == fonte, (f, nome)
        pq.write_table(g, PAR / f"{f[12:14]}_{nome}.parquet")
    ops = t.group_by(["CD_OPERADORA", "NM_RAZAO_SOCIAL", "MODALIDADE_OPERADORA"]).aggregate([]).to_pylist()
    muns = t.group_by(["CD_MUNICIPIO", "NM_MUNICIPIO", "SG_UF"]).aggregate([]).to_pylist()
    meta = {"arquivo": f, "competencia": MES, "sha256": sha, "linhas_fonte": t.num_rows, "ativos": fonte[0], "aderidos": fonte[1], "cancelados": fonte[2], "operadoras": ops, "municipios": muns}
    meta_path.write_text(json.dumps(meta, ensure_ascii=False)); p.unlink()
    return meta

# ---------- etapa 2: dicionarios (so acrescimos no fim) e linhas do mes por operadora ----------
def estender_catalogo(cat, metas, partes):
    novos = {}
    for m in metas:
        for o in m["operadoras"]: novos[o["CD_OPERADORA"]] = {"reg": o["CD_OPERADORA"], "razaoSocial": o["NM_RAZAO_SOCIAL"].strip(), "modalidade": o["MODALIDADE_OPERADORA"].strip()}
    ops = {o["reg"]: o for o in cat["operadoras"]}; ops.update(novos)
    cat["operadoras"] = sorted(ops.values(), key=lambda o: o["reg"])
    conhecidos = {x[0] for x in cat["municipios"]}; extra = {}
    for m in metas:
        for x in m["municipios"]:
            cod = x["CD_MUNICIPIO"].strip() or NI
            if cod not in conhecidos: extra[cod] = [cod, x["NM_MUNICIPIO"].strip() or NI, x["SG_UF"].strip() if x["CD_MUNICIPIO"].strip() else NI]
    cat["municipios"] += [extra[c] for c in sorted(extra)]
    acrescimos = {"municipios": len(extra)}
    for cubo, df in partes.items():
        for c in CUBOS[cubo]:
            if c == "CD_MUNICIPIO": continue
            lista = cat["valores"][CAMPO[c]]; tem = set(lista)
            falta = sorted(set(limpa(df[c]).unique()) - tem)
            lista += falta; acrescimos[CAMPO[c]] = acrescimos.get(CAMPO[c], 0) + len(falta)
    if MES not in cat["competencias"]: cat["competencias"].append(MES)
    cat["competencias"].sort(); cat["inicio"] = cat["competencias"][0]; cat["fim"] = cat["competencias"][-1]
    return acrescimos

def linhas_do_mes(cat, partes, tot):
    idx = {c: {v: i for i, v in enumerate(vs)} for c, vs in cat["valores"].items()}
    midx = {x[0]: i for i, x in enumerate(cat["municipios"])}
    saida = {}
    for cubo in "AMP":
        cols = CUBOS[cubo]; df = partes[cubo].copy()
        for c in cols:
            v = limpa(df[c]); df[c] = v.map(midx) if c == "CD_MUNICIPIO" else v.map(idx[CAMPO[c]])
            assert df[c].notna().all(), (cubo, c, "valor fora do catalogo")
        df = df.groupby(["CD_OPERADORA", *cols], as_index=False)[QS].sum()
        conf = df.groupby("CD_OPERADORA")[QS].sum()
        assert len(conf) == len(tot) and conf.sort_index().equals(tot.sort_index()), (cubo, "total por operadora difere da fonte")
        df.insert(1, "comp", int(MES))
        for reg, g in df.sort_values(["CD_OPERADORA", *cols]).groupby("CD_OPERADORA", sort=False):
            saida.setdefault(reg, {})[cubo] = g[["comp", *cols, *QS]].astype("int64").values.tolist()
    return saida

# ---------- etapa 3: somar aos arquivos publicados e reenviar ----------
def obter(aid, nome):
    for tentativa in range(5):
        try:
            r = requests.get(f"{CDN}{aid}/{nome}", timeout=120); r.raise_for_status(); return r.json()
        except Exception:
            if tentativa == 4: raise
            time.sleep(3 * (tentativa + 1))

def sem_mes(linhas): return [l for l in linhas if l[0] != int(MES)]

def preparar(t):
    """Devolve [(chave do indice, nome, arquivo)] ja com o mes somado; nunca altera meses anteriores."""
    reg, cubo, fonte, novas = t
    unico = f"bench-vidas-mensal-{reg}-{cubo}.json"; anual = f"bench-vidas-mensal-{reg}-{ANO}-{cubo}.json"
    if fonte is None or isinstance(fonte, str):
        atual = obter(fonte, unico) if fonte else {}
        antes = {a: len(v) for a, v in atual.items() if a != ANO}
        atual[ANO] = sem_mes(atual.get(ANO, [])) + novas
        assert {a: len(v) for a, v in atual.items() if a != ANO} == antes
        alvo = ENV / unico; alvo.write_text(json.dumps(dict(sorted(atual.items())), separators=(",", ":")))
        return reg, cubo, None, unico, alvo
    linhas = sem_mes(obter(fonte[ANO], anual)) if ANO in fonte else []
    assert all(l[0] < int(MES) for l in linhas), (reg, cubo, "ha mes posterior publicado")
    alvo = ENV / anual; alvo.write_text(json.dumps(linhas + novas, separators=(",", ":")))
    return reg, cubo, ANO, anual, alvo

def enviar(t):
    reg, cubo, ano, nome, alvo = t
    for tentativa in range(4):
        r = subprocess.run(["lovable-assets", "create", "--file", str(alvo), "--filename", nome, "--content-type", "application/json", "--cache-control", "public, max-age=31536000, immutable"], capture_output=True, text=True)
        if not r.returncode: return reg, cubo, ano, nome, json.loads(r.stdout)["asset_id"]
        time.sleep(5 * (tentativa + 1))
    return reg, cubo, ano, nome, None

def main():
    for p in (RAW, PAR, ENV, FINAL): p.mkdir(parents=True, exist_ok=True)
    cat = json.loads((DEST / "catalogo.json").read_text()); indice = json.loads((DEST / "indice.json").read_text())
    manifesto = json.loads((DEST / "manifesto.json").read_text())
    assert MES > max(c for c in cat["competencias"] if c != MES), "o mes pedido precisa ser posterior aos ja publicados"
    arquivos = sorted(set(re.findall(r'href="(pda-024-icb-[A-Z]{2}-\d{4}_\d{2}\.zip)"', requests.get(BASE + MES + "/", timeout=60).text)))
    assert len(arquivos) == 28, (len(arquivos), "a ANS ainda nao publicou todos os arquivos do mes")
    print("ETAPA 1 download", len(arquivos), flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=6, mp_context=__import__("multiprocessing").get_context("forkserver")) as pool:
        metas = list(pool.map(baixar, arquivos))
    fonte = [sum(m[k] for m in metas) for k in ("ativos", "aderidos", "cancelados")]
    print("fonte", MES, dict(zip(("ativos", "aderidos", "cancelados"), fonte)), "linhas", sum(m["linhas_fonte"] for m in metas), flush=True)
    partes = {c: pd.concat([pd.read_parquet(PAR / f"{f[12:14]}_{c}.parquet") for f in arquivos], ignore_index=True) for c in "AMPT"}
    tot = partes["T"].groupby("CD_OPERADORA")[QS].sum()
    assert [int(tot[c].sum()) for c in QS] == fonte
    acrescimos = estender_catalogo(cat, metas, partes)
    linhas = linhas_do_mes(cat, partes, tot)
    print("ETAPA 2 operadoras", len(linhas), "novas no indice", len(set(linhas) - set(indice)), "acrescimos", acrescimos, flush=True)
    feitos = json.loads(FEITOS.read_text()) if FEITOS.exists() else {}
    tarefas = [(reg, cubo, indice.get(reg, {}).get(cubo), novas) for reg, cubos in sorted(linhas.items()) for cubo, novas in cubos.items()]
    def nome_de(t): return f"bench-vidas-mensal-{t[0]}-{t[1]}.json" if t[2] is None or isinstance(t[2], str) else f"bench-vidas-mensal-{t[0]}-{ANO}-{t[1]}.json"
    print("ETAPA 3 envio", len(tarefas), "ja feitos", sum(nome_de(t) in feitos for t in tarefas), flush=True)
    falhas = 0
    def um(t):
        if nome_de(t) in feitos: return t[0], t[1], (None if t[2] is None or isinstance(t[2], str) else ANO), nome_de(t), feitos[nome_de(t)]
        return enviar(preparar(t))
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for i, (reg, cubo, ano, nome, aid) in enumerate(pool.map(um, tarefas), 1):
            if not aid: falhas += 1; continue
            feitos[nome] = aid
            if ano is None: indice.setdefault(reg, {})[cubo] = aid
            else: indice[reg][cubo][ano] = aid
            if i % 100 == 0: FEITOS.write_text(json.dumps(feitos)); print(i, "/", len(tarefas), "falhas", falhas, flush=True)
    FEITOS.write_text(json.dumps(feitos))
    assert not falhas, f"{falhas} envios falharam; rode de novo"
    assert all(set(indice[reg]) >= set(cubos) for reg, cubos in linhas.items())
    manifesto["arquivos"] = [a for a in manifesto["arquivos"] if a["competencia"] != MES] + [{k: m[k] for k in ("arquivo", "competencia", "sha256", "linhas_fonte", "ativos", "aderidos", "cancelados")} for m in sorted(metas, key=lambda m: m["arquivo"])]
    (FINAL / "catalogo.json").write_text(json.dumps(cat, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    (FINAL / "indice.json").write_text(json.dumps(dict(sorted(indice.items())), separators=(",", ":")))
    (FINAL / "manifesto.json").write_text(json.dumps(manifesto, ensure_ascii=False, indent=0), encoding="utf8")
    (FINAL / "resumo.json").write_text(json.dumps({"mes": MES, "fonte": fonte, "operadoras": len(linhas), "arquivos": len(tarefas), "acrescimos": acrescimos}))
    print("DONE", MES, "operadoras", len(linhas), "arquivos", len(tarefas), flush=True)

def aplicar():
    assert (FINAL / "resumo.json").exists(), "rode primeiro sem --aplicar ate o DONE"
    for n in ("catalogo.json", "indice.json", "manifesto.json"): shutil.copyfile(FINAL / n, DEST / n)
    ESTADO.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(FEITOS, ESTADO)
    print("aplicado", (FINAL / "resumo.json").read_text())

if __name__ == "__main__":
    aplicar() if "--aplicar" in sys.argv else main()
