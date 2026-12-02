import type { TechnicalCompetenceCourse } from "@/lib/technicalCompetenceStorage";

export interface TechnicalCourseDetail {
  imageUrl: string;
  summary: string;
  roles: string[];
  salaryRange: string;
}

export const TECHNICAL_COURSE_DETAILS_BY_ID: Record<string, TechnicalCourseDetail> = {
  // Gestão e Negócios
  "tc-1": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-1.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na organização de rotinas administrativas, controle financeiro básico, atendimento, gestão de documentos e apoio a processos operacionais em empresas privadas e órgãos públicos.",
    roles: ["Assistente Administrativo", "Técnico em Administração", "Auxiliar de Operações", "Coordenador Administrativo"],
    salaryRange: "R$ 2.100 a R$ 4.500/mês",
  },
  "tc-2": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-2.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza vistorias, pesquisas de mercado e elaboração de pareceres técnicos para determinar o valor real de imóveis urbanos e rurais para venda, locação, financiamentos e inventários.",
    roles: ["Avaliador de Imóveis", "Consultor Imobiliário", "Perito Avaliador", "Analista de Patrimônio"],
    salaryRange: "R$ 3.200 a R$ 7.500/mês",
  },
  "tc-3": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-3.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Executa lançamentos contábeis, conciliações bancárias, apuração de impostos, folha de pagamento e apoio no fechamento fiscal e patrimonial de empresas e escritórios.",
    roles: ["Técnico em Contabilidade", "Assistente Contábil", "Analista Fiscal Júnior", "Auxiliar de Departamento Pessoal"],
    salaryRange: "R$ 2.300 a R$ 5.200/mês",
  },
  "tc-4": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-4.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Planeja, organiza e coordena eventos corporativos, sociais, culturais e feiras, cuidando de fornecedores, cronograma, estrutura, recepção e experiência do público.",
    roles: ["Técnico em Eventos", "Produtor de Eventos", "Coordenador de Cerimonial", "Assistente de Produção"],
    salaryRange: "R$ 2.200 a R$ 5.000/mês",
  },
  "tc-5": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-5.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Controla fluxo de caixa, contas a pagar e receber, orçamentos, relatórios gerenciais e análise de indicadores financeiros para apoiar decisões de empresas e negócios.",
    roles: ["Técnico em Finanças", "Assistente Financeiro", "Analista de Tesouraria", "Controlador de Custos"],
    salaryRange: "R$ 2.400 a R$ 5.400/mês",
  },
  "tc-6": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-6.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Coordena recebimento, armazenagem, controle de estoque, expedição e roteirização de cargas, garantindo agilidade e redução de custos na cadeia de suprimentos.",
    roles: ["Técnico em Logística", "Analista de Estoque", "Líder de Expedição", "Assistente de Supply Chain"],
    salaryRange: "R$ 2.400 a R$ 5.500/mês",
  },
  "tc-7": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-7.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Apoia campanhas promocionais, pesquisas de mercado, comunicação digital, posicionamento de marca e análise de vendas para atrair e fidelizar clientes.",
    roles: ["Técnico em Marketing", "Assistente de Marketing Digital", "Analista de Mídias", "Coordenador Comercial"],
    salaryRange: "R$ 2.200 a R$ 5.200/mês",
  },
  "tc-8": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-8.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Elabora laudos técnicos, vistorias documentais e pareceres especializados para auxiliar juízes, advogados e partes em processos judiciais e extrajudiciais.",
    roles: ["Perito Judicial", "Assistente Técnico Judicial", "Consultor Pericial", "Analista de Laudos"],
    salaryRange: "R$ 3.500 a R$ 9.000/mês",
  },
  "tc-9": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-9.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Acompanha normas técnicas (como ISO), auditorias internas, controle de indicadores e melhoria contínua de processos produtivos e serviços na indústria e comércio.",
    roles: ["Técnico da Qualidade", "Inspetor de Qualidade", "Analista de Processos", "Auditor Interno"],
    salaryRange: "R$ 2.600 a R$ 5.800/mês",
  },
  "tc-10": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-10.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua no recrutamento e seleção, integração de colaboradores, controle de benefícios, treinamentos e rotinas de departamento pessoal nas organizações.",
    roles: ["Técnico em Recursos Humanos", "Assistente de RH", "Analista de Departamento Pessoal", "Recrutador"],
    salaryRange: "R$ 2.300 a R$ 5.000/mês",
  },
  "tc-11": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-11.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Gerencia matrículas, históricos escolares, certificados, documentação acadêmica e atendimento a alunos e famílias em escolas públicas, privadas e instituições de ensino.",
    roles: ["Secretário Escolar", "Técnico em Secretaria Escolar", "Assistente Acadêmico", "Auxiliar de Registro Escolar"],
    salaryRange: "R$ 2.000 a R$ 4.200/mês",
  },
  "tc-12": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-12.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Presta suporte técnico-administrativo em escritórios de advocacia, cartórios e departamentos jurídicos, organizando prazos, contratos, protocolos e arquivos processuais.",
    roles: ["Técnico em Serviços Jurídicos", "Assistente Jurídico", "Escrevente de Cartório", "Auxiliar de Compliance"],
    salaryRange: "R$ 2.300 a R$ 4.900/mês",
  },
  "tc-13": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-13.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Habilita para atuar na intermediação de compra, venda, locação e administração de imóveis com respaldo técnico para registro no CRECI e atuação autônoma ou em imobiliárias.",
    roles: ["Corretor de Imóveis", "Consultor Imobiliário", "Gestor de Locação", "Especialista em Lançamentos"],
    salaryRange: "R$ 3.000 a R$ 9.500/mês",
  },
  "tc-14": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-14.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Desenvolve estratégias de atendimento, negociação, prospecção, pós-venda e acompanhamento de metas comerciais no varejo, atacado e vendas consultivas B2B.",
    roles: ["Técnico em Vendas", "Consultor Comercial", "Supervisor de Vendas", "Executivo de Contas"],
    salaryRange: "R$ 2.300 a R$ 6.000/mês",
  },

  // Informação e Comunicação
  "tc-15": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-15.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Desenvolve, testa e mantém sistemas, aplicativos e bancos de dados utilizando linguagens de programação modernas para atender empresas de tecnologia e negócios digitais.",
    roles: ["Desenvolvedor Júnior", "Técnico em Sistemas", "Analista de Suporte de Software", "Programador Web"],
    salaryRange: "R$ 3.000 a R$ 7.200/mês",
  },
  "tc-16": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-16.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza montagem, manutenção de computadores, suporte técnico a usuários, instalação de sistemas operacionais e configuração de infraestrutura básica de TI.",
    roles: ["Técnico em Informática", "Técnico de Suporte N1/N2", "Analista de Help Desk", "Técnico em Hardware"],
    salaryRange: "R$ 2.200 a R$ 4.800/mês",
  },
  "tc-17": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-17.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Cria interfaces, sites responsivos, lojas virtuais e aplicações web, atuando com experiência do usuário, publicação online e manutenção de plataformas digitais.",
    roles: ["Desenvolvedor Front-end", "Web Designer", "Técnico em Informática para Internet", "Analista Web"],
    salaryRange: "R$ 2.500 a R$ 5.800/mês",
  },
  "tc-18": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-18.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Projeta, instala, configura e monitora redes locais, servidores, roteadores, cabeamento estruturado e segurança da informação em empresas e provedores.",
    roles: ["Técnico em Redes", "Analista de Infraestrutura", "Administrador de Redes", "Técnico de NOC"],
    salaryRange: "R$ 2.800 a R$ 6.200/mês",
  },
  "tc-19": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-19.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Instala e realiza manutenção em sistemas de fibra óptica, telefonia, transmissão de dados, torres e equipamentos de comunicação corporativa e residencial.",
    roles: ["Técnico em Telecomunicações", "Técnico de Fibra Óptica", "Especialista em Redes Externas", "Técnico de Transmissão"],
    salaryRange: "R$ 2.600 a R$ 5.900/mês",
  },

  // Controle e Processos Industriais
  "tc-20": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-20.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Opera, programa e mantém sistemas automatizados, CLPs, sensores, robótica e linhas de produção inteligentes em fábricas e polos industriais.",
    roles: ["Técnico em Automação Industrial", "Programador de CLP", "Técnico em Instrumentação", "Mantenedor Industrial"],
    salaryRange: "R$ 3.400 a R$ 7.500/mês",
  },
  "tc-21": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-21.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Integra conhecimentos de eletricidade e eletrônica na instalação, testes e manutenção de painéis, comandos elétricos e equipamentos industriais de alta precisão.",
    roles: ["Técnico em Eletroeletrônica", "Mantenedor Eletroeletrônico", "Técnico de Bancada", "Montador de Painéis"],
    salaryRange: "R$ 3.000 a R$ 6.500/mês",
  },
  "tc-22": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-22.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na manutenção preventiva e corretiva de máquinas que combinam sistemas mecânicos, elétricos, pneumáticos e hidráulicos em indústrias e grandes instalações.",
    roles: ["Técnico em Eletromecânica", "Eletromecânico Industrial", "Supervisor de Manutenção", "Técnico de Utilidades"],
    salaryRange: "R$ 3.200 a R$ 6.800/mês",
  },
  "tc-23": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-23.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza diagnóstico, reparo, montagem e testes de placas, circuitos e equipamentos eletrônicos industriais, comerciais e de consumo.",
    roles: ["Técnico em Eletrônica", "Técnico de Testes Eletrônicos", "Especialista em Reparo de Placas", "Técnico de Campo"],
    salaryRange: "R$ 2.700 a R$ 5.800/mês",
  },
  "tc-24": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-24.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Executa projetos, instalações e manutenção de redes elétricas prediais e industriais, subestações e comandos elétricos seguindo normas técnicas (NR-10 / CFT).",
    roles: ["Técnico em Eletrotécnica", "Eletricista Industrial", "Projetista Elétrico", "Encarregado de Elétrica"],
    salaryRange: "R$ 3.200 a R$ 7.200/mês",
  },
  "tc-25": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-25.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza calibração, manutenção preventiva e corretiva em equipamentos hospitalares e laboratoriais, garantindo segurança clínica e operação contínua.",
    roles: ["Técnico em Equipamentos Biomédicos", "Técnico em Engenharia Clínica", "Especialista de Campo Hospitalar", "Analista de Calibração"],
    salaryRange: "R$ 3.300 a R$ 7.000/mês",
  },
  "tc-26": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-26.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Diagnostica falhas e executa manutenção preventiva, preditiva e corretiva em maquinários de linhas fabris para evitar paradas e aumentar a produtividade.",
    roles: ["Técnico de Manutenção Industrial", "Mecânico de Máquinas", "Planejador de Manutenção (PCM)", "Líder de Manutenção"],
    salaryRange: "R$ 3.000 a R$ 6.600/mês",
  },
  "tc-27": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-27.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na manutenção de motores marítimos, geradores, propulsão e sistemas auxiliares de embarcações em estaleiros, portos e navegação fluvial ou marítima.",
    roles: ["Técnico em Máquinas Navais", "Mecânico Naval", "Mantenedor de Embarcações", "Técnico de Estaleiro"],
    salaryRange: "R$ 3.500 a R$ 8.000/mês",
  },
  "tc-28": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-28.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Executa diagnóstico e manutenção mecânica, hidráulica e elétrica de escavadeiras, tratores, pás carregadeiras, guindastes e frotas pesadas de obra e mineração.",
    roles: ["Técnico em Máquinas Pesadas", "Mecânico de Linha Amarela", "Técnico de Frota Pesada", "Especialista Hidráulico"],
    salaryRange: "R$ 3.400 a R$ 7.600/mês",
  },
  "tc-29": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-29.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Participa de processos de usinagem, fabricação de peças, leitura de desenhos técnicos e manutenção de sistemas mecânicos em indústrias e oficinas.",
    roles: ["Técnico em Mecânica", "Mecânico Industrial", "Inspetor Mecânico", "Projetista Mecânico"],
    salaryRange: "R$ 3.000 a R$ 6.800/mês",
  },
  "tc-30": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-30.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua em fundições, siderúrgicas e indústrias metalmecânicas acompanhando tratamentos térmicos, ensaios de materiais e controle de ligas metálicas.",
    roles: ["Técnico em Metalurgia", "Inspetor Metalúrgico", "Analista de Materiais", "Técnico de Fundição"],
    salaryRange: "R$ 3.000 a R$ 6.500/mês",
  },
  "tc-31": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-31.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Instala, higieniza e realiza manutenção em sistemas de ar-condicionado residencial, comercial, VRF, câmaras frias e centrais de climatização (PMOC).",
    roles: ["Técnico em Refrigeração e Climatização", "Técnico de HVAC", "Mantenedor de Câmaras Frias", "Consultor de PMOC"],
    salaryRange: "R$ 2.800 a R$ 6.500/mês",
  },
  "tc-32": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-32.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Dimensiona, instala e realiza manutenção em sistemas fotovoltaicos (energia solar) e outras fontes limpas de geração elétrica para residências e empresas.",
    roles: ["Técnico em Energia Solar", "Instalador Fotovoltaico", "Projetista de Energia Renovável", "Supervisor de Usina Solar"],
    salaryRange: "R$ 3.000 a R$ 7.200/mês",
  },
  "tc-33": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-33.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Coordena e executa processos de soldagem industrial (MIG/MAG, TIG, eletrodo), controle de qualidade de juntas e normas técnicas em estruturas metálicas e estaleiros.",
    roles: ["Técnico em Soldagem", "Inspetor de Solda", "Supervisor de Caldeiraria", "Soldador Especializado"],
    salaryRange: "R$ 3.100 a R$ 7.000/mês",
  },

  // Produção Industrial
  "tc-34": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-34.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Opera e monitora etapas de produção industrial de celulose, papel e embalagens, realizando controle de qualidade, processos químicos e eficiência fabril.",
    roles: ["Técnico em Celulose e Papel", "Operador de Processo Industrial", "Analista de Controle Fabril", "Inspetor de Qualidade"],
    salaryRange: "R$ 3.000 a R$ 6.400/mês",
  },

  // Recursos Naturais
  "tc-35": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-35.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na pesquisa mineral, lavra, beneficiamento de minérios, topografia e controle ambiental em mineradoras e projetos de extração.",
    roles: ["Técnico em Mineração", "Técnico de Lavra", "Auxiliar de Geologia", "Supervisor de Beneficiamento"],
    salaryRange: "R$ 3.500 a R$ 8.200/mês",
  },

  // Infraestrutura
  "tc-36": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-36.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Projeta ambientes residenciais e comerciais harmonizando estética, funcionalidade, iluminação, mobiliário e acompanhamento de reformas.",
    roles: ["Designer de Interiores", "Projetista de Móveis Planejados", "Consultor de Ambientes", "Assistente de Arquitetura"],
    salaryRange: "R$ 2.500 a R$ 6.500/mês",
  },
  "tc-37": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-37.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Acompanha obras civis, leitura de plantas, orçamentos, controle de materiais e fiscalização técnica em construtoras, escritórios de engenharia e setor público.",
    roles: ["Técnico em Edificações", "Mestre de Obras Técnico", "Orçamentista Civil", "Fiscal de Obras"],
    salaryRange: "R$ 3.200 a R$ 7.200/mês",
  },

  // Ambiente e Saúde
  "tc-38": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-38.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Desenvolve ações de prevenção de doenças, promoção da saúde e acompanhamento de famílias junto às equipes de Atenção Básica e unidades de saúde.",
    roles: ["Técnico Agente Comunitário de Saúde", "Agente de Saúde Pública", "Apoiador de Atenção Básica", "Educador em Saúde"],
    salaryRange: "R$ 2.800 a R$ 4.500/mês",
  },
  "tc-39": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-39.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza coleta de amostras biológicas, preparo de reagentes e apoio técnico na execução de exames laboratoriais em clínicas, hospitais e laboratórios.",
    roles: ["Técnico em Análises Clínicas", "Técnico de Laboratório", "Coletor Laboratorial", "Auxiliar de Patologia Clínica"],
    salaryRange: "R$ 2.400 a R$ 5.000/mês",
  },
  "tc-40": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-40.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua em laboratórios de pesquisa, indústrias farmacêuticas, alimentícias e agrícolas realizando análises microbiológicas, controle biológico e bioprocessos.",
    roles: ["Técnico em Biotecnologia", "Técnico de Laboratório Biológico", "Analista de Bioprocessos", "Assistente de Pesquisa"],
    salaryRange: "R$ 2.800 a R$ 5.800/mês",
  },
  "tc-41": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-41.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Presta assistência humanizada no bem-estar, rotina, higiene, mobilidade e acompanhamento diário de idosos em domicílios, clínicas e casas de repouso.",
    roles: ["Técnico em Cuidados de Idosos", "Cuidador Profissional", "Acompanhante Terapêutico", "Assistente em Geriatria"],
    salaryRange: "R$ 2.100 a R$ 4.500/mês",
  },
  "tc-42": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-42.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na assistência direta ao paciente sob supervisão do enfermeiro em hospitais, clínicas, pronto-atendimentos e home care, com base para registro no COREN.",
    roles: ["Técnico em Enfermagem", "Técnico de UTI / Emergência", "Técnico em Home Care", "Técnico de Enfermagem do Trabalho"],
    salaryRange: "R$ 3.300 a R$ 5.800/mês",
  },
  "tc-43": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-43.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Executa procedimentos estéticos faciais, corporais e capilares, atendimento personalizado e uso de cosméticos e aparelhos em clínicas, spas ou espaço próprio.",
    roles: ["Técnico em Estética", "Esteticista Facial e Corporal", "Consultor de Dermocosméticos", "Empreendedor em Estética"],
    salaryRange: "R$ 2.400 a R$ 6.500/mês",
  },
  "tc-44": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-44.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Auxilia na dispensação de medicamentos, controle de estoque farmacêutico, manipulação sob supervisão e rotinas de drogarias, hospitais e distribuidoras.",
    roles: ["Técnico em Farmácia", "Técnico de Farmácia Hospitalar", "Auxiliar de Manipulação", "Atendente Farmacêutico"],
    salaryRange: "R$ 2.300 a R$ 4.600/mês",
  },
  "tc-45": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-45.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Apoia a gestão administrativa, faturamento hospitalar, agendamentos, indicadores e organização de clínicas, laboratórios e unidades de saúde públicas ou privadas.",
    roles: ["Técnico em Gerência em Saúde", "Assistente Administrativo Hospitalar", "Faturista de Saúde", "Coordenador de Clínica"],
    salaryRange: "R$ 2.600 a R$ 5.500/mês",
  },
  "tc-46": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-46.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Aplica e remove talas, gessos, enfaixamentos e imobilizações ortopédicas sob orientação médica em prontos-socorros, hospitais e clínicas de traumatologia.",
    roles: ["Técnico em Imobilizações Ortopédicas", "Técnico de Gesso Hospitalar", "Assistente de Ortopedia", "Técnico em Traumatologia"],
    salaryRange: "R$ 2.600 a R$ 5.200/mês",
  },
  "tc-47": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-47.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua no monitoramento ambiental, gestão de resíduos, licenciamentos, educação ambiental e preservação de recursos naturais em empresas e órgãos ambientais.",
    roles: ["Técnico em Meio Ambiente", "Analista Ambiental Júnior", "Fiscal Ambiental", "Técnico de Gestão de Resíduos"],
    salaryRange: "R$ 2.800 a R$ 6.000/mês",
  },
  "tc-48": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-48.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Acompanha boas práticas de higiene, controle de qualidade alimentar e produção de refeições em hospitais, escolas, indústrias de alimentos e restaurantes.",
    roles: ["Técnico em Nutrição e Dietética", "Supervisor de Cozinha Industrial", "Controlador de Qualidade Alimentar", "Auxiliar de Nutrição"],
    salaryRange: "R$ 2.400 a R$ 4.800/mês",
  },
  "tc-49": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-49.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Opera equipamentos de diagnóstico por imagem (raio-X, tomografia, mamografia, ressonância) seguindo protocolos de radioproteção em hospitais e clínicas.",
    roles: ["Técnico em Radiologia", "Operador de Tomografia", "Técnico de Diagnóstico por Imagem", "Técnico em Radiologia Odontológica"],
    salaryRange: "R$ 3.100 a R$ 6.000/mês",
  },
  "tc-50": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-50.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Apoia cirurgiões-dentistas na instrumentação clínica, biossegurança, esterilização e ações preventivas de saúde bucal em consultórios e unidades de saúde.",
    roles: ["Técnico em Saúde Bucal (TSB)", "Assistente Odontológico", "Técnico de Biossegurança Dental", "Atendente de Clínica Odontológica"],
    salaryRange: "R$ 2.200 a R$ 4.400/mês",
  },
  "tc-51": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-51.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Auxilia médicos veterinários em consultas, manejo animal, cuidados pós-operatórios, vacinação e bem-estar em clínicas, pet shops, fazendas e hospitais veterinários.",
    roles: ["Técnico em Veterinária", "Auxiliar Veterinário", "Técnico de Manejo Animal", "Assistente de Clínica Pet"],
    salaryRange: "R$ 2.200 a R$ 4.800/mês",
  },
  "tc-52": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-52.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na fiscalização sanitária, vigilância epidemiológica e ambiental, controle de endemias e prevenção de riscos à saúde coletiva em órgãos públicos e empresas.",
    roles: ["Técnico em Vigilância em Saúde", "Agente de Vigilância Sanitária", "Fiscal Sanitário", "Técnico em Epidemiologia"],
    salaryRange: "R$ 2.600 a R$ 5.400/mês",
  },

  // Turismo, Hospitalidade e Lazer
  "tc-53": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-53.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Domina técnicas culinárias, ficha técnica, segurança alimentar, preparo de pratos e organização de cozinhas profissionais em restaurantes, hotéis e negócio próprio.",
    roles: ["Técnico em Gastronomia", "Cozinheiro Profissional", "Subchef de Cozinha", "Empreendedor Gastronômico"],
    salaryRange: "R$ 2.200 a R$ 5.500/mês",
  },
  "tc-54": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-54.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Conduz, orienta e acompanha visitantes em roteiros culturais, ecológicos e históricos com habilitação para cadastro no Cadastur e atuação em agências e receptivos.",
    roles: ["Guia de Turismo Regional", "Guia de Turismo Nacional", "Consultor de Roteiros", "Agente de Receptivo"],
    salaryRange: "R$ 2.300 a R$ 5.800/mês",
  },

  // Desenvolvimento Educacional e Social
  "tc-55": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-55.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Realiza tradução e interpretação entre a Língua Brasileira de Sinais (Libras) e o Português em escolas, universidades, eventos, empresas e órgãos públicos.",
    roles: ["Intérprete de Libras", "Tradutor Educacional", "Mediador de Inclusão", "Intérprete de Eventos e Mídia"],
    salaryRange: "R$ 2.400 a R$ 5.200/mês",
  },

  // Segurança
  "tc-56": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-56.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua na prevenção de desastres, mapeamento de áreas de risco, planos de contingência e apoio em operações de emergência e proteção comunitária.",
    roles: ["Técnico em Defesa Civil", "Agente de Proteção e Defesa Civil", "Analista de Gestão de Riscos", "Coordenador de Contingência"],
    salaryRange: "R$ 2.600 a R$ 5.600/mês",
  },
  "tc-57": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-57.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Implementa sistemas preventivos, planos de evacuação, inspeção de extintores e hidrantes e atuação como brigadista/bombeiro civil em indústrias, shoppings e eventos.",
    roles: ["Técnico em Prevenção a Incêndios", "Bombeiro Profissional Civil", "Líder de Brigada de Emergência", "Inspetor de Segurança Contra Incêndio"],
    salaryRange: "R$ 2.800 a R$ 6.000/mês",
  },
  "tc-58": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-58.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Previne acidentes e doenças ocupacionais, elabora documentos legais (PGR, CIPA, treinamentos de NRs) e inspeciona ambientes de trabalho em indústrias, obras e empresas.",
    roles: ["Técnico em Segurança do Trabalho (TST)", "Inspetor de SMS", "Coordenador de Segurança", "Consultor de Normas Regulamentadoras"],
    salaryRange: "R$ 3.200 a R$ 7.200/mês",
  },

  // Transporte
  "tc-59": {
    imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-59.jpg?tr=w-800,q-80,f-webp",
    summary:
      "Atua no planejamento de mobilidade urbana, educação e sinalização viária, fiscalização, gestão de frotas e segurança no trânsito em órgãos públicos e empresas de transporte.",
    roles: ["Técnico em Trânsito", "Agente de Mobilidade Urbana", "Analista de Tráfego", "Gestor de Segurança Viária"],
    salaryRange: "R$ 2.600 a R$ 5.800/mês",
  },
};

