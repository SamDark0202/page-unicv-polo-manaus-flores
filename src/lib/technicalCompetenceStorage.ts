export interface TechnicalCompetenceCourse {
  id: string;
  category: string;
  name: string;
  cashPrice: string;
  creditCardInstallment: string;
  active?: boolean;
}

export const DEFAULT_TECHNICAL_CATEGORIES = [
  "Gestão e Negócios",
  "Informação e Comunicação",
  "Controle e Processos Industriais",
  "Produção Industrial",
  "Recursos Naturais",
  "Infraestrutura",
  "Ambiente e Saúde",
  "Turismo, Hospitalidade e Lazer",
  "Desenvolvimento Educacional e Social",
  "Segurança",
  "Transporte",
];

// Faixas oficiais de precificação (apenas À vista ou Cartão em até 12x, sem taxa de matrícula e sem boleto)
const TIER_1_PRICING = {
  cashPrice: "R$ 840,00",
  creditCardInstallment: "12X de R$ 74,75", // Total R$ 897,00
};

const TIER_2_PRICING = {
  cashPrice: "R$ 1.090,00",
  creditCardInstallment: "12X de R$ 99,75", // Total R$ 1.197,00
};

const TIER_3_PRICING = {
  cashPrice: "R$ 1.439,00",
  creditCardInstallment: "12X de R$ 129,00", // Total R$ 1.548,00
};

