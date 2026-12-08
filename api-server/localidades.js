// Proxy server-side para municípios do IBGE (evita CORS e bloqueio de CSP no browser)
// Uso: GET /api/localidades?uf=AM

const VALID_UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]);

const ufCache = new Map();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  const url = new URL(request.url, "http://localhost");
  const uf = String(url.searchParams.get("uf") || request.query?.uf || "")
    .trim()
    .toUpperCase();

  if (!VALID_UFS.has(uf)) {
    return response.status(400).json({ error: "Parâmetro 'uf' inválido. Informe uma sigla de estado brasileiro (ex: AM)." });
  }

  const cached = ufCache.get(uf);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    response.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    return response.status(200).json({ uf, cities: cached.cities });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "unicv-flores-site-api/1.0",
        },
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      throw new Error(`IBGE HTTP ${res.status}`);
    }

    const raw = await res.json();
    const cities = Array.isArray(raw)
      ? raw
          .map((item) => String(item?.nome || "").trim())
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b, "pt-BR"))
      : [];

    if (cities.length > 0) {
      ufCache.set(uf, { cities, time: Date.now() });
    }

    response.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    return response.status(200).json({ uf, cities });
  } catch (err) {
    if (cached?.cities?.length) {
      response.setHeader("Cache-Control", "public, s-maxage=3600");
      return response.status(200).json({ uf, cities: cached.cities });
    }
    const message = err instanceof Error ? err.message : "Falha ao consultar localidades do IBGE.";
    return response.status(502).json({ error: message });
  } finally {
    clearTimeout(timeoutId);
  }
}
