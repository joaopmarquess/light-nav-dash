CREATE TABLE public.assistencial_imagem (
  ide_assist bigint PRIMARY KEY,
  bscmp integer NOT NULL,
  cdcrdexe bigint,
  dscrdexe text,
  catipgui text,
  nrgui bigint,
  cdamb bigint,
  dsamb text,
  qtexe numeric,
  vrevt numeric
);
COMMENT ON TABLE public.assistencial_imagem IS 'Eventos dos procedimentos de imagem importados de assistencial.xlsx (View_eAssistencial), sem dados de beneficiários; alimenta Assistencial › Imagem CSV.';
CREATE INDEX assistencial_imagem_bscmp_idx ON public.assistencial_imagem (bscmp, ide_assist);
GRANT SELECT ON public.assistencial_imagem TO authenticated;
GRANT ALL ON public.assistencial_imagem TO service_role;
ALTER TABLE public.assistencial_imagem ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Imagem CSV: leitura por quem tem o menu" ON public.assistencial_imagem FOR SELECT TO authenticated
  USING ((SELECT public.axis_can_access(auth.uid(), 'Assistencial · Imagem CSV')));