ALTER TABLE public.assistencial_imagem_benef ADD COLUMN dscrdsol text;
COMMENT ON COLUMN public.assistencial_imagem_benef.dscrdsol IS 'Solicitante da planilha assistencial.xlsx, usado apenas no agrupamento SB.';
CREATE TABLE public.imagem_sb_importacao_solicitantes (ide_assist bigint PRIMARY KEY, bscmp integer NOT NULL, dscrdsol text);
GRANT ALL ON public.imagem_sb_importacao_solicitantes TO service_role;
ALTER TABLE public.imagem_sb_importacao_solicitantes ENABLE ROW LEVEL SECURITY;
CREATE INDEX imagem_sb_importacao_solicitantes_mes_idx ON public.imagem_sb_importacao_solicitantes(bscmp);
COMMENT ON TABLE public.imagem_sb_importacao_solicitantes IS 'Área temporária privada de importação dos solicitantes SB; não acessível pelo app.';