-- Stage 15: Valores de Graduação na tabela courses, tabela de matrículas graduacao_matriculas e bucket privado de documentos

-- 1) Novas colunas de valores e requisitos na tabela public.courses
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS valor_cheio NUMERIC(10, 2) CHECK (valor_cheio IS NULL OR valor_cheio >= 0),
  ADD COLUMN IF NOT EXISTS valor_mensalidade_boleto NUMERIC(10, 2) CHECK (valor_mensalidade_boleto IS NULL OR valor_mensalidade_boleto >= 0),
  ADD COLUMN IF NOT EXISTS parcelas_boleto INTEGER CHECK (parcelas_boleto IS NULL OR (parcelas_boleto >= 1 AND parcelas_boleto <= 72)),
  ADD COLUMN IF NOT EXISTS valor_avista NUMERIC(10, 2) CHECK (valor_avista IS NULL OR valor_avista >= 0),
  ADD COLUMN IF NOT EXISTS percentual_desconto NUMERIC(5, 2) CHECK (percentual_desconto IS NULL OR (percentual_desconto >= 0 AND percentual_desconto <= 100)),
  ADD COLUMN IF NOT EXISTS taxa_matricula NUMERIC(10, 2) NOT NULL DEFAULT 99.00 CHECK (taxa_matricula >= 0),
  ADD COLUMN IF NOT EXISTS exige_carteirinha_funcional BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS observacao_matricula TEXT;

-- 2) Tabela de Matrículas da Graduação (dados sensíveis protegidos por RLS)
CREATE TABLE IF NOT EXISTS public.graduacao_matriculas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo TEXT NOT NULL UNIQUE,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  curso_nome TEXT NOT NULL,
  curso_slug TEXT NOT NULL,
  modalidade public.course_modality NOT NULL,
  modalidade_entrega TEXT NOT NULL CHECK (modalidade_entrega IN ('ead', 'semipresencial')),
  polo_semipresencial TEXT,

  -- Dados pessoais do aluno
  cpf TEXT NOT NULL,
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  celular TEXT NOT NULL,
  rg TEXT NOT NULL,
  orgao_expedidor TEXT NOT NULL,
  data_nascimento DATE NOT NULL,
  sexo TEXT NOT NULL CHECK (sexo IN ('Masculino', 'Feminino')),
  cor_raca TEXT NOT NULL,
  estado_civil TEXT NOT NULL,
  nacionalidade TEXT NOT NULL,
  estado_naturalidade TEXT NOT NULL,
  cidade_naturalidade TEXT NOT NULL,
  nome_mae TEXT NOT NULL,
  nome_pai TEXT,
  necessidades_especiais TEXT NOT NULL,
  origem_escola_publica BOOLEAN NOT NULL,

  -- Endereço (sem campo Zona)
  cep TEXT NOT NULL,
  pais TEXT NOT NULL DEFAULT 'Brasil',
  estado TEXT NOT NULL,
  cidade TEXT NOT NULL,
  endereco TEXT NOT NULL,
  bairro TEXT NOT NULL,
  numero TEXT NOT NULL,
  complemento TEXT,

  -- Pagamento e condições
  forma_pagamento TEXT NOT NULL CHECK (forma_pagamento IN ('boleto_parcelado', 'avista')),
  parcelas INTEGER NOT NULL CHECK (parcelas >= 1 AND parcelas <= 72),
  valor_parcela NUMERIC(10, 2) NOT NULL CHECK (valor_parcela >= 0),
  valor_total NUMERIC(10, 2) NOT NULL CHECK (valor_total >= 0),
  data_primeira_mensalidade DATE,
  dia_vencimento_mensalidades INTEGER CHECK (dia_vencimento_mensalidades IS NULL OR dia_vencimento_mensalidades IN (5, 10, 15, 20, 25, 30)),
  prazo_pagamento_avista DATE,

  -- Documentação consolidada (PDF único no Storage privado)
  documentos_pdf_path TEXT,
  documentos_enviados JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(documentos_enviados) = 'array'),

  -- LGPD
  lgpd_aceito BOOLEAN NOT NULL DEFAULT FALSE,
  lgpd_aceito_em TIMESTAMPTZ,
  lgpd_termo_versao TEXT NOT NULL DEFAULT 'v1.0-2026',

  -- Mercado Pago Checkout Pro (somente para boleto_parcelado; à vista = isento_avista)
  taxa_matricula_valor NUMERIC(10, 2) NOT NULL DEFAULT 99.00 CHECK (taxa_matricula_valor >= 0),
  mp_preference_id TEXT,
  mp_payment_id TEXT,
  mp_status TEXT NOT NULL DEFAULT 'aguardando_pagamento'
    CHECK (mp_status IN ('isento_avista', 'aguardando_pagamento', 'approved', 'pending', 'in_process', 'rejected', 'cancelled', 'refunded')),
  mp_status_detail TEXT,
  mp_paid_at TIMESTAMPTZ,

  -- Auditoria e integração
  make_notified_at TIMESTAMPTZ,
  make_payment_notified_at TIMESTAMPTZ,
  ip_hash TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW())
);

CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_course_id ON public.graduacao_matriculas (course_id);
CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_created_at ON public.graduacao_matriculas (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_mp_status ON public.graduacao_matriculas (mp_status);
CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_mp_preference_id ON public.graduacao_matriculas (mp_preference_id) WHERE mp_preference_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_mp_payment_id ON public.graduacao_matriculas (mp_payment_id) WHERE mp_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_cpf ON public.graduacao_matriculas (cpf);

CREATE OR REPLACE FUNCTION public.set_graduacao_matriculas_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_graduacao_matriculas_updated_at ON public.graduacao_matriculas;
CREATE TRIGGER trg_graduacao_matriculas_updated_at
BEFORE UPDATE ON public.graduacao_matriculas
FOR EACH ROW EXECUTE FUNCTION public.set_graduacao_matriculas_updated_at();

-- RLS estrito: sem leitura/escrita pública (anon). Tudo entra via API (service_role) e admins autenticados leem no painel.
ALTER TABLE public.graduacao_matriculas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS graduacao_matriculas_select_internal ON public.graduacao_matriculas;
CREATE POLICY graduacao_matriculas_select_internal
  ON public.graduacao_matriculas
  FOR SELECT
  TO authenticated
  USING (public.internal_actor_role() IN ('administrador', 'analista', 'vendedor'));

DROP POLICY IF EXISTS graduacao_matriculas_manage_admin ON public.graduacao_matriculas;
CREATE POLICY graduacao_matriculas_manage_admin
  ON public.graduacao_matriculas
  FOR ALL
  TO authenticated
  USING (public.internal_actor_role() = 'administrador')
  WITH CHECK (public.internal_actor_role() = 'administrador');

-- 3) Bucket privado para PDFs de documentos das matrículas
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'matriculas-documentos',
  'matriculas-documentos',
  FALSE,
  15728640,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = FALSE,
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY['application/pdf'];
