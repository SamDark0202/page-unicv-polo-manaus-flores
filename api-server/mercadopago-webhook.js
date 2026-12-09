import { createClient } from "@supabase/supabase-js";

const STORAGE_BUCKET = "matriculas-documentos";
const SIGNED_URL_EXPIRES_SECONDS = 7 * 24 * 60 * 60; // 7 dias
const MAX_WEBHOOK_BASE64_BYTES = 3.5 * 1024 * 1024; // 3.5 MB

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyMercadoPagoSignature({ signatureHeader, requestIdHeader, dataId, secret }) {
  if (!secret) return true;
  if (!signatureHeader || !dataId) return false;

  const parts = {};
  for (const segment of String(signatureHeader).split(",")) {
    const [k, v] = segment.split("=").map((s) => s.trim());
    if (k && v) parts[k] = v;
  }

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestIdHeader || ""};ts:${ts};`;
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(manifest));
  const computedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return constantTimeEqual(computedHex, v1.toLowerCase());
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

function formatCpfDisplay(raw = "") {
  const d = onlyDigits(raw);
  if (d.length !== 11) return raw || "Não informado";
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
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
  const clean = String(isoDate || "").trim().slice(0, 10);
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

function buildPaymentConfirmedTeamEmailHtml(row, paymentId, amountPaid, pdfUrl, pdfFilename, dataConfirmacaoBr) {
  const modalidadeLabels = {
    bacharelado: "Bacharelado",
    licenciatura: "Licenciatura",
    tecnologo: "Tecnólogo",
  };
  const modalidadeLabel = modalidadeLabels[row.modalidade] || row.modalidade;
  const modalidadeEntregaLabel = row.modalidade_entrega === "semipresencial" ? "Semipresencial" : "EAD";
  const primeiroNome = String(row.nome || "").split(" ")[0] || "Aluno";
  const celularDigitos = onlyDigits(row.celular);
  const cpfFormatado = formatCpfDisplay(row.cpf);
  const docsList = Array.isArray(row.documentos_enviados) ? row.documentos_enviados : [];

  const waMsg = encodeURIComponent(
    `Olá, ${row.nome}! Confirmamos o pagamento da sua taxa de matrícula no curso ${row.curso_nome} (Protocolo ${row.protocolo}) pela Unicive Polo Manaus Flores. Estamos liberando sua matrícula e em breve enviaremos seus dados de acesso!`
  );
  const studentWaUrl = `https://wa.me/55${celularDigitos}?text=${waMsg}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="660" cellspacing="0" cellpadding="0" border="0" style="max-width:660px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#047857 100%);background-color:#047857;padding:28px;">
              <span style="display:inline-block;background-color:rgba(16,185,129,0.22);border:1px solid rgba(110,231,183,0.5);color:#a7f3d0;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                TAXA PAGA (${escapeHtml(formatBRL(amountPaid))}) • ${escapeHtml(row.protocolo)}
              </span>
              <h1 style="margin:12px 0 4px 0;color:#ffffff;font-size:22px;font-weight:800;">
                ${escapeHtml(row.curso_nome)}
              </h1>
              <p style="margin:0;color:#d1fae5;font-size:13px;">
                ${escapeHtml(modalidadeLabel)} (${escapeHtml(modalidadeEntregaLabel)}) &bull; Pagamento confirmado em ${escapeHtml(dataConfirmacaoBr)} (Manaus)
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 28px 8px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <span style="display:inline-block;background-color:#d1fae5;color:#065f46;font-size:11px;font-weight:800;padding:5px 12px;border-radius:999px;margin-bottom:10px;">
                      PAGAMENTO APROVADO NO MERCADO PAGO — EFETIVAR MATRÍCULA NO BOLETO
                    </span>
                    <p style="margin:0 0 14px 0;font-size:13px;line-height:1.55;color:#1e293b;">
                      A taxa de matrícula de <strong>${escapeHtml(formatBRL(amountPaid))}</strong> (ID MP: <strong>${escapeHtml(String(paymentId))}</strong>) foi aprovada. Cadastrar o aluno no sistema oficial no plano <strong>Boleto ${escapeHtml(String(row.parcelas))}x de ${escapeHtml(formatBRL(row.valor_parcela))}</strong> (1ª mensalidade em <strong>${escapeHtml(formatDatePtBr(row.data_primeira_mensalidade))}</strong>, vencimento todo dia <strong>${escapeHtml(String(row.dia_vencimento_mensalidades))}</strong>).
                    </p>
                    <div>
                      <a href="${studentWaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:8px;margin-right:8px;margin-bottom:8px;">
                        Chamar ${escapeHtml(primeiroNome)} no WhatsApp
                      </a>
                      ${
                        pdfUrl
                          ? `<a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#0f172a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:8px;margin-bottom:8px;">Baixar PDF Único de Documentos (7 dias)</a>`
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
                1. Curso, Polo e Pagamento Confirmado
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Protocolo", row.protocolo)}
                ${buildRow("Curso", row.curso_nome)}
                ${buildRow("Modalidade", `${modalidadeLabel} — ${modalidadeEntregaLabel}`)}
                ${row.polo_semipresencial ? buildRow("Polo Semipresencial", row.polo_semipresencial) : ""}
                ${buildRow("Plano Escolhido", `Boleto Bancário em ${row.parcelas}x de ${formatBRL(row.valor_parcela)}`)}
                ${buildRow("Valor Total do Curso", formatBRL(row.valor_total))}
                ${buildRow("1ª Mensalidade", formatDatePtBr(row.data_primeira_mensalidade))}
                ${buildRow("Dia Preferencial de Vencimento", `Todo dia ${row.dia_vencimento_mensalidades}`)}
                ${row.cupom_codigo ? buildRow("Cupom Aplicado", row.cupom_codigo) : ""}
                ${buildRow("Taxa de Matrícula (Mercado Pago)", `${formatBRL(amountPaid)} — APROVADA (ID: ${paymentId})`)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #2563eb;padding-left:10px;">
                2. Dados do Aluno
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Nome Completo", row.nome)}
                ${buildRow("CPF", cpfFormatado)}
                ${buildRow("E-mail", row.email)}
                ${buildRow("Celular / WhatsApp", row.celular)}
                ${buildRow("RG / Órgão Expedidor", `${row.rg} — ${row.orgao_expedidor}`)}
                ${buildRow("Data de Nascimento", formatDatePtBr(row.data_nascimento))}
                ${buildRow("Sexo", row.sexo)}
                ${buildRow("Cor/Raça", row.cor_raca)}
                ${buildRow("Estado Civil", row.estado_civil)}
                ${buildRow("Nacionalidade", row.nacionalidade)}
                ${buildRow("Naturalidade", `${row.cidade_naturalidade} / ${row.estado_naturalidade}`)}
                ${buildRow("Nome da Mãe", row.nome_mae)}
                ${buildRow("Nome do Pai", row.nome_pai || "Não informado")}
                ${buildRow("Necessidades Especiais", row.necessidades_especiais)}
                ${buildRow("Origem Escola Pública (Ensino Médio)", row.origem_escola_publica ? "Sim (Escola Pública)" : "Não (Escola Particular)")}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #f59e0b;padding-left:10px;">
                3. Endereço do Estudante
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("CEP", row.cep)}
                ${buildRow("Endereço", `${row.endereco}, Nº ${row.numero}`)}
                ${buildRow("Complemento", row.complemento || "Não informado")}
                ${buildRow("Bairro", row.bairro)}
                ${buildRow("Cidade / Estado / País", `${row.cidade} / ${row.estado} — ${row.pais}`)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 28px 24px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;color:#0f172a;border-left:4px solid #8b5cf6;padding-left:10px;">
                4. Documentos Unificados & LGPD
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Documentos no PDF Único", docsList.join(", ") || "Anexo consolidado")}
                ${buildRow("Arquivo Consolidado", pdfFilename)}
                ${buildRow("Consentimento LGPD", `Aceito (${row.lgpd_termo_versao || "v1.0-2026"})`)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;">
                Notificação automática pós-pagamento gerada pelo portal <strong>Unicive Polo Manaus Flores</strong>.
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

function buildPaymentConfirmedStudentEmailHtml(row, paymentId, amountPaid) {
  const firstName = String(row.nome || "").split(" ")[0] || "Estudante";
  const poloWaMsg = encodeURIComponent(
    `Olá! Meu nome é ${row.nome} e acabei de receber a confirmação do pagamento da taxa de matrícula do curso ${row.curso_nome} (Protocolo ${row.protocolo}). Gostaria de acompanhar a liberação do meu acesso!`
  );
  const poloWaUrl = `https://wa.me/559220201260?text=${poloWaMsg}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 12px 30px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#047857 100%);background-color:#047857;padding:30px 26px;text-align:center;">
              <span style="display:inline-block;background-color:rgba(16,185,129,0.22);border:1px solid rgba(110,231,183,0.5);color:#a7f3d0;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:6px 14px;border-radius:999px;">
                Pagamento Aprovado • ${escapeHtml(row.protocolo)}
              </span>
              <h1 style="margin:14px 0 6px 0;color:#ffffff;font-size:24px;font-weight:800;">
                Matrícula Confirmada, ${escapeHtml(firstName)}!
              </h1>
              <p style="margin:0;color:#d1fae5;font-size:14px;">
                Recebemos a confirmação da sua taxa de matrícula de ${escapeHtml(formatBRL(amountPaid))} via Mercado Pago.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:26px;font-size:14px;line-height:1.65;color:#1e293b;">
              <p style="margin:0 0 14px 0;">Olá, <strong>${escapeHtml(row.nome)}</strong>!</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:16px 18px;font-size:14px;line-height:1.6;color:#1e293b;">
                    O pagamento da sua taxa de matrícula para <strong>${escapeHtml(row.curso_nome)}</strong> foi <strong>aprovado com sucesso</strong>! Nossa equipe da <strong>Unicive Polo Manaus Flores</strong> já está finalizando o seu registro acadêmico e em breve enviará seu login e senha de acesso ao Portal do Aluno pelo WhatsApp e por este e-mail.
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;margin-bottom:22px;">
                ${buildRow("Protocolo", row.protocolo)}
                ${buildRow("Curso", row.curso_nome)}
                ${row.polo_semipresencial ? buildRow("Polo Semipresencial", row.polo_semipresencial) : ""}
                ${buildRow("Plano Escolhido", `Boleto em ${row.parcelas}x de ${formatBRL(row.valor_parcela)}`)}
                ${buildRow("1ª Mensalidade", formatDatePtBr(row.data_primeira_mensalidade))}
                ${buildRow("Dia de Vencimento", `Todo dia ${row.dia_vencimento_mensalidades}`)}
                ${buildRow("Taxa de Matrícula Paga", `${formatBRL(amountPaid)} (ID MP: ${paymentId})`)}
              </table>
              <div style="text-align:center;">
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

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const url = new URL(request.url, "http://localhost");
    const body = request.body && typeof request.body === "object" ? request.body : {};

    const eventType = String(body.type || body.topic || url.searchParams.get("type") || url.searchParams.get("topic") || "").toLowerCase();
    const dataId = String(body?.data?.id || url.searchParams.get("data.id") || url.searchParams.get("id") || "").trim();

    if (eventType && eventType !== "payment") {
      return response.status(200).json({ received: true, ignoredType: eventType });
    }

    if (!dataId) {
      return response.status(200).json({ received: true, ignored: "no_data_id" });
    }

    const mpWebhookSecret = String(process.env.MERCADO_PAGO_WEBHOOK_SECRET || "").trim();
    const validSig = await verifyMercadoPagoSignature({
      signatureHeader: request.headers?.["x-signature"],
      requestIdHeader: request.headers?.["x-request-id"],
      dataId,
      secret: mpWebhookSecret,
    });

    const mpToken = String(process.env.MERCADO_PAGO_ACCESS_TOKEN || "").trim();
    if (!mpToken) {
      return response.status(500).json({ error: "MERCADO_PAGO_ACCESS_TOKEN não configurado." });
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, {
      headers: {
        Authorization: `Bearer ${mpToken}`,
        Accept: "application/json",
      },
    });

    if (!mpRes.ok) {
      const errTxt = await mpRes.text().catch(() => "");
      console.error("[mercadopago-webhook] Falha ao consultar pagamento MP:", mpRes.status, errTxt);
      return response.status(502).json({ error: "Falha ao validar pagamento no Mercado Pago." });
    }

    const payment = await mpRes.json();

    // Produção: exige assinatura HMAC válida.
    // Em modo teste (MERCADO_PAGO_TEST_MODE=true, live_mode=false ou comprador @testuser.com),
    // a autenticidade já foi validada pela consulta direta à API oficial acima com o Access Token privado.
    const isMpTestMode =
      mpToken.startsWith("TEST-") ||
      String(process.env.MERCADO_PAGO_TEST_MODE || "").trim().toLowerCase() === "true";
    const payerEmailLower = String(payment?.payer?.email || "").toLowerCase();
    const isSandboxPayment =
      isMpTestMode || payment.live_mode === false || payerEmailLower.endsWith("@testuser.com");
    if (!validSig && !isSandboxPayment) {
      console.warn("[mercadopago-webhook] Assinatura HMAC inválida em produção para payment:", dataId);
      return response.status(401).json({ error: "Invalid webhook signature" });
    }

    const protocolo = String(payment.external_reference || "").trim();
    const mpStatus = String(payment.status || "pending").toLowerCase();
    const mpStatusDetail = String(payment.status_detail || "");

    if (!protocolo) {
      return response.status(200).json({ received: true, ignored: "no_external_reference" });
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return response.status(500).json({ error: "Supabase não configurado." });
    }

    const { data: row, error: fetchError } = await supabaseAdmin
      .from("graduacao_matriculas")
      .select("*")
      .eq("protocolo", protocolo)
      .maybeSingle();

    if (fetchError || !row) {
      return response.status(200).json({ received: true, ignored: "protocol_not_found" });
    }

    const allowedStatuses = new Set(["approved", "pending", "in_process", "rejected", "cancelled", "refunded"]);
    const safeStatus = allowedStatuses.has(mpStatus) ? mpStatus : "pending";

    const updatePayload = {
      mp_payment_id: String(payment.id || dataId),
      mp_status: safeStatus,
      mp_status_detail: mpStatusDetail || null,
    };
    if (safeStatus === "approved" && !row.mp_paid_at) {
      updatePayload.mp_paid_at = payment.date_approved || new Date().toISOString();
    }

    await supabaseAdmin
      .from("graduacao_matriculas")
      .update(updatePayload)
      .eq("id", row.id);

    // Dispara Rota 2 do Make.com (Boleto APÓS pagamento da taxa confirmado) com ficha completa + PDF único
    const makeWebhookUrl = String(process.env.MAKE_GRADUACAO_MATRICULA_WEBHOOK_URL || "").trim();
    const makeAuthToken = String(process.env.MAKE_WEBHOOK_AUTH_TOKEN || "").trim();

    if (safeStatus === "approved" && !row.make_payment_notified_at && makeWebhookUrl) {
      const amountPaid = Number(payment.transaction_amount || row.taxa_matricula_valor || 99);
      const dataConfirmacaoBr = formatNowManaus();

      let documentosPdfUrl = null;
      let documentosPdfBase64 = null;
      let documentosPdfSizeBytes = 0;
      const documentosPdfFilename =
        (row.documentos_pdf_path ? String(row.documentos_pdf_path).split("/").pop() : null) ||
        `${row.protocolo}.pdf`;

      if (row.documentos_pdf_path) {
        const { data: signedData } = await supabaseAdmin.storage
          .from(STORAGE_BUCKET)
          .createSignedUrl(row.documentos_pdf_path, SIGNED_URL_EXPIRES_SECONDS);
        documentosPdfUrl = signedData?.signedUrl || null;

        const { data: pdfBlob } = await supabaseAdmin.storage
          .from(STORAGE_BUCKET)
          .download(row.documentos_pdf_path);
        if (pdfBlob) {
          const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
          documentosPdfSizeBytes = pdfBytes.byteLength;
          if (pdfBytes.byteLength > 0 && pdfBytes.byteLength <= MAX_WEBHOOK_BASE64_BYTES) {
            documentosPdfBase64 = uint8ArrayToBase64(pdfBytes);
          }
        }
      }

      const modalidadeLabels = {
        bacharelado: "Bacharelado",
        licenciatura: "Licenciatura",
        tecnologo: "Tecnólogo",
      };
      const modalidadeLabel = modalidadeLabels[row.modalidade] || row.modalidade;
      const modalidadeEntregaLabel = row.modalidade_entrega === "semipresencial" ? "Semipresencial" : "EAD";
      const cpfFormatado = formatCpfDisplay(row.cpf);
      const primeiroNome = String(row.nome || "").split(" ")[0] || row.nome;

      const makeHeaders = { "Content-Type": "application/json" };
      if (makeAuthToken) makeHeaders["X-Webhook-Token"] = makeAuthToken;

      const makeRes = await fetch(makeWebhookUrl, {
        method: "POST",
        headers: makeHeaders,
        body: JSON.stringify({
          origem: "Matricula_Graduacao",
          evento: "taxa_matricula_paga",
          webhook_token: makeAuthToken || null,
          protocolo: row.protocolo,
          matricula_id: row.id,
          nome: row.nome,
          primeiro_nome: primeiroNome,
          email: row.email,
          celular: row.celular,
          celular_digitos: onlyDigits(row.celular),
          cpf: cpfFormatado,
          curso: row.curso_nome,
          modalidade: modalidadeLabel,
          modalidade_entrega: modalidadeEntregaLabel,
          polo_semipresencial: row.polo_semipresencial || null,
          forma_pagamento: `Boleto Bancário em ${row.parcelas}x de ${formatBRL(row.valor_parcela)} (1ª em ${formatDatePtBr(row.data_primeira_mensalidade)}, venc. dia ${row.dia_vencimento_mensalidades})`,
          forma_pagamento_codigo: row.forma_pagamento,
          parcelas: row.parcelas,
          valor_parcela: formatBRL(row.valor_parcela),
          valor_total: formatBRL(row.valor_total),
          data_primeira_mensalidade: formatDatePtBr(row.data_primeira_mensalidade),
          dia_vencimento_mensalidades: row.dia_vencimento_mensalidades,
          mp_payment_id: String(payment.id || dataId),
          mp_status: "approved",
          taxa_matricula: formatBRL(amountPaid),
          taxa_matricula_paga: formatBRL(amountPaid),
          documentos_incluidos: Array.isArray(row.documentos_enviados) ? row.documentos_enviados : [],
          documentos_pdf_filename: documentosPdfFilename,
          documentos_pdf_size_bytes: documentosPdfSizeBytes,
          documentos_pdf_url: documentosPdfUrl,
          tem_anexo_pdf: Boolean(documentosPdfBase64),
          documentos_pdf_base64: documentosPdfBase64,
          assunto_equipe: `[BOLETO • TAXA PAGA] Nova Matrícula Graduação — ${row.nome} (${row.curso_nome}) | ${row.protocolo}`,
          email_html_equipe: buildPaymentConfirmedTeamEmailHtml(
            row,
            payment.id || dataId,
            amountPaid,
            documentosPdfUrl,
            documentosPdfFilename,
            dataConfirmacaoBr
          ),
          assunto_aluno: `Matrícula Confirmada! Taxa aprovada — ${row.curso_nome} | Unicive Polo Manaus Flores`,
          email_html_aluno: buildPaymentConfirmedStudentEmailHtml(row, payment.id || dataId, amountPaid),
          dados_aluno: {
            cpf: cpfFormatado,
            nome: row.nome,
            email: row.email,
            celular: row.celular,
            rg: row.rg,
            orgao_expedidor: row.orgao_expedidor,
            data_nascimento: formatDatePtBr(row.data_nascimento),
            sexo: row.sexo,
            cor_raca: row.cor_raca,
            estado_civil: row.estado_civil,
            nacionalidade: row.nacionalidade,
            estado_naturalidade: row.estado_naturalidade,
            cidade_naturalidade: row.cidade_naturalidade,
            nome_mae: row.nome_mae,
            nome_pai: row.nome_pai || "Não informado",
            necessidades_especiais: row.necessidades_especiais,
            origem_escola_publica: row.origem_escola_publica ? "Sim" : "Não",
          },
          endereco: {
            cep: row.cep,
            pais: row.pais,
            estado: row.estado,
            cidade: row.cidade,
            endereco: row.endereco,
            bairro: row.bairro,
            numero: row.numero,
            complemento: row.complemento || "Não informado",
          },
          data_confirmacao: updatePayload.mp_paid_at || new Date().toISOString(),
          data_confirmacao_br: dataConfirmacaoBr,
        }),
      });

      if (makeRes.ok) {
        const notifiedIso = new Date().toISOString();
        await supabaseAdmin
          .from("graduacao_matriculas")
          .update({
            make_notified_at: row.make_notified_at || notifiedIso,
            make_payment_notified_at: notifiedIso,
          })
          .eq("id", row.id);
      } else {
        const errBody = await makeRes.text().catch(() => "");
        console.error("[mercadopago-webhook] Make webhook erro:", makeRes.status, errBody);
      }
    }

    return response.status(200).json({ received: true, protocolo, status: safeStatus });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno";
    console.error("[mercadopago-webhook]", message);
    return response.status(500).json({ error: "Erro interno ao processar webhook Mercado Pago." });
  }
}
