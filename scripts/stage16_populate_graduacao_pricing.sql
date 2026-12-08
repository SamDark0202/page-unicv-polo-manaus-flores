-- Stage 16: Carga inicial dos valores oficiais de Graduação (PDF Tabela de Valores)

-- 1) Bacharelado EAD — Grupo 1 (base)
UPDATE public.courses
SET
  valor_cheio = 543.94,
  valor_mensalidade_boleto = 149.00,
  parcelas_boleto = 36,
  valor_avista = 5095.66,
  percentual_desconto = 65.76,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'ead';

-- 2) Bacharelado EAD — Engenharias 4 anos (48 parcelas)
UPDATE public.courses
SET
  valor_cheio = 730.04,
  valor_mensalidade_boleto = 198.98,
  parcelas_boleto = 48,
  valor_avista = 9073.47,
  percentual_desconto = 65.93,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'ead'
  AND nome_curso IN ('Engenharia de Dados', 'Engenharia de Design Digital', 'Engenharia de Software');

-- 3) Bacharelado EAD — Engenharias 3 anos (36 parcelas)
UPDATE public.courses
SET
  valor_cheio = 730.04,
  valor_mensalidade_boleto = 198.98,
  parcelas_boleto = 36,
  valor_avista = 6805.08,
  percentual_desconto = 65.93,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'ead'
  AND nome_curso IN ('Engenharia de Segurança Cibernética', 'Engenharia DevOps');

-- 4) Bacharelado EAD — Engenharias IA 3 anos (36 parcelas)
UPDATE public.courses
SET
  valor_cheio = 730.04,
  valor_mensalidade_boleto = 158.99,
  parcelas_boleto = 36,
  valor_avista = 5437.39,
  percentual_desconto = 68.24,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'ead'
  AND nome_curso IN ('Engenharia de Multiagentes de IA', 'Engenharia de Prompt');

-- 5) Bacharelado Semipresencial — Grupo 2 (3 anos / 36 parcelas)
UPDATE public.courses
SET
  valor_cheio = 543.94,
  valor_mensalidade_boleto = 188.99,
  parcelas_boleto = 36,
  valor_avista = 6463.34,
  percentual_desconto = 56.57,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'semipresencial';

-- 6) Bacharelado Semipresencial — Grupo 1 (Educação Física, 4 anos / 48 parcelas)
UPDATE public.courses
SET
  valor_cheio = 543.94,
  valor_mensalidade_boleto = 188.99,
  parcelas_boleto = 48,
  valor_avista = 8617.79,
  percentual_desconto = 56.57,
  taxa_matricula = 99.00
WHERE modalidade = 'bacharelado' AND modalidade_entrega = 'semipresencial'
  AND nome_curso ILIKE '%Educa%F%sica%';

-- 7) Licenciaturas Semipresenciais (4 anos / 48 parcelas)
UPDATE public.courses
SET
  valor_cheio = 543.94,
  valor_mensalidade_boleto = 188.99,
  parcelas_boleto = 48,
  valor_avista = 8617.79,
  percentual_desconto = 56.57,
  taxa_matricula = 99.00
WHERE modalidade = 'licenciatura';

-- 8) Tecnólogo EAD — Grupos 4 e 5 (base: 1,5 ano / 18 parcelas)
UPDATE public.courses
SET
  valor_cheio = 693.08,
  valor_mensalidade_boleto = 145.05,
  parcelas_boleto = 18,
  valor_avista = 2480.30,
  percentual_desconto = 73.84,
  taxa_matricula = 99.00
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'ead';

-- Ajuste de centavos específico da tabela para Gestão da Qualidade
UPDATE public.courses
SET valor_avista = 2480.32
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'ead'
  AND nome_curso = 'Gestão da Qualidade';

-- 9) Tecnólogo EAD — Grupo 1 (2,5 anos / 30 parcelas)
UPDATE public.courses
SET
  valor_cheio = 623.77,
  valor_mensalidade_boleto = 145.01,
  parcelas_boleto = 30,
  valor_avista = 4132.90,
  percentual_desconto = 70.94,
  taxa_matricula = 99.00
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'ead'
  AND nome_curso IN (
    'Despachante Documentalista',
    'Gestão do Agronegócio',
    'Investigação Forense e Perícia Judicial',
    'Investigação e Perícia Judicial',
    'Segurança no Trabalho',
    'Segurança do Trabalho'
  );

-- 10) Tecnólogo EAD — Grupo 2 (2 anos / 24 parcelas)
UPDATE public.courses
SET
  valor_cheio = 623.77,
  valor_mensalidade_boleto = 145.01,
  parcelas_boleto = 24,
  valor_avista = 3306.32,
  percentual_desconto = 70.94,
  taxa_matricula = 99.00
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'ead'
  AND nome_curso = 'Gestão da Produção Industrial';

-- 11) Tecnólogo EAD — Grupo 3 (2 anos / 24 parcelas)
UPDATE public.courses
SET
  valor_cheio = 649.76,
  valor_mensalidade_boleto = 145.03,
  parcelas_boleto = 24,
  valor_avista = 3306.60,
  percentual_desconto = 72.10,
  taxa_matricula = 99.00
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'ead'
  AND nome_curso IN (
    'Análise e Desenvolvimento de Sistemas',
    'Banco de Dados',
    'Big Data e Inteligência Analítica',
    'Gestão da Tecnologia da Informação',
    'Gestão Pública',
    'Inteligência Artificial',
    'Internet das Coisas',
    'Jogos Digitais',
    'Redes de Computadores',
    'Segurança da Informação',
    'Sistemas para Internet',
    'Transformação Digital'
  );

-- 12) Tecnólogo Semipresencial (Atividades de Academia — 1,5 ano / 18 parcelas)
UPDATE public.courses
SET
  valor_cheio = 693.08,
  valor_mensalidade_boleto = 189.02,
  parcelas_boleto = 18,
  valor_avista = 3232.16,
  percentual_desconto = 65.91,
  taxa_matricula = 99.00
WHERE modalidade = 'tecnologo' AND modalidade_entrega = 'semipresencial';

-- 13) Cursos com comprovação funcional obrigatória (Carteira Funcional ou Contracheque recente)
UPDATE public.courses
SET
  exige_carteirinha_funcional = TRUE,
  observacao_matricula = 'Obrigatório comprovação funcional: carteira funcional ou contracheque recente (último mês).'
WHERE modalidade = 'tecnologo'
  AND nome_curso IN ('Segurança Pública', 'Serviços Penais');
