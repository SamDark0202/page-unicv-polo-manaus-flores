export type BrazilianState = {
  uf: string;
  name: string;
};

export const BRAZILIAN_STATES: BrazilianState[] = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
];

export const COUNTRIES: string[] = [
  "Brasil",
  "Afeganistão",
  "África do Sul",
  "Alemanha",
  "Angola",
  "Argentina",
  "Austrália",
  "Áustria",
  "Bélgica",
  "Bolívia",
  "Cabo Verde",
  "Canadá",
  "Chile",
  "China",
  "Colômbia",
  "Coreia do Sul",
  "Costa Rica",
  "Cuba",
  "Dinamarca",
  "Equador",
  "Egito",
  "El Salvador",
  "Espanha",
  "Estados Unidos",
  "Filipinas",
  "Finlândia",
  "França",
  "Grécia",
  "Guatemala",
  "Guiana",
  "Guiana Francesa",
  "Guiné-Bissau",
  "Haiti",
  "Holanda",
  "Honduras",
  "Índia",
  "Inglaterra",
  "Irlanda",
  "Israel",
  "Itália",
  "Japão",
  "Líbano",
  "México",
  "Moçambique",
  "Nicarágua",
  "Nigéria",
  "Noruega",
  "Nova Zelândia",
  "Panamá",
  "Paraguai",
  "Peru",
  "Polônia",
  "Portugal",
  "Reino Unido",
  "República Dominicana",
  "Rússia",
  "São Tomé e Príncipe",
  "Senegal",
  "Síria",
  "Suécia",
  "Suíça",
  "Suriname",
  "Timor-Leste",
  "Turquia",
  "Ucrânia",
  "Uruguai",
  "Venezuela",
  "Outro",
];

export const COR_RACA_OPTIONS = [
  "Branca",
  "Preta",
  "Parda",
  "Amarela",
  "Indígena",
] as const;

export const ESTADO_CIVIL_OPTIONS = [
  "Solteiro(a)",
  "Casado(a)",
  "União Estável",
  "Divorciado(a)",
  "Viúvo(a)",
] as const;

export const NECESSIDADES_ESPECIAIS_OPTIONS = [
  "Não Possui Deficiência",
  "Baixa Visão",
  "Cegueira",
  "Surdez",
  "Auditiva",
  "Física",
  "Surdocegueira",
  "Múltipla",
  "Intelectual/Mental",
  "Deficiente Surdo Mudo",
  "Deficiência Motora",
] as const;

export const VENCIMENTO_DIAS_OPTIONS = [5, 10, 15, 20, 25, 30] as const;

// Cache em memória de cidades por UF para evitar chamadas repetidas
const citiesCache = new Map<string, string[]>();

export async function fetchCitiesByStateUf(uf: string): Promise<string[]> {
  const normalizedUf = String(uf || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalizedUf)) return [];

  const cached = citiesCache.get(normalizedUf);
  if (cached) return cached;

  const res = await fetch(`/api/localidades?uf=${encodeURIComponent(normalizedUf)}`, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error("Não foi possível carregar as cidades deste estado.");
  }

  const data = (await res.json()) as { cities?: string[] };
  const cities = Array.isArray(data?.cities) ? data.cities : [];
  citiesCache.set(normalizedUf, cities);
  return cities;
}
