import { createClient } from "@supabase/supabase-js";

const STORAGE_BUCKET = "matriculas-documentos";
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_WEBHOOK_BASE64_BYTES = 3.5 * 1024 * 1024; // 3.5 MB para envio inline em Base64 no Make
const SIGNED_URL_EXPIRES_SECONDS = 7 * 24 * 60 * 60; // 7 dias
const ALLOWED_VENCIMENTO_DIAS = new Set([5, 10, 15, 20, 25, 30]);
const DEFAULT_PUBLIC_SITE_URL = "https://www.unicivepoloam.com.br";
const DEFAULT_PUBLIC_API_URL = "https://api.unicivepoloam.com.br";

function sanitizeString(str = "", maxLen = 300) {
  return String(str || "")
    .trim()
    .replace(/[<>]/g, "")
    .slice(0, maxLen);
}

function escapeHtml(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function onlyDigits(val = "") {
  return String(val || "").replace(/\D/g, "");
}

function isEmailValid(email = "") {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isValidCpf(raw = "") {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(digits[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === Number(digits[10]);
}

function roundCurrency(value) {
  return Math.round(Number(value) * 100) / 100;
}

function formatBRL(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "R$ 0,00";
  return num.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDatePtBr(isoDate = "") {
  const clean = String(isoDate || "").trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  return clean || "Não informado";
}

function formatNowManaus() {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Manaus",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

function getTodayManausIso() {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Manaus",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback abaixo
  }
  return new Date().toISOString().slice(0, 10);
}

function addDaysToIso(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function generateProtocolo() {
  const datePart = getTodayManausIso().replace(/-/g, "");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `GRAD-${datePart}-${suffix}`;
}

async function sha256Hex(value) {
  const encoded = new TextEncoder().encode(String(value || ""));
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function uint8ArrayToBase64(bytes) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function checkOriginAllowed(request) {
  const allowedRaw = String(process.env.ALLOWED_ORIGIN || "").trim();
  const origin = String(request.headers?.origin || "").trim();
  if (!allowedRaw || !origin) return true;
  if (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) return true;

  const allowedList = allowedRaw
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, "").toLowerCase())
    .filter(Boolean);

  const normalizedOrigin = origin.replace(/\/+$/, "").toLowerCase();
  return allowedList.some((allowed) => {
    if (allowed === normalizedOrigin) return true;
    // Permite com ou sem www para o mesmo domínio
    const stripWww = (u) => u.replace("://www.", "://");
    return stripWww(allowed) === stripWww(normalizedOrigin);
  });
}

function normalizeAllowedLocalOrigin(value = "") {
  const trimmed = String(value || "").trim().replace(/\/+$/, "");
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/i.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return null;
  }
}

function normalizeAllowedProductionOrigin(value = "", defaultSiteUrl = DEFAULT_PUBLIC_SITE_URL) {
  const trimmed = String(value || "").trim().replace(/\/+$/, "");
  if (!trimmed || !/^https:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const defaultHost = new URL(defaultSiteUrl).hostname.toLowerCase().replace(/^www\./, "");
    const cleanHost = host.replace(/^www\./, "");
    if (cleanHost === defaultHost || cleanHost === "unicivepoloam.com.br" || host.endsWith(".vercel.app")) {
      return parsed.origin;
    }
  } catch {
    return null;
  }
  return null;
}

function resolveCheckoutReturnSite(request, bodyReturnOrigin, defaultSiteUrl) {
  const candidates = [];

  const originHeader = String(request.headers?.origin || "").trim();
  if (originHeader) candidates.push(originHeader);

  const refererHeader = String(request.headers?.referer || "").trim();
  if (refererHeader) {
    try {
      candidates.push(new URL(refererHeader).origin);
    } catch {
      // ignora referer inválido
    }
  }

  if (bodyReturnOrigin) candidates.push(String(bodyReturnOrigin).trim());

  for (const candidate of candidates) {
    const localOrigin = normalizeAllowedLocalOrigin(candidate);
    if (localOrigin) {
      return { origin: localOrigin, isLocal: true };
    }
  }

  for (const candidate of candidates) {
    const prodOrigin = normalizeAllowedProductionOrigin(candidate, defaultSiteUrl);
    if (prodOrigin) {
      return { origin: prodOrigin, isLocal: false };
    }
  }

  return { origin: defaultSiteUrl, isLocal: false };
}

async function readMultipart(request) {
  // Cloudflare Worker (Web Request nativo em request.rawRequest)
  if (request.rawRequest && typeof request.rawRequest.formData === "function") {
    return request.rawRequest.formData();
  }

  // Node.js IncomingMessage (Vite dev)
  const contentType = String(request.headers?.["content-type"] || "");
  if (!contentType.includes("multipart/form-data")) {
    throw new Error("Content-Type deve ser multipart/form-data.");
  }

  const chunks = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBuffer = Buffer.concat(chunks);
  const webReq = new Request("http://localhost/api/graduacao-matricula", {
    method: "POST",
    headers: { "content-type": contentType },
    body: rawBuffer,
  });
  return webReq.formData();
}

function isPdfMagicBytes(bytes) {
  return (
    bytes &&
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function buildRow(label, value) {
  const display = value && String(value).trim() ? escapeHtml(String(value).trim()) : "Não informado";
  return `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;background-color:#f8fafc;color:#475569;font-size:13px;font-weight:700;width:36%;vertical-align:top;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;background-color:#ffffff;color:#0f172a;font-size:14px;font-weight:500;vertical-align:top;">
        ${display}
      </td>
    </tr>
  `;
}

function buildTeamEmailHtml(data) {
  const isAvista = data.formaPagamento === "avista";
  const badgeBg = isAvista ? "#dbeafe" : data.isentoPorCupom ? "#d1fae5" : "#fef3c7";
  const badgeColor = isAvista ? "#1d4ed8" : data.isentoPorCupom ? "#065f46" : "#92400e";
  const badgeText = isAvista
    ? "PAGAMENTO À VISTA (+5% OFF) — GERAR MATRÍCULA E ENVIAR LINK"
    : data.isentoPorCupom
    ? `TAXA ISENTA VIA CUPOM (${data.cupomCodigo}) — EFETIVAR MATRÍCULA NO BOLETO`
    : `BOLETO PARCELADO — AGUARDANDO TAXA DE MATRÍCULA (${formatBRL(data.taxaMatricula)})`;

  const actionInstruction = isAvista
    ? `O aluno optou pelo pagamento À VISTA (${formatBRL(data.valorTotal)} com prazo até ${formatDatePtBr(data.prazoPagamentoAvista)})${data.cupomCodigo ? ` com cupom ${data.cupomCodigo}` : ""}. Gerar a matrícula internamente e enviar o link de pagamento à vista pelo WhatsApp oficial e e-mail do aluno.`
    : data.isentoPorCupom
    ? `O aluno escolheu Boleto em ${data.parcelas}x de ${formatBRL(data.valorParcela)} (1ª mensalidade em ${formatDatePtBr(data.dataPrimeiraMensalidade)}, vencimento dia ${data.diaVencimentoMensalidades}) com ISENÇÃO TOTAL da taxa de matrícula pelo cupom ${data.cupomCodigo}. Cadastrar o aluno no sistema oficial e enviar o acesso ao portal.`
    : `O aluno escolheu Boleto em ${data.parcelas}x de ${formatBRL(data.valorParcela)} (1ª mensalidade em ${formatDatePtBr(data.dataPrimeiraMensalidade)}, vencimento dia ${data.diaVencimentoMensalidades}) e foi direcionado ao Mercado Pago Checkout Pro para pagar a taxa de ${formatBRL(data.taxaMatricula)}.`;

  const waMsg = isAvista
    ? `Olá, ${data.nome}! Recebemos sua solicitação de matrícula à vista no curso ${data.cursoNome} (Protocolo ${data.protocolo}) pela Unicive Polo Manaus Flores. Estamos gerando sua matrícula e já vamos enviar seu link de pagamento à vista (${formatBRL(data.valorTotal)})!`
    : `Olá, ${data.nome}! Recebemos sua ficha e documentos para o curso ${data.cursoNome} (Protocolo ${data.protocolo}) pela Unicive Polo Manaus Flores. Qualquer dúvida sobre a taxa de matrícula, estamos à disposição!`;

  const studentWaUrl = `https://wa.me/55${data.celularDigitos}?text=${encodeURIComponent(waMsg)}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" border="0" style="max-width:660px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#11493c 100%);background-color:#11493c;padding:28px;">
              <span style="display:inline-block;background-color:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                Nova Matrícula de Graduação • ${escapeHtml(data.protocolo)}
              </span>
              <h1 style="margin:12px 0 4px 0;color:#ffffff;font-size:22px;font-weight:800;">
                ${escapeHtml(data.cursoNome)}
              </h1>
              <p style="margin:0;color:#cbd5e1;font-size:13px;">
                ${escapeHtml(data.modalidadeLabel)} (${escapeHtml(data.modalidadeEntregaLabel)}) &bull; Recebido em ${escapeHtml(data.dataEnvioBr)} (Manaus)
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 28px 8px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <span style="display:inline-block;background-color:${badgeBg};color:${badgeColor};font-size:11px;font-weight:800;padding:5px 12px;border-radius:999px;margin-bottom:10px;">
                      ${escapeHtml(badgeText)}
                    </span>
                    <p style="margin:0 0 14px 0;font-size:13px;line-height:1.55;color:#1e293b;">
                      ${escapeHtml(actionInstruction)}
                    </p>
                    <div>
                      <a href="${studentWaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:8px;margin-right:8px;margin-bottom:8px;">
                        Chamar ${escapeHtml(data.primeiroNome)} no WhatsApp
                      </a>
                      ${
                        data.documentosPdfUrl
                          ? `<a href="${escapeHtml(data.documentosPdfUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#0f172a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:8px;margin-bottom:8px;">Baixar PDF Único de Documentos (7 dias)</a>`
                          : ""
                      }
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #10b981;padding-left:10px;">
                1. Curso, Polo e Condição de Pagamento
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Protocolo", data.protocolo)}
                ${buildRow("Curso", data.cursoNome)}
                ${buildRow("Modalidade", `${data.modalidadeLabel} — ${data.modalidadeEntregaLabel}`)}
                ${data.poloSemipresencial ? buildRow("Polo Semipresencial", data.poloSemipresencial) : ""}
                ${buildRow("Forma de Pagamento", data.formaPagamentoDescricao)}
                ${buildRow("Valor da Parcela", formatBRL(data.valorParcela))}
                ${buildRow("Valor Total", formatBRL(data.valorTotal))}
                ${
                  data.cupomCodigo
                    ? buildRow(
                        "Cupom Aplicado",
                        `${data.cupomCodigo}${
                          data.cupomDescontoTaxa > 0
                            ? ` (-${formatBRL(data.cupomDescontoTaxa)} na taxa)`
                            : data.cupomDescontoCurso > 0
                            ? ` (-${formatBRL(data.cupomDescontoCurso)} no curso)`
                            : ""
                        }`
                      )
                    : ""
                }
                ${
                  isAvista
                    ? buildRow("Prazo de Pagamento À Vista (7 dias)", `Até ${formatDatePtBr(data.prazoPagamentoAvista)}`)
                    : buildRow("1ª Mensalidade", formatDatePtBr(data.dataPrimeiraMensalidade)) +
                      buildRow("Dia Preferencial de Vencimento", `Todo dia ${data.diaVencimentoMensalidades}`) +
                      buildRow(
                        "Taxa de Matrícula",
                        data.isentoPorCupom
                          ? `Isenta via cupom ${data.cupomCodigo}`
                          : `${formatBRL(data.taxaMatricula)} (Aguardando pagamento)`
                      )
                }
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #2563eb;padding-left:10px;">
                2. Dados do Aluno
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Nome Completo", data.nome)}
                ${buildRow("CPF", data.cpf)}
                ${buildRow("E-mail", data.email)}
                ${buildRow("Celular / WhatsApp", data.celular)}
                ${buildRow("RG / Órgão Expedidor", `${data.rg} — ${data.orgaoExpedidor}`)}
                ${buildRow("Data de Nascimento", formatDatePtBr(data.dataNascimento))}
                ${buildRow("Sexo", data.sexo)}
                ${buildRow("Cor/Raça", data.corRaca)}
                ${buildRow("Estado Civil", data.estadoCivil)}
                ${buildRow("Nacionalidade", data.nacionalidade)}
                ${buildRow("Naturalidade", `${data.cidadeNaturalidade} / ${data.estadoNaturalidade}`)}
                ${buildRow("Nome da Mãe", data.nomeMae)}
                ${buildRow("Nome do Pai", data.nomePai || "Não informado")}
                ${buildRow("Necessidades Especiais", data.necessidadesEspeciais)}
                ${buildRow("Origem Escola Pública (Ensino Médio)", data.origemEscolaPublica ? "Sim (Escola Pública)" : "Não (Escola Particular)")}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #f59e0b;padding-left:10px;">
                3. Endereço do Estudante
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("CEP", data.cep)}
                ${buildRow("Endereço", `${data.endereco}, Nº ${data.numero}`)}
                ${buildRow("Complemento", data.complemento || "Não informado")}
                ${buildRow("Bairro", data.bairro)}
                ${buildRow("Cidade / Estado / País", `${data.cidade} / ${data.estado} — ${data.pais}`)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 24px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #8b5cf6;padding-left:10px;">
                4. Documentos Unificados & LGPD
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Documentos no PDF Único", data.documentosIncluidos.join(", "))}
                ${buildRow("Arquivo Consolidado", data.documentosPdfFilename)}
                ${buildRow("Consentimento LGPD", `Aceito em ${data.dataEnvioBr} (v1.0-2026)`)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                Notificação segura gerada pelo portal <strong>Unicive Polo Manaus Flores</strong>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildStudentEmailHtml(data) {
  const isAvista = data.formaPagamento === "avista";
  const poloWaMsg = encodeURIComponent(
    `Olá! Meu nome é ${data.nome} e enviei minha matrícula para ${data.cursoNome} (Protocolo ${data.protocolo}). Gostaria de falar com a equipe do polo!`
  );
  const poloWaUrl = `https://wa.me/559220201260?text=${poloWaMsg}`;

  const mainHighlight = isAvista
    ? `Estamos gerando a sua matrícula para <strong>${escapeHtml(data.cursoNome)}</strong> e em breve o <strong>link de pagamento à vista (${escapeHtml(formatBRL(data.valorTotal))})</strong> será enviado pelo nosso WhatsApp oficial e por este e-mail. O prazo de pagamento é de 7 dias (até ${escapeHtml(formatDatePtBr(data.prazoPagamentoAvista))}).`
    : `Recebemos sua ficha e documentação para <strong>${escapeHtml(data.cursoNome)}</strong>! Assim que a taxa de matrícula de <strong>${escapeHtml(formatBRL(data.taxaMatricula))}</strong> for confirmada pelo Mercado Pago, nossa equipe dará andamento ao seu registro acadêmico e enviará seus dados de acesso.`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#11493c 100%);background-color:#11493c;padding:30px 26px;text-align:center;">
              <span style="display:inline-block;background-color:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:6px 14px;border-radius:999px;">
                Protocolo ${escapeHtml(data.protocolo)}
              </span>
              <h1 style="margin:14px 0 6px 0;color:#ffffff;font-size:24px;font-weight:800;">
                Parabéns, ${escapeHtml(data.primeiroNome)}!
              </h1>
              <p style="margin:0;color:#cbd5e1;font-size:14px;">
                Recebemos sua solicitação de matrícula na Unicive Polo Manaus Flores.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:26px;">
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.65;color:#1e293b;">
                Olá, <strong>${escapeHtml(data.nome)}</strong>!
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:18px 20px;font-size:14px;line-height:1.6;color:#1e293b;">
                    ${mainHighlight}
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;margin-bottom:22px;">
                ${buildRow("Protocolo", data.protocolo)}
                ${buildRow("Curso", data.cursoNome)}
                ${buildRow("Modalidade", `${data.modalidadeLabel} — ${data.modalidadeEntregaLabel}`)}
                ${data.poloSemipresencial ? buildRow("Polo Presencial", data.poloSemipresencial) : ""}
                ${buildRow("Condição Escolhida", data.formaPagamentoDescricao)}
                ${buildRow("Valor Total", formatBRL(data.valorTotal))}
              </table>

              <div style="text-align:center;padding-bottom:8px;">
                <a href="${poloWaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 24px;border-radius:10px;">
                  Falar com o Polo no WhatsApp
                </a>
              </div>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 24px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                <strong>Unicive Polo Manaus Flores</strong> &bull; WhatsApp Oficial: (92) 2020-1260
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function calculateCouponDiscountAmount(baseAmount, tipoDesconto, valorDesconto) {
  const base = Number(baseAmount || 0);
  const val = Number(valorDesconto || 0);
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(val) || val <= 0) return 0;
  if (tipoDesconto === "percentual") {
    return roundCurrency(Math.min(base, base * (Math.min(100, val) / 100)));
  }
  return roundCurrency(Math.min(base, val));
}

async function evaluateCouponForCourse({
  supabaseAdmin,
  rawCode,
  course,
  formaPagamento,
  parcelasSolicitadas,
}) {
  const normalizedCode = sanitizeString(rawCode || "", 40).toUpperCase().replace(/\s+/g, "");
  if (!normalizedCode) {
    return { valid: false, error: "Informe um código de cupom." };
  }

  const { data: coupon, error: couponError } = await supabaseAdmin
    .from("graduacao_cupons")
    .select("id, codigo, descricao, tipo_desconto, valor_desconto, aplicar_em, uso_maximo, usos_atuais, valido_de, valido_ate, ativo")
    .eq("codigo", normalizedCode)
    .maybeSingle();

  if (couponError || !coupon) {
    return { valid: false, error: "Cupom não encontrado ou inválido." };
  }

  if (!coupon.ativo) {
    return { valid: false, error: "Este cupom não está ativo no momento." };
  }

  const nowMs = Date.now();
  if (coupon.valido_de && new Date(coupon.valido_de).getTime() > nowMs) {
    return { valid: false, error: "Este cupom ainda não entrou em vigência." };
  }
  if (coupon.valido_ate && new Date(coupon.valido_ate).getTime() < nowMs) {
    return { valid: false, error: "Este cupom está expirado." };
  }
  if (coupon.uso_maximo !== null && coupon.uso_maximo !== undefined && Number(coupon.usos_atuais || 0) >= Number(coupon.uso_maximo)) {
    return { valid: false, error: "Este cupom atingiu o limite máximo de utilizações." };
  }

  if (coupon.aplicar_em === "taxa_matricula" && formaPagamento !== "boleto_parcelado") {
    return { valid: false, error: "Este cupom se aplica apenas à taxa de matrícula (Parcelado no Boleto)." };
  }
  if (coupon.aplicar_em === "curso_boleto" && formaPagamento !== "boleto_parcelado") {
    return { valid: false, error: "Este cupom é válido apenas para o pagamento Parcelado no Boleto." };
  }
  if (coupon.aplicar_em === "curso_avista" && formaPagamento !== "avista") {
    return { valid: false, error: "Este cupom é válido apenas para o pagamento À Vista." };
  }

  const maxParcelas = Number(course.parcelas_boleto || 36);
  const mensalidadeOficial = Number(course.valor_mensalidade_boleto || 0);
  const boletoTotalOficial = roundCurrency(mensalidadeOficial * maxParcelas);
  const valorAvistaOficial =
    course.valor_avista && Number(course.valor_avista) > 0
      ? roundCurrency(Number(course.valor_avista))
      : roundCurrency(boletoTotalOficial * 0.95);
  const taxaMatriculaBase =
    course.taxa_matricula !== null && course.taxa_matricula !== undefined
      ? roundCurrency(Number(course.taxa_matricula))
      : 99.0;

  const clampedParcelas = Math.min(
    maxParcelas,
    Math.max(1, Number.isFinite(Number(parcelasSolicitadas)) && Number(parcelasSolicitadas) > 0 ? Math.round(Number(parcelasSolicitadas)) : maxParcelas)
  );

  let descontoTaxa = 0;
  let descontoCurso = 0;
  let taxaFinal = formaPagamento === "avista" ? 0 : taxaMatriculaBase;
  let valorTotalFinal = formaPagamento === "avista" ? valorAvistaOficial : boletoTotalOficial;
  let valorParcelaFinal =
    formaPagamento === "avista"
      ? valorAvistaOficial
      : clampedParcelas === maxParcelas
      ? roundCurrency(mensalidadeOficial)
      : roundCurrency(boletoTotalOficial / clampedParcelas);

  if (coupon.aplicar_em === "taxa_matricula") {
    descontoTaxa = calculateCouponDiscountAmount(taxaMatriculaBase, coupon.tipo_desconto, coupon.valor_desconto);
    taxaFinal = roundCurrency(Math.max(0, taxaMatriculaBase - descontoTaxa));
  } else if (coupon.aplicar_em === "curso_avista") {
    descontoCurso = calculateCouponDiscountAmount(valorAvistaOficial, coupon.tipo_desconto, coupon.valor_desconto);
    valorTotalFinal = roundCurrency(Math.max(0, valorAvistaOficial - descontoCurso));
    valorParcelaFinal = valorTotalFinal;
  } else if (coupon.aplicar_em === "curso_boleto") {
    descontoCurso = calculateCouponDiscountAmount(boletoTotalOficial, coupon.tipo_desconto, coupon.valor_desconto);
    valorTotalFinal = roundCurrency(Math.max(0, boletoTotalOficial - descontoCurso));
    valorParcelaFinal = roundCurrency(valorTotalFinal / clampedParcelas);
  }

  return {
    valid: true,
    coupon,
    codigo: coupon.codigo,
    descricao: coupon.descricao || null,
    tipoDesconto: coupon.tipo_desconto,
    valorDesconto: Number(coupon.valor_desconto),
    aplicarEm: coupon.aplicar_em,
    descontoTaxa,
    taxaFinal,
    descontoCurso,
    parcelas: formaPagamento === "avista" ? 1 : clampedParcelas,
    valorParcelaFinal,
    valorTotalFinal,
    isentoTaxa: formaPagamento === "boleto_parcelado" && taxaFinal === 0,
  };
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  // GET ?mp_return=1 (ponte HTTPS -> localhost em dev), ?cep=... ou ?ref=...
  if (request.method === "GET") {
    const url = new URL(request.url, "http://localhost");
    if (url.searchParams.get("mp_return") === "1") {
      const defaultSiteUrl = String(process.env.PUBLIC_SITE_URL || DEFAULT_PUBLIC_SITE_URL).replace(/\/+$/, "");
      const localOrigin = normalizeAllowedLocalOrigin(url.searchParams.get("local_origin") || "");
      const targetOrigin = localOrigin || defaultSiteUrl;

      const forwardParams = new URLSearchParams(url.searchParams);
      forwardParams.delete("mp_return");
      forwardParams.delete("local_origin");

      const queryString = forwardParams.toString();
      const targetUrl = `${targetOrigin}/graduacao/matricula/confirmacao${queryString ? `?${queryString}` : ""}`;
      response.setHeader("Location", targetUrl);
      return response.status(302).end();
    }

    const cepParam = onlyDigits(url.searchParams.get("cep") || request.query?.cep || "");
    const refParam = sanitizeString(url.searchParams.get("ref") || request.query?.ref || "", 60);
    const cupomParam = sanitizeString(url.searchParams.get("cupom") || request.query?.cupom || "", 40);

    if (cupomParam) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return response.status(500).json({ error: "Supabase não configurado." });
      }
      const courseIdParam = sanitizeString(url.searchParams.get("courseId") || request.query?.courseId || "", 80);
      const formaPagamentoParam =
        String(url.searchParams.get("formaPagamento") || request.query?.formaPagamento || "boleto_parcelado") === "avista"
          ? "avista"
          : "boleto_parcelado";
      const parcelasParam = Number(url.searchParams.get("parcelas") || request.query?.parcelas || 0);

      if (!courseIdParam) {
        return response.status(400).json({ valid: false, error: "Selecione um curso antes de aplicar o cupom." });
      }

      const { data: courseRow, error: courseErr } = await supabaseAdmin
        .from("courses")
        .select("id, nome_curso, valor_mensalidade_boleto, parcelas_boleto, valor_avista, taxa_matricula, ativo")
        .eq("id", courseIdParam)
        .maybeSingle();

      if (courseErr || !courseRow || !courseRow.ativo) {
        return response.status(404).json({ valid: false, error: "Curso não encontrado." });
      }

      const evaluation = await evaluateCouponForCourse({
        supabaseAdmin,
        rawCode: cupomParam,
        course: courseRow,
        formaPagamento: formaPagamentoParam,
        parcelasSolicitadas: parcelasParam,
      });

      if (!evaluation.valid) {
        return response.status(400).json({ valid: false, error: evaluation.error });
      }

      return response.status(200).json({
        valid: true,
        codigo: evaluation.codigo,
        descricao: evaluation.descricao,
        tipoDesconto: evaluation.tipoDesconto,
        valorDesconto: evaluation.valorDesconto,
        aplicarEm: evaluation.aplicarEm,
        descontoTaxa: evaluation.descontoTaxa,
        taxaFinal: evaluation.taxaFinal,
        descontoCurso: evaluation.descontoCurso,
        parcelas: evaluation.parcelas,
        valorParcelaFinal: evaluation.valorParcelaFinal,
        valorTotalFinal: evaluation.valorTotalFinal,
        isentoTaxa: evaluation.isentoTaxa,
      });
    }

    if (cepParam) {
      if (cepParam.length !== 8) {
        return response.status(400).json({ error: "Informe um CEP válido com 8 dígitos." });
      }
      try {
        // BrasilAPI funciona com alta confiabilidade em Cloudflare Workers; ViaCEP como fallback
        const brasilRes = await fetch(`https://brasilapi.com.br/api/cep/v1/${cepParam}`, {
          headers: { Accept: "application/json", "User-Agent": "unicv-flores-api/1.0" },
        }).catch(() => null);

        if (brasilRes && brasilRes.ok) {
          const bData = await brasilRes.json();
          return response.status(200).json({
            cep: bData.cep || cepParam,
            rua: bData.street || "",
            bairro: bData.neighborhood || "",
            cidade: bData.city || "",
            estado: bData.state || "",
          });
        }

        const viaCepRes = await fetch(`https://viacep.com.br/ws/${cepParam}/json/`, {
          headers: { Accept: "application/json", "User-Agent": "unicv-flores-api/1.0" },
        });
        if (!viaCepRes.ok) {
          return response.status(502).json({ error: "Não foi possível consultar o CEP no momento." });
        }
        const viaCepData = await viaCepRes.json();
        if (viaCepData.erro) {
          return response.status(404).json({ error: "CEP não encontrado." });
        }
        return response.status(200).json({
          cep: viaCepData.cep || cepParam,
          rua: viaCepData.logradouro || "",
          bairro: viaCepData.bairro || "",
          cidade: viaCepData.localidade || "",
          estado: viaCepData.uf || "",
        });
      } catch {
        return response.status(502).json({ error: "Falha ao consultar o serviço de CEP." });
      }
    }

    if (refParam) {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return response.status(500).json({ error: "Supabase não configurado." });
      }
      const { data, error } = await supabaseAdmin
        .from("graduacao_matriculas")
        .select(
          "protocolo, nome, curso_nome, modalidade, forma_pagamento, valor_total, prazo_pagamento_avista, polo_semipresencial, mp_status"
        )
        .eq("protocolo", refParam)
        .maybeSingle();

      if (error || !data) {
        return response.status(404).json({ error: "Protocolo de matrícula não encontrado." });
      }

      // Retorna somente resumo não sensível (sem CPF, RG, e-mail, endereço ou documentos)
      return response.status(200).json({
        protocolo: data.protocolo,
        primeiroNome: String(data.nome || "").split(" ")[0] || "Estudante",
        cursoNome: data.curso_nome,
        modalidade: data.modalidade,
        formaPagamento: data.forma_pagamento,
        valorTotal: Number(data.valor_total || 0),
        prazoPagamentoAvista: data.prazo_pagamento_avista,
        poloSemipresencial: data.polo_semipresencial,
        mpStatus: data.mp_status,
      });
    }

    return response.status(400).json({ error: "Informe 'cep' ou 'ref'." });
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  if (!checkOriginAllowed(request)) {
    return response.status(403).json({ error: "Origem não autorizada para envio de matrícula." });
  }

  try {
    const formData = await readMultipart(request);
    const rawPayload = formData.get("payload");
    const pdfEntry = formData.get("documentos_pdf");

    if (typeof rawPayload !== "string" || !rawPayload.trim()) {
      return response.status(400).json({ error: "Dados da matrícula ausentes." });
    }

    let body;
    try {
      body = JSON.parse(rawPayload);
    } catch {
      return response.status(400).json({ error: "JSON dos dados da matrícula inválido." });
    }

    // Camada 1: Honeypot anti-bot
    if (body.website_hp && String(body.website_hp).trim().length > 0) {
      return response.status(200).json({ success: true, botBlocked: true, protocolo: "BOT-IGNORED" });
    }

    // Camada 2: Bloqueio contra script injection
    if (/(<script|javascript:|on\w+\s*=)/i.test(rawPayload)) {
      return response.status(400).json({ error: "Conteúdo inválido detectado nos dados enviados." });
    }

    // Camada 3: Validação do PDF único
    if (!pdfEntry || typeof pdfEntry.arrayBuffer !== "function") {
      return response.status(400).json({ error: "O arquivo PDF consolidado de documentos é obrigatório." });
    }

    const pdfBytes = new Uint8Array(await pdfEntry.arrayBuffer());
    if (pdfBytes.byteLength === 0 || pdfBytes.byteLength > MAX_PDF_BYTES) {
      return response.status(400).json({ error: "O PDF de documentos deve ter entre 1 byte e 15 MB." });
    }
    if (!isPdfMagicBytes(pdfBytes)) {
      return response.status(400).json({ error: "Arquivo de documentos inválido. Apenas PDF válido é aceito." });
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return response.status(500).json({ error: "Serviço de banco de dados não configurado." });
    }

    // Camada 4: Sanitização e validação estrita dos campos
    const courseId = sanitizeString(body.courseId, 60);
    const cursoSlug = sanitizeString(body.cursoSlug, 160);

    const cep = sanitizeString(body.cep, 15);
    const cepDigitos = onlyDigits(cep);
    const pais = sanitizeString(body.pais || "Brasil", 80);
    const estado = sanitizeString(body.estado, 60);
    const cidade = sanitizeString(body.cidade, 120);
    const endereco = sanitizeString(body.endereco, 180);
    const bairro = sanitizeString(body.bairro, 120);
    const numero = sanitizeString(body.numero, 30);
    const complemento = sanitizeString(body.complemento, 120);

    const cpf = sanitizeString(body.cpf, 20);
    const cpfDigitos = onlyDigits(cpf);
    const nome = sanitizeString(body.nome, 140);
    const email = sanitizeString(body.email, 140).toLowerCase();
    const celular = sanitizeString(body.celular, 25);
    const celularDigitos = onlyDigits(celular);
    const rg = sanitizeString(body.rg, 30);
    const orgaoExpedidor = sanitizeString(body.orgaoExpedidor, 40);
    const dataNascimento = sanitizeString(body.dataNascimento, 20);
    const sexo = sanitizeString(body.sexo, 20);
    const corRaca = sanitizeString(body.corRaca, 40);
    const estadoCivil = sanitizeString(body.estadoCivil, 40);
    const nacionalidade = sanitizeString(body.nacionalidade, 80);
    const estadoNaturalidade = sanitizeString(body.estadoNaturalidade, 80);
    const cidadeNaturalidade = sanitizeString(body.cidadeNaturalidade, 120);
    const nomeMae = sanitizeString(body.nomeMae, 140);
    const nomePai = sanitizeString(body.nomePai, 140);
    const necessidadesEspeciais = sanitizeString(body.necessidadesEspeciais, 80);
    const origemEscolaPublica = Boolean(body.origemEscolaPublica);

    const poloSemipresencial = sanitizeString(body.poloSemipresencial || "", 180) || null;
    const formaPagamento = body.formaPagamento === "avista" ? "avista" : "boleto_parcelado";
    const parcelasSolicitadas = Number(body.parcelas || 1);
    const dataPrimeiraMensalidade = sanitizeString(body.dataPrimeiraMensalidade || "", 20) || null;
    const diaVencimentoMensalidades =
      formaPagamento === "boleto_parcelado" ? Number(body.diaVencimentoMensalidades || 0) : null;
    const lgpdAceito = body.lgpdAceito === true;
    const documentosIncluidos = Array.isArray(body.documentosIncluidos)
      ? body.documentosIncluidos.map((d) => sanitizeString(d, 100)).filter(Boolean)
      : [];

    const issues = [];
    if (!courseId && !cursoSlug) issues.push("Curso não identificado.");
    if (cepDigitos.length !== 8) issues.push("CEP inválido.");
    if (!pais || !estado || !cidade || !endereco || !bairro || !numero) {
      issues.push("Preencha todos os campos obrigatórios de endereço.");
    }
    if (!isValidCpf(cpfDigitos)) issues.push("CPF inválido.");
    if (nome.length < 3) issues.push("Nome completo inválido.");
    if (!isEmailValid(email)) issues.push("E-mail inválido.");
    if (celularDigitos.length !== 10 && celularDigitos.length !== 11) issues.push("Celular inválido.");
    if (!rg || !orgaoExpedidor || !dataNascimento) issues.push("RG, órgão expedidor e data de nascimento são obrigatórios.");
    if (sexo !== "Masculino" && sexo !== "Feminino") issues.push("Sexo inválido.");
    if (!corRaca || !estadoCivil || !nacionalidade || !estadoNaturalidade || !cidadeNaturalidade) {
      issues.push("Preencha cor/raça, estado civil, nacionalidade e naturalidade.");
    }
    if (nomeMae.length < 3) issues.push("Nome da mãe é obrigatório.");
    if (!necessidadesEspeciais) issues.push("Selecione a opção em Necessidades Especiais.");
    if (!lgpdAceito) issues.push("O aceite do Termo LGPD é obrigatório.");

    const todayIso = getTodayManausIso();
    const minDueIso = addDaysToIso(todayIso, -1); // tolerância fuso horário
    const maxDueIso = addDaysToIso(todayIso, 45);
    const prazoPagamentoAvista = formaPagamento === "avista" ? addDaysToIso(todayIso, 7) : null;

    if (formaPagamento === "boleto_parcelado") {
      if (!dataPrimeiraMensalidade || !/^\d{4}-\d{2}-\d{2}$/.test(dataPrimeiraMensalidade)) {
        issues.push("Informe uma data válida para a primeira mensalidade.");
      } else if (dataPrimeiraMensalidade < minDueIso || dataPrimeiraMensalidade > maxDueIso) {
        issues.push("A data da primeira mensalidade não pode ultrapassar 45 dias a partir da inscrição.");
      }
      if (!ALLOWED_VENCIMENTO_DIAS.has(diaVencimentoMensalidades)) {
        issues.push("Dia preferencial de vencimento inválido (escolha 5, 10, 15, 20, 25 ou 30).");
      }
    }

    if (issues.length > 0) {
      return response.status(400).json({ error: issues.join(" ") });
    }

    // Camada 5: Buscar curso oficial no Supabase (autoridade de preços e regras — anti-tampering!)
    let courseQuery = supabaseAdmin
      .from("courses")
      .select(
        "id, nome_curso, slug, modalidade, modalidade_entrega, valor_cheio, valor_mensalidade_boleto, parcelas_boleto, valor_avista, taxa_matricula, exige_carteirinha_funcional, ativo"
      )
      .limit(1);

    if (courseId) {
      courseQuery = courseQuery.eq("id", courseId);
    } else {
      courseQuery = courseQuery.eq("slug", cursoSlug);
    }

    const { data: course, error: courseError } = await courseQuery.maybeSingle();
    if (courseError || !course || !course.ativo) {
      return response.status(404).json({ error: "Curso selecionado não encontrado ou inativo." });
    }

    const isSemipresencial =
      course.modalidade_entrega === "semipresencial" || course.modalidade === "licenciatura";
    if (isSemipresencial && !poloSemipresencial) {
      return response.status(400).json({ error: "Selecione o polo semipresencial desejado." });
    }

    if (
      course.exige_carteirinha_funcional &&
      !documentosIncluidos.some((d) => /funcional|contracheque/i.test(d))
    ) {
      return response.status(400).json({
        error: "Este curso exige o envio da Carteira Funcional ou Contracheque recente (último mês).",
      });
    }

    // Recálculo oficial dos valores no servidor (+ validação opcional de cupom)
    const maxParcelas = Number(course.parcelas_boleto || 36);
    const mensalidadeOficial = Number(course.valor_mensalidade_boleto || 0);
    const boletoTotalOficial = roundCurrency(mensalidadeOficial * maxParcelas);
    const valorAvistaOficial =
      course.valor_avista && Number(course.valor_avista) > 0
        ? roundCurrency(Number(course.valor_avista))
        : roundCurrency(boletoTotalOficial * 0.95);
    const taxaMatriculaOficial =
      course.taxa_matricula !== null && course.taxa_matricula !== undefined
        ? roundCurrency(Number(course.taxa_matricula))
        : 99.0;

    let parcelasFinal = 1;
    let valorParcelaFinal = valorAvistaOficial;
    let valorTotalFinal = valorAvistaOficial;
    let taxaMatriculaFinal = formaPagamento === "avista" ? 0 : taxaMatriculaOficial;
    let cupomId = null;
    let cupomCodigo = null;
    let cupomDescontoTaxa = 0;
    let cupomDescontoCurso = 0;

    if (formaPagamento === "boleto_parcelado") {
      const clampedParcelas = Math.min(
        maxParcelas,
        Math.max(1, Number.isFinite(parcelasSolicitadas) ? Math.round(parcelasSolicitadas) : maxParcelas)
      );
      parcelasFinal = clampedParcelas;
      valorTotalFinal = boletoTotalOficial;
      valorParcelaFinal =
        clampedParcelas === maxParcelas
          ? roundCurrency(mensalidadeOficial)
          : roundCurrency(boletoTotalOficial / clampedParcelas);
    }

    const rawCupomCodigo = sanitizeString(body.cupomCodigo || "", 40).toUpperCase().replace(/\s+/g, "");
    if (rawCupomCodigo) {
      const couponEval = await evaluateCouponForCourse({
        supabaseAdmin,
        rawCode: rawCupomCodigo,
        course,
        formaPagamento,
        parcelasSolicitadas: parcelasFinal,
      });

      if (!couponEval.valid) {
        return response.status(400).json({ error: couponEval.error || "Cupom inválido." });
      }

      const { data: reserved, error: reserveError } = await supabaseAdmin.rpc(
        "increment_graduacao_cupom_usage",
        { p_cupom_id: couponEval.coupon.id }
      );

      if (reserveError || !reserved) {
        return response.status(400).json({
          error: "Este cupom atingiu o limite máximo de usos ou não está mais válido.",
        });
      }

      cupomId = couponEval.coupon.id;
      cupomCodigo = couponEval.codigo;
      cupomDescontoTaxa = couponEval.descontoTaxa;
      cupomDescontoCurso = couponEval.descontoCurso;
      taxaMatriculaFinal = couponEval.taxaFinal;
      valorTotalFinal = couponEval.valorTotalFinal;
      valorParcelaFinal = couponEval.valorParcelaFinal;
    }

    const isentoPorCupom = formaPagamento === "boleto_parcelado" && taxaMatriculaFinal === 0;

    const protocolo = generateProtocolo();
    const [year, month] = todayIso.split("-");
    const safePdfFileName = sanitizeString(pdfEntry.name || `${protocolo}.pdf`, 100)
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || `${protocolo}.pdf`;
    const storagePath = `matriculas/${year}/${month}/${protocolo}/${safePdfFileName}`;

    // Camada 6: Upload do PDF único para o bucket privado do Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, pdfBytes, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("[graduacao-matricula] Erro upload Storage:", uploadError.message);
      return response.status(500).json({ error: "Não foi possível armazenar os documentos com segurança." });
    }

    const { data: signedData } = await supabaseAdmin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(storagePath, SIGNED_URL_EXPIRES_SECONDS);
    const documentosPdfUrl = signedData?.signedUrl || null;

    // Camada 7: Gravação da matrícula na tabela graduacao_matriculas
    const clientIp =
      request.headers?.["cf-connecting-ip"] ||
      request.headers?.["x-forwarded-for"] ||
      request.socket?.remoteAddress ||
      "";
    const ipHash = clientIp ? await sha256Hex(clientIp) : null;
    const nowIso = new Date().toISOString();

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from("graduacao_matriculas")
      .insert({
        protocolo,
        course_id: course.id,
        curso_nome: course.nome_curso,
        curso_slug: course.slug,
        modalidade: course.modalidade,
        modalidade_entrega: course.modalidade_entrega || "ead",
        polo_semipresencial: isSemipresencial ? poloSemipresencial : null,
        cpf: cpfDigitos,
        nome,
        email,
        celular,
        rg,
        orgao_expedidor: orgaoExpedidor,
        data_nascimento: dataNascimento,
        sexo,
        cor_raca: corRaca,
        estado_civil: estadoCivil,
        nacionalidade,
        estado_naturalidade: estadoNaturalidade,
        cidade_naturalidade: cidadeNaturalidade,
        nome_mae: nomeMae,
        nome_pai: nomePai || null,
        necessidades_especiais: necessidadesEspeciais,
        origem_escola_publica: origemEscolaPublica,
        cep,
        pais,
        estado,
        cidade,
        endereco,
        bairro,
        numero,
        complemento: complemento || null,
        forma_pagamento: formaPagamento,
        parcelas: parcelasFinal,
        valor_parcela: valorParcelaFinal,
        valor_total: valorTotalFinal,
        data_primeira_mensalidade: formaPagamento === "boleto_parcelado" ? dataPrimeiraMensalidade : null,
        dia_vencimento_mensalidades: formaPagamento === "boleto_parcelado" ? diaVencimentoMensalidades : null,
        prazo_pagamento_avista: prazoPagamentoAvista,
        documentos_pdf_path: storagePath,
        documentos_enviados: documentosIncluidos,
        lgpd_aceito: true,
        lgpd_aceito_em: nowIso,
        lgpd_termo_versao: "v1.0-2026",
        taxa_matricula_valor: formaPagamento === "avista" ? 0 : taxaMatriculaFinal,
        cupom_id: cupomId,
        cupom_codigo: cupomCodigo,
        cupom_desconto_taxa: cupomDescontoTaxa,
        cupom_desconto_curso: cupomDescontoCurso,
        mp_status: formaPagamento === "avista" ? "isento_avista" : isentoPorCupom ? "isento_cupom" : "aguardando_pagamento",
        mp_paid_at: isentoPorCupom ? nowIso : null,
        ip_hash: ipHash,
        user_agent: sanitizeString(request.headers?.["user-agent"] || "", 200),
      })
      .select("id, protocolo")
      .single();

    if (insertError || !inserted) {
      console.error("[graduacao-matricula] Erro insert DB:", insertError?.message);
      return response.status(500).json({ error: "Não foi possível registrar sua matrícula no banco de dados." });
    }

    // Camada 8: Criar Preferência no Mercado Pago Checkout Pro (SOMENTE para boleto_parcelado com taxa > 0!)
    let checkoutUrl = null;
    let mpPreferenceId = null;
    let pendingCheckoutConfig = false;

    if (formaPagamento === "boleto_parcelado" && !isentoPorCupom) {
      const mpToken = String(process.env.MERCADO_PAGO_ACCESS_TOKEN || "").trim();
      const publicSiteUrl = String(process.env.PUBLIC_SITE_URL || DEFAULT_PUBLIC_SITE_URL).replace(/\/+$/, "");
      const publicApiUrl = String(process.env.PUBLIC_API_URL || DEFAULT_PUBLIC_API_URL).replace(/\/+$/, "");
      const returnSite = resolveCheckoutReturnSite(request, body.returnOrigin, publicSiteUrl);

      const buildBackUrl = (status) => {
        if (returnSite.isLocal) {
          // Mercado Pago exige HTTPS público em back_urls + auto_return;
          // o Worker recebe o retorno HTTPS e redireciona imediatamente (302) para o localhost do dev.
          return `${publicApiUrl}/api/graduacao-matricula?mp_return=1&modo=boleto&status=${status}&ref=${encodeURIComponent(protocolo)}&local_origin=${encodeURIComponent(returnSite.origin)}`;
        }
        return `${returnSite.origin}/graduacao/matricula/confirmacao?modo=boleto&status=${status}&ref=${encodeURIComponent(protocolo)}`;
      };

      if (mpToken && taxaMatriculaFinal > 0) {
        const nameParts = nome.trim().split(/\s+/);
        const payerFirstName = nameParts[0] || nome;
        const payerSurname = nameParts.slice(1).join(" ") || payerFirstName;
        const phoneAreaCode = celularDigitos.slice(0, 2);
        const phoneNumber = celularDigitos.slice(2);

        const streetNumberInt = Number(onlyDigits(numero));
        const payerAddress = {
          zip_code: cepDigitos,
          street_name: endereco,
          ...(Number.isFinite(streetNumberInt) && streetNumberInt > 0
            ? { street_number: streetNumberInt }
            : {}),
        };

        const isMpTestMode =
          mpToken.startsWith("TEST-") ||
          String(process.env.MERCADO_PAGO_TEST_MODE || "").trim().toLowerCase() === "true";
        const mpTestPayerEmail = String(process.env.MERCADO_PAGO_TEST_PAYER_EMAIL || "").trim();
        const mpPayerEmail = isMpTestMode
          ? mpTestPayerEmail || (email.toLowerCase().endsWith("@testuser.com") ? email : undefined)
          : email;

        const preferenceBody = {
          items: [
            {
              id: course.id,
              title: `Taxa de Matrícula — ${course.nome_curso}`.slice(0, 250),
              description: `Matrícula ${protocolo} • Unicive Polo Manaus Flores`,
              category_id: "learnings",
              quantity: 1,
              currency_id: "BRL",
              unit_price: taxaMatriculaFinal,
            },
          ],
          payment_methods: {
            excluded_payment_types: [{ id: "ticket" }],
            installments: 1,
          },
          payer: {
            name: payerFirstName,
            surname: payerSurname,
            ...(mpPayerEmail ? { email: mpPayerEmail } : {}),
            phone: {
              area_code: phoneAreaCode,
              number: phoneNumber,
            },
            identification: {
              type: "CPF",
              number: isMpTestMode ? "12345678909" : cpfDigitos,
            },
            address: payerAddress,
          },
          external_reference: protocolo,
          back_urls: {
            success: buildBackUrl("approved"),
            pending: buildBackUrl("pending"),
            failure: buildBackUrl("failure"),
          },
          auto_return: "approved",
          notification_url: `${publicApiUrl}/api/mercadopago-webhook`,
          statement_descriptor: "UNICIVE FLORES",
        };

        const mpRes = await fetch("https://api.mercadopago.com/checkout/preferences", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${mpToken}`,
            "Content-Type": "application/json",
            "X-Idempotency-Key": protocolo,
          },
          body: JSON.stringify(preferenceBody),
        });

        if (mpRes.ok) {
          const mpJson = await mpRes.json();
          mpPreferenceId = mpJson.id || null;
          const isSandboxToken = mpToken.startsWith("TEST-");
          checkoutUrl = isSandboxToken
            ? mpJson.sandbox_init_point || mpJson.init_point || null
            : mpJson.init_point || mpJson.sandbox_init_point || null;
          if (mpPreferenceId) {
            await supabaseAdmin
              .from("graduacao_matriculas")
              .update({ mp_preference_id: mpPreferenceId })
              .eq("id", inserted.id);
          }
        } else {
          const errTxt = await mpRes.text().catch(() => "");
          console.error("[graduacao-matricula] Erro Mercado Pago:", mpRes.status, errTxt);
        }
      } else {
        pendingCheckoutConfig = true;
      }
    }

    // Camada 9: Envio seguro ao Webhook do Make.com
    // Regra de negócio:
    // - À Vista: dispara imediatamente para o Make (Rota 1: evento = "ficha_avista_recebida")
    // - Boleto Parcelado com taxa isenta por cupom (100%): dispara imediatamente Rota 2 ("taxa_matricula_paga")
    // - Boleto Parcelado com taxa > 0: NÃO dispara agora; o disparo acontece na Rota 2 via /api/mercadopago-webhook após aprovação.
    const makeWebhookUrl = String(process.env.MAKE_GRADUACAO_MATRICULA_WEBHOOK_URL || "").trim();
    const makeAuthToken = String(process.env.MAKE_WEBHOOK_AUTH_TOKEN || "").trim();

    if ((formaPagamento === "avista" || isentoPorCupom) && makeWebhookUrl) {
      const modalidadeLabels = {
        bacharelado: "Bacharelado",
        licenciatura: "Licenciatura",
        tecnologo: "Tecnólogo",
      };
      const modalidadeLabel = modalidadeLabels[course.modalidade] || course.modalidade;
      const modalidadeEntregaLabel = isSemipresencial ? "Semipresencial" : "EAD";
      const formaPagamentoDescricao =
        formaPagamento === "avista"
          ? `À Vista com +5% OFF (${formatBRL(valorTotalFinal)} — prazo de 7 dias até ${formatDatePtBr(prazoPagamentoAvista)})`
          : `Boleto em ${parcelasFinal}x de ${formatBRL(valorParcelaFinal)} (taxa isenta via cupom ${cupomCodigo})`;

      const dataEnvioBr = formatNowManaus();
      const primeiroNome = nome.split(" ")[0] || nome;

      const templateData = {
        protocolo,
        cursoNome: course.nome_curso,
        modalidadeLabel,
        modalidadeEntregaLabel,
        poloSemipresencial: isSemipresencial ? poloSemipresencial : null,
        formaPagamento,
        formaPagamentoDescricao,
        parcelas: parcelasFinal,
        valorParcela: valorParcelaFinal,
        valorTotal: valorTotalFinal,
        taxaMatricula: 0,
        isentoPorCupom,
        cupomCodigo,
        cupomDescontoTaxa,
        cupomDescontoCurso,
        dataPrimeiraMensalidade: formaPagamento === "boleto_parcelado" ? dataPrimeiraMensalidade : null,
        diaVencimentoMensalidades: formaPagamento === "boleto_parcelado" ? diaVencimentoMensalidades : null,
        prazoPagamentoAvista,
        nome,
        primeiroNome,
        cpf,
        email,
        celular,
        celularDigitos,
        rg,
        orgaoExpedidor,
        dataNascimento,
        sexo,
        corRaca,
        estadoCivil,
        nacionalidade,
        estadoNaturalidade,
        cidadeNaturalidade,
        nomeMae,
        nomePai,
        necessidadesEspeciais,
        origemEscolaPublica,
        cep,
        pais,
        estado,
        cidade,
        endereco,
        bairro,
        numero,
        complemento,
        documentosIncluidos,
        documentosPdfFilename: safePdfFileName,
        documentosPdfUrl,
        dataEnvioBr,
      };

      const emailHtmlEquipe = buildTeamEmailHtml(templateData);
      const emailHtmlAluno = buildStudentEmailHtml(templateData);
      const assuntoEquipe = isentoPorCupom
        ? `[CUPOM ${cupomCodigo} - TAXA ISENTA] Nova Matrícula Graduação — ${nome} (${course.nome_curso}) | ${protocolo}`
        : `[À VISTA] Nova Matrícula Graduação — ${nome} (${course.nome_curso}) | ${protocolo}`;
      const assuntoAluno = isentoPorCupom
        ? `Matrícula confirmada (Cupom ${cupomCodigo})! — ${course.nome_curso} | Unicive Polo Manaus Flores`
        : `Recebemos sua matrícula! — ${course.nome_curso} | Unicive Polo Manaus Flores`;

      const includeBase64 = pdfBytes.byteLength <= MAX_WEBHOOK_BASE64_BYTES;
      const webhookPayload = {
        origem: "Matricula_Graduacao",
        evento: isentoPorCupom ? "taxa_matricula_paga" : "ficha_avista_recebida",
        webhook_token: makeAuthToken || null,
        protocolo,
        matricula_id: inserted.id,
        nome,
        primeiro_nome: primeiroNome,
        email,
        celular,
        celular_digitos: celularDigitos,
        cpf,
        curso: course.nome_curso,
        modalidade: modalidadeLabel,
        modalidade_entrega: modalidadeEntregaLabel,
        polo_semipresencial: isSemipresencial ? poloSemipresencial : null,
        forma_pagamento: formaPagamentoDescricao,
        forma_pagamento_codigo: formaPagamento,
        parcelas: parcelasFinal,
        valor_parcela: formatBRL(valorParcelaFinal),
        valor_total: formatBRL(valorTotalFinal),
        taxa_matricula: isentoPorCupom ? `Isenta (Cupom ${cupomCodigo})` : "Isenta (À Vista)",
        taxa_matricula_paga: isentoPorCupom ? `R$ 0,00 (Cupom ${cupomCodigo})` : null,
        cupom_codigo: cupomCodigo,
        cupom_desconto_taxa: cupomDescontoTaxa > 0 ? formatBRL(cupomDescontoTaxa) : null,
        cupom_desconto_curso: cupomDescontoCurso > 0 ? formatBRL(cupomDescontoCurso) : null,
        data_primeira_mensalidade: formaPagamento === "boleto_parcelado" ? formatDatePtBr(dataPrimeiraMensalidade) : null,
        dia_vencimento_mensalidades: formaPagamento === "boleto_parcelado" ? diaVencimentoMensalidades : null,
        prazo_pagamento_avista: prazoPagamentoAvista ? formatDatePtBr(prazoPagamentoAvista) : null,
        mp_status: isentoPorCupom ? "isento_cupom" : "isento_avista",
        mp_payment_id: isentoPorCupom ? `CUPOM-${cupomCodigo}` : null,
        mp_preference_id: null,
        assunto_equipe: assuntoEquipe,
        email_html_equipe: emailHtmlEquipe,
        assunto_aluno: assuntoAluno,
        email_html_aluno: emailHtmlAluno,
        documentos_incluidos: documentosIncluidos,
        documentos_pdf_filename: safePdfFileName,
        documentos_pdf_size_bytes: pdfBytes.byteLength,
        documentos_pdf_url: documentosPdfUrl,
        tem_anexo_pdf: includeBase64,
        documentos_pdf_base64: includeBase64 ? uint8ArrayToBase64(pdfBytes) : null,
        lgpd_aceito: true,
        lgpd_aceito_em: nowIso,
        dados_aluno: {
          cpf,
          nome,
          email,
          celular,
          rg,
          orgao_expedidor: orgaoExpedidor,
          data_nascimento: formatDatePtBr(dataNascimento),
          sexo,
          cor_raca: corRaca,
          estado_civil: estadoCivil,
          nacionalidade,
          estado_naturalidade: estadoNaturalidade,
          cidade_naturalidade: cidadeNaturalidade,
          nome_mae: nomeMae,
          nome_pai: nomePai || "Não informado",
          necessidades_especiais: necessidadesEspeciais,
          origem_escola_publica: origemEscolaPublica ? "Sim" : "Não",
        },
        endereco: {
          cep,
          pais,
          estado,
          cidade,
          endereco,
          bairro,
          numero,
          complemento: complemento || "Não informado",
        },
        data_envio: nowIso,
        data_envio_br: dataEnvioBr,
      };

      const makeHeaders = { "Content-Type": "application/json" };
      if (makeAuthToken) {
        makeHeaders["X-Webhook-Token"] = makeAuthToken;
      }

      const makeRes = await fetch(makeWebhookUrl, {
        method: "POST",
        headers: makeHeaders,
        body: JSON.stringify(webhookPayload),
      });

      if (makeRes.ok) {
        await supabaseAdmin
          .from("graduacao_matriculas")
          .update(
            isentoPorCupom
              ? { make_payment_notified_at: new Date().toISOString() }
              : { make_notified_at: new Date().toISOString() }
          )
          .eq("id", inserted.id);
      } else {
        const errBody = await makeRes.text().catch(() => "");
        console.error("[graduacao-matricula] Make webhook erro:", makeRes.status, errBody);
      }
    }

    return response.status(200).json({
      success: true,
      protocolo,
      formaPagamento,
      taxaMatricula: formaPagamento === "avista" ? 0 : taxaMatriculaFinal,
      isentoCupom: isentoPorCupom,
      cupomCodigo,
      checkoutUrl,
      pendingCheckoutConfig,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno ao processar matrícula.";
    console.error("[graduacao-matricula] Erro:", message);
    return response.status(500).json({ error: "Falha interna ao processar sua matrícula. Tente novamente." });
  }
}