export const INITIAL_TECHNICAL_COMPETENCE_COURSES: TechnicalCompetenceCourse[] = [
  // Gestão e Negócios (14)
  { id: "tc-1", category: "Gestão e Negócios", name: "Técnico em Administração", ...TIER_1_PRICING, active: true },
  { id: "tc-2", category: "Gestão e Negócios", name: "Técnico em Avaliador de Imóveis", ...TIER_2_PRICING, active: true },
  { id: "tc-3", category: "Gestão e Negócios", name: "Técnico em Contabilidade", ...TIER_1_PRICING, active: true },
  { id: "tc-4", category: "Gestão e Negócios", name: "Técnico em Eventos", ...TIER_1_PRICING, active: true },
  { id: "tc-5", category: "Gestão e Negócios", name: "Técnico em Finanças", ...TIER_1_PRICING, active: true },
  { id: "tc-6", category: "Gestão e Negócios", name: "Técnico em Logística", ...TIER_1_PRICING, active: true },
  { id: "tc-7", category: "Gestão e Negócios", name: "Técnico em Marketing", ...TIER_1_PRICING, active: true },
  { id: "tc-8", category: "Gestão e Negócios", name: "Técnico em Perito Judicial", ...TIER_2_PRICING, active: true },
  { id: "tc-9", category: "Gestão e Negócios", name: "Técnico em Qualidade", ...TIER_1_PRICING, active: true },
  { id: "tc-10", category: "Gestão e Negócios", name: "Técnico em Recursos Humanos", ...TIER_1_PRICING, active: true },
  { id: "tc-11", category: "Gestão e Negócios", name: "Técnico em Secretaria Escolar", ...TIER_1_PRICING, active: true },
  { id: "tc-12", category: "Gestão e Negócios", name: "Técnico em Serviços Jurídicos", ...TIER_1_PRICING, active: true },
  { id: "tc-13", category: "Gestão e Negócios", name: "Técnico em Transações Imobiliárias", ...TIER_2_PRICING, active: true },
  { id: "tc-14", category: "Gestão e Negócios", name: "Técnico em Vendas", ...TIER_1_PRICING, active: true },

  // Informação e Comunicação (5)
  { id: "tc-15", category: "Informação e Comunicação", name: "Técnico em Desenvolvimento de Sistemas", ...TIER_2_PRICING, active: true },
  { id: "tc-16", category: "Informação e Comunicação", name: "Técnico em Informática", ...TIER_1_PRICING, active: true },
  { id: "tc-17", category: "Informação e Comunicação", name: "Técnico em Informática para a Internet", ...TIER_1_PRICING, active: true },
  { id: "tc-18", category: "Informação e Comunicação", name: "Técnico em Rede de Computadores", ...TIER_2_PRICING, active: true },
  { id: "tc-19", category: "Informação e Comunicação", name: "Técnico em Telecomunicações", ...TIER_2_PRICING, active: true },

  // Controle e Processos Industriais (14)
  { id: "tc-20", category: "Controle e Processos Industriais", name: "Técnico em Automação Industrial", ...TIER_2_PRICING, active: true },
  { id: "tc-21", category: "Controle e Processos Industriais", name: "Técnico em Eletroeletrônica", ...TIER_2_PRICING, active: true },
  { id: "tc-22", category: "Controle e Processos Industriais", name: "Técnico em Eletromecânica", ...TIER_2_PRICING, active: true },
  { id: "tc-23", category: "Controle e Processos Industriais", name: "Técnico em Eletrônica", ...TIER_2_PRICING, active: true },
  { id: "tc-24", category: "Controle e Processos Industriais", name: "Técnico em Eletrotécnica", ...TIER_2_PRICING, active: true },
  { id: "tc-25", category: "Controle e Processos Industriais", name: "Técnico em Equipamentos Biomédicos", ...TIER_2_PRICING, active: true },
  { id: "tc-26", category: "Controle e Processos Industriais", name: "Técnico em Manutenção de Máquinas Industriais", ...TIER_2_PRICING, active: true },
  { id: "tc-27", category: "Controle e Processos Industriais", name: "Técnico em Manutenção de Máquinas Navais", ...TIER_2_PRICING, active: true },
  { id: "tc-28", category: "Controle e Processos Industriais", name: "Técnico em Manutenção de Máquinas Pesadas", ...TIER_2_PRICING, active: true },
  { id: "tc-29", category: "Controle e Processos Industriais", name: "Técnico em Mecânica", ...TIER_2_PRICING, active: true },
  { id: "tc-30", category: "Controle e Processos Industriais", name: "Técnico em Metalurgia", ...TIER_2_PRICING, active: true },
  { id: "tc-31", category: "Controle e Processos Industriais", name: "Técnico em Refrigeração e Climatização", ...TIER_2_PRICING, active: true },
  { id: "tc-32", category: "Controle e Processos Industriais", name: "Técnico em Sistemas de Energia Renovável", ...TIER_2_PRICING, active: true },
  { id: "tc-33", category: "Controle e Processos Industriais", name: "Técnico em Soldagem", ...TIER_2_PRICING, active: true },

  // Produção Industrial (1)
  { id: "tc-34", category: "Produção Industrial", name: "Técnico em Celulose e Papel", ...TIER_2_PRICING, active: true },

  // Recursos Naturais (1)
  { id: "tc-35", category: "Recursos Naturais", name: "Técnico em Mineração", ...TIER_2_PRICING, active: true },

  // Infraestrutura (2)
  { id: "tc-36", category: "Infraestrutura", name: "Técnico em Design de Interiores", ...TIER_1_PRICING, active: true },
  { id: "tc-37", category: "Infraestrutura", name: "Técnico em Edificações", ...TIER_2_PRICING, active: true },

  // Ambiente e Saúde (15)
  { id: "tc-38", category: "Ambiente e Saúde", name: "Técnico em Agente Comunitário de Saúde", ...TIER_2_PRICING, active: true },
  { id: "tc-39", category: "Ambiente e Saúde", name: "Técnico em Análises Clínicas", ...TIER_3_PRICING, active: true },
  { id: "tc-40", category: "Ambiente e Saúde", name: "Técnico em Biotecnologia", ...TIER_3_PRICING, active: true },
  { id: "tc-41", category: "Ambiente e Saúde", name: "Técnico em Cuidados de Idosos", ...TIER_1_PRICING, active: true },
  { id: "tc-42", category: "Ambiente e Saúde", name: "Técnico em Enfermagem", ...TIER_3_PRICING, active: true },
  { id: "tc-43", category: "Ambiente e Saúde", name: "Técnico em Estética", ...TIER_3_PRICING, active: true },
  { id: "tc-44", category: "Ambiente e Saúde", name: "Técnico em Farmácia", ...TIER_3_PRICING, active: true },
  { id: "tc-45", category: "Ambiente e Saúde", name: "Técnico em Gerência em Saúde", ...TIER_3_PRICING, active: true },
  { id: "tc-46", category: "Ambiente e Saúde", name: "Técnico em Imobilizações Ortopédicas", ...TIER_3_PRICING, active: true },
  { id: "tc-47", category: "Ambiente e Saúde", name: "Técnico em Meio Ambiente", ...TIER_3_PRICING, active: true },
  { id: "tc-48", category: "Ambiente e Saúde", name: "Técnico em Nutrição e Dietética", ...TIER_3_PRICING, active: true },
  { id: "tc-49", category: "Ambiente e Saúde", name: "Técnico em Radiologia", ...TIER_3_PRICING, active: true },
  { id: "tc-50", category: "Ambiente e Saúde", name: "Técnico em Saúde Bucal", ...TIER_3_PRICING, active: true },
  { id: "tc-51", category: "Ambiente e Saúde", name: "Técnico em Veterinária", ...TIER_3_PRICING, active: true },
  { id: "tc-52", category: "Ambiente e Saúde", name: "Técnico em Vigilância em Saúde", ...TIER_3_PRICING, active: true },

  // Turismo, Hospitalidade e Lazer (2)
  { id: "tc-53", category: "Turismo, Hospitalidade e Lazer", name: "Técnico em Gastronomia", ...TIER_1_PRICING, active: true },
  { id: "tc-54", category: "Turismo, Hospitalidade e Lazer", name: "Técnico em Guia de Turismo", ...TIER_1_PRICING, active: true },

  // Desenvolvimento Educacional e Social (1)
  { id: "tc-55", category: "Desenvolvimento Educacional e Social", name: "Técnico em Intérprete e Tradução em Libras", ...TIER_1_PRICING, active: true },

  // Segurança (3)
  { id: "tc-56", category: "Segurança", name: "Técnico em Defesa Civil", ...TIER_1_PRICING, active: true },
  { id: "tc-57", category: "Segurança", name: "Técnico em Prevenção e Combate a Incêndio", ...TIER_2_PRICING, active: true },
  { id: "tc-58", category: "Segurança", name: "Técnico em Segurança do Trabalho", ...TIER_2_PRICING, active: true },

  // Transporte (1)
  { id: "tc-59", category: "Transporte", name: "Técnico em Trânsito", ...TIER_1_PRICING, active: true },
];

const STORAGE_KEY = "unicv_technical_competence_courses_v2";

export function loadTechnicalCompetenceCourses(): TechnicalCompetenceCourse[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_TECHNICAL_COMPETENCE_COURSES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TECHNICAL_COMPETENCE_COURSES;
  } catch {
    return INITIAL_TECHNICAL_COMPETENCE_COURSES;
  }
}

export function saveTechnicalCompetenceCourses(courses: TechnicalCompetenceCourse[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    window.dispatchEvent(new Event("technicalCompetenceCoursesUpdated"));
  } catch (e) {
    console.error("Erro ao salvar cursos de técnico por competência no localStorage:", e);
  }
}