const FALLBACK_DETAIL: TechnicalCourseDetail = {
  imageUrl: "https://ik.imagekit.io/taxsolucoesdigitais/site-polouniciveflores/courses/tecnico-por-competencia/tc-1.jpg?tr=w-800,q-80,f-webp",
  summary:
    "Formação técnica profissional voltada para quem já possui experiência prática comprovada na área e deseja conquistar seu diploma oficial registrado no SISTEC / MEC.",
  roles: ["Técnico Especialista", "Analista Técnico", "Supervisor Operacional"],
  salaryRange: "R$ 2.500 a R$ 6.000/mês",
};

export function getTechnicalCourseDetails(course: Pick<TechnicalCompetenceCourse, "id" | "name">): TechnicalCourseDetail {
  if (TECHNICAL_COURSE_DETAILS_BY_ID[course.id]) {
    return TECHNICAL_COURSE_DETAILS_BY_ID[course.id];
  }
  return FALLBACK_DETAIL;
}

export function parseBRLToNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const cleaned = value.replace(/[^\d,]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getTechnicalCourseTotals(course: TechnicalCompetenceCourse): {
  cashTotal: number;
  cardTotal: number;
} {
  const cashTotal = parseBRLToNumber(course.cashPrice, 840);
  const installmentMatch = (course.creditCardInstallment || "").match(/(\d+)\s*[xX]\s*(?:de\s*)?R?\$?\s*([\d.,]+)/i);
  if (installmentMatch) {
    const count = Number.parseInt(installmentMatch[1], 10);
    const amount = parseBRLToNumber(installmentMatch[2], 0);
    if (count > 0 && amount > 0) {
      return {
        cashTotal,
        cardTotal: Math.round(count * amount * 100) / 100,
      };
    }
  }
  return {
    cashTotal,
    cardTotal: cashTotal === 840 ? 897 : Math.round(cashTotal * 1.07 * 100) / 100,
  };
}
