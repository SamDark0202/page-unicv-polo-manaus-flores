-- Stage 17: Sistema de Cupons de Desconto para Matrícula de Graduação

-- 1) Tabela de cupons de desconto
CREATE TABLE IF NOT EXISTS public.graduacao_cupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL,
  descricao TEXT,
  tipo_desconto TEXT NOT NULL CHECK (tipo_desconto IN ('percentual', 'valor_fixo')),
  valor_desconto NUMERIC(10, 2) NOT NULL CHECK (
    valor_desconto > 0 AND (tipo_desconto <> 'percentual' OR valor_desconto <= 100)
  ),
  aplicar_em TEXT NOT NULL DEFAULT 'taxa_matricula'
    CHECK (aplicar_em IN ('taxa_matricula', 'curso_avista', 'curso_boleto')),
  uso_maximo INTEGER CHECK (uso_maximo IS NULL OR uso_maximo >= 1),
  usos_atuais INTEGER NOT NULL DEFAULT 0 CHECK (usos_atuais >= 0),
  valido_de TIMESTAMPTZ,
  valido_ate TIMESTAMPTZ,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc', NOW()),
  CONSTRAINT graduacao_cupons_codigo_format CHECK (
    codigo = UPPER(BTRIM(codigo)) AND LENGTH(codigo) BETWEEN 2 AND 40
  ),
  CONSTRAINT graduacao_cupons_validade_range CHECK (
    valido_de IS NULL OR valido_ate IS NULL OR valido_ate >= valido_de
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_graduacao_cupons_codigo_unique
  ON public.graduacao_cupons (UPPER(BTRIM(codigo)));

CREATE INDEX IF NOT EXISTS idx_graduacao_cupons_ativo
  ON public.graduacao_cupons (ativo, valido_ate);

CREATE OR REPLACE FUNCTION public.set_graduacao_cupons_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.codigo = UPPER(BTRIM(NEW.codigo));
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_graduacao_cupons_updated_at ON public.graduacao_cupons;
CREATE TRIGGER trg_graduacao_cupons_updated_at
BEFORE INSERT OR UPDATE ON public.graduacao_cupons
FOR EACH ROW EXECUTE FUNCTION public.set_graduacao_cupons_updated_at();

-- RLS estrito: sem exposição pública (anon); validação pública acontece exclusivamente via Worker/service_role
ALTER TABLE public.graduacao_cupons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS graduacao_cupons_select_internal ON public.graduacao_cupons;
CREATE POLICY graduacao_cupons_select_internal
  ON public.graduacao_cupons
  FOR SELECT
  TO authenticated
  USING (public.internal_actor_role() IN ('administrador', 'analista', 'vendedor'));

DROP POLICY IF EXISTS graduacao_cupons_manage_admin ON public.graduacao_cupons;
CREATE POLICY graduacao_cupons_manage_admin
  ON public.graduacao_cupons
  FOR ALL
  TO authenticated
  USING (public.internal_actor_role() = 'administrador')
  WITH CHECK (public.internal_actor_role() = 'administrador');

-- 2) Colunas de cupom e status de isenção por cupom em public.graduacao_matriculas
ALTER TABLE public.graduacao_matriculas
  ADD COLUMN IF NOT EXISTS cupom_id UUID REFERENCES public.graduacao_cupons(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cupom_codigo TEXT,
  ADD COLUMN IF NOT EXISTS cupom_desconto_taxa NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cupom_desconto_taxa >= 0),
  ADD COLUMN IF NOT EXISTS cupom_desconto_curso NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cupom_desconto_curso >= 0);

CREATE INDEX IF NOT EXISTS idx_graduacao_matriculas_cupom_id
  ON public.graduacao_matriculas (cupom_id)
  WHERE cupom_id IS NOT NULL;

ALTER TABLE public.graduacao_matriculas
  DROP CONSTRAINT IF EXISTS graduacao_matriculas_mp_status_check;

ALTER TABLE public.graduacao_matriculas
  ADD CONSTRAINT graduacao_matriculas_mp_status_check
  CHECK (
    mp_status IN (
      'isento_avista',
      'isento_cupom',
      'aguardando_pagamento',
      'approved',
      'pending',
      'in_process',
      'rejected',
      'cancelled',
      'refunded'
    )
  );

-- 3) Função atômica para reservar/incrementar uso do cupom sem condição de corrida
CREATE OR REPLACE FUNCTION public.increment_graduacao_cupom_usage(p_cupom_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  UPDATE public.graduacao_cupons
  SET usos_atuais = usos_atuais + 1
  WHERE id = p_cupom_id
    AND ativo = TRUE
    AND (valido_de IS NULL OR valido_de <= TIMEZONE('utc', NOW()))
    AND (valido_ate IS NULL OR valido_ate >= TIMEZONE('utc', NOW()))
    AND (uso_maximo IS NULL OR usos_atuais < uso_maximo);

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated > 0;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_graduacao_cupom_usage(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_graduacao_cupom_usage(UUID) TO service_role;
