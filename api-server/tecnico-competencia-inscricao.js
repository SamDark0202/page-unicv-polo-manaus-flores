const MAKE_INSCRICAO_WEBHOOK_URL =
  process.env.MAKE_TECNICO_INSCRICAO_WEBHOOK_URL ||
  "https://hook.us2.make.com/ewdc1dn6d93zf8p7ppylsm4we9gk08o3";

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

function formatDatePtBr(isoDate = "") {
  const clean = String(isoDate || "").trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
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

async function parseBody(request) {
  if (request.body && typeof request.body === "object" && !Buffer.isBuffer(request.body)) {
    return request.body;
  }

  const bodyStream =
    request.body && typeof request.body[Symbol.asyncIterator] === "function"
      ? request.body
      : request;

  const chunks = [];
  for await (const chunk of bodyStream || []) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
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

function buildTeamNotificationEmailHtml(data) {
  const isCard = data.formaPagamentoCodigo === "cartao_credito";
  const paymentBadgeBg = isCard ? "#dbeafe" : "#d1fae5";
  const paymentBadgeColor = isCard ? "#1d4ed8" : "#047857";
  const paymentActionText = isCard
    ? `Cadastrar o aluno no sistema oficial e gerar o link de pagamento no Cartão de Crédito (${data.parcelas}x de ${data.valorParcela} sem juros — Total: ${data.valorTotal}).`
    : `Cadastrar o aluno no sistema oficial e gerar o Boleto à Vista no valor de ${data.valorTotal}.`;

  const studentWhatsappMsg = encodeURIComponent(
    `Olá, ${data.nome}! Recebemos sua inscrição no curso ${data.curso} (Técnico por Competência) pela Unicive Polo Manaus Flores. Vamos dar continuidade ao seu pagamento (${data.formaPagamentoDescricao}) e iniciar sua certificação!`
  );
  const studentWhatsappUrl = `https://wa.me/55${data.celularDigitos}?text=${studentWhatsappMsg}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nova Inscrição — Técnico por Competência</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#11493c 100%);background-color:#11493c;padding:28px 28px 24px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <span style="display:inline-block;background-color:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                      Nova Solicitação de Inscrição
                    </span>
                    <h1 style="margin:12px 0 4px 0;color:#ffffff;font-size:22px;line-height:1.25;font-weight:800;">
                      Técnico por Competência
                    </h1>
                    <p style="margin:0;color:#cbd5e1;font-size:13px;">
                      Unicive Polo Manaus Flores &bull; Recebido em ${escapeHtml(data.dataEnvioBr)} (Manaus)
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Action Banner -->
          <tr>
            <td style="padding:24px 28px 8px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.6px;color:#047857;margin-bottom:6px;">
                      Ação para a Equipe
                    </div>
                    <div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:4px;">
                      ${escapeHtml(data.curso)}
                    </div>
                    <div style="font-size:13px;color:#475569;margin-bottom:12px;">
                      Eixo / Categoria: <strong>${escapeHtml(data.categoria || "Técnico por Competência")}</strong>
                    </div>
                    <div style="margin-bottom:12px;">
                      <span style="display:inline-block;background-color:${paymentBadgeBg};color:${paymentBadgeColor};font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;">
                        ${escapeHtml(data.formaPagamentoDescricao)}
                      </span>
                      <span style="display:inline-block;margin-left:8px;font-size:15px;font-weight:800;color:#047857;">
                        Total: ${escapeHtml(data.valorTotal)}
                      </span>
                    </div>
                    <p style="margin:0 0 16px 0;font-size:13px;line-height:1.5;color:#1e293b;">
                      ${escapeHtml(paymentActionText)}
                    </p>
                    <a href="${studentWhatsappUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 18px;border-radius:8px;">
                      Chamar ${escapeHtml(data.nome.split(" ")[0])} no WhatsApp
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Section 1: Identificação do Aluno -->
          <tr>
            <td style="padding:20px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#0f172a;border-left:4px solid #10b981;padding-left:10px;">
                1. Identificação do Aluno
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Nome Completo", data.nome)}
                ${buildRow("CPF", data.cpf)}
                ${buildRow("E-mail", data.email)}
                ${buildRow("Celular / WhatsApp", data.celular)}
                ${buildRow("Nacionalidade", data.nacionalidade)}
                ${buildRow("Naturalidade", data.naturalidade)}
                ${buildRow("Sexo", data.sexo)}
                ${buildRow("RG", data.rg)}
                ${buildRow("Órgão Emissor", data.orgaoEmissor)}
                ${buildRow("Estado Civil", data.estadoCivil)}
                ${buildRow("Data de Nascimento", data.dataNascimentoFormatada)}
              </table>
            </td>
          </tr>

          <!-- Section 2: Endereço -->
          <tr>
            <td style="padding:16px 28px 8px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#0f172a;border-left:4px solid #2563eb;padding-left:10px;">
                2. Endereço Completo
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("CEP", data.cep)}
                ${buildRow("Rua / Logradouro", data.rua)}
                ${buildRow("Número", data.numero)}
                ${buildRow("Complemento", data.complemento)}
                ${buildRow("Bairro", data.bairro)}
                ${buildRow("Cidade", data.cidade)}
                ${buildRow("Estado (UF)", data.estado)}
                ${buildRow("País", data.pais)}
              </table>
            </td>
          </tr>

          <!-- Section 3: Curso e Pagamento -->
          <tr>
            <td style="padding:16px 28px 24px 28px;">
              <h2 style="margin:0 0 10px 0;font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#0f172a;border-left:4px solid #f59e0b;padding-left:10px;">
                3. Curso e Condição de Pagamento
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;">
                ${buildRow("Curso Selecionado", data.curso)}
                ${buildRow("Categoria / Eixo", data.categoria)}
                ${buildRow("Forma de Pagamento", data.formaPagamentoDescricao)}
                ${buildRow("Quantidade de Parcelas", isCard ? `${data.parcelas}x sem juros` : "À vista (1x)")}
                ${buildRow("Valor da Parcela", data.valorParcela)}
                ${buildRow("Valor Total", data.valorTotal)}
                ${buildRow("Taxa de Matrícula", "Isenta (R$ 0,00)")}
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
                Notificação automática gerada pelo site <strong>Unicive Polo Manaus Flores</strong>.<br />
                Use os dados acima para realizar o cadastro no sistema oficial e enviar o link de pagamento ou boleto ao aluno.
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

function buildStudentConfirmationEmailHtml(data) {
  const firstName = data.nome.split(" ")[0] || data.nome;
  const poloWhatsappMsg = encodeURIComponent(
    `Olá! Meu nome é ${data.nome} e acabei de realizar minha inscrição no site para o curso ${data.curso} (${data.formaPagamentoDescricao}). Gostaria de agilizar o link de pagamento para iniciar minha certificação técnica!`
  );
  const poloWhatsappUrl = `https://wa.me/559220201260?text=${poloWhatsappMsg}`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Inscrição Recebida — Técnico por Competência</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#11493c 100%);background-color:#11493c;padding:32px 28px;text-align:center;">
              <span style="display:inline-block;background-color:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;padding:6px 14px;border-radius:999px;">
                Inscrição Confirmada
              </span>
              <h1 style="margin:14px 0 6px 0;color:#ffffff;font-size:24px;line-height:1.25;font-weight:800;">
                Parabéns, ${escapeHtml(firstName)}!
              </h1>
              <p style="margin:0;color:#cbd5e1;font-size:14px;">
                Recebemos sua solicitação de inscrição no Técnico por Competência.
              </p>
            </td>
          </tr>

          <!-- Main Message -->
          <tr>
            <td style="padding:28px 28px 12px 28px;">
              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#1e293b;">
                Olá, <strong>${escapeHtml(data.nome)}</strong>!
              </p>
              <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:#334155;">
                Sua solicitação de inscrição para o curso <strong>${escapeHtml(data.curso)}</strong> foi recebida com sucesso pela equipe da <strong>Unicive Polo Manaus Flores</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;margin-bottom:20px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#047857;margin-bottom:6px;">
                      O que acontece agora?
                    </div>
                    <p style="margin:0;font-size:14px;line-height:1.6;color:#1e293b;">
                      Em breve, um de nossos consultores entrará em contato com você pelo <strong>WhatsApp (${escapeHtml(data.celular)})</strong> para enviar o seu link de pagamento, efetivar sua matrícula e dar início ao processo da sua certificação técnica.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Resumo do Pedido -->
              <h2 style="margin:0 0 10px 0;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#0f172a;border-left:4px solid #10b981;padding-left:10px;">
                Resumo da sua Solicitação
              </h2>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;border-collapse:separate;margin-bottom:22px;">
                ${buildRow("Curso Escolhido", data.curso)}
                ${buildRow("Condição de Pagamento", data.formaPagamentoDescricao)}
                ${buildRow("Valor Total", data.valorTotal)}
                ${buildRow("Taxa de Matrícula", "Isenta (R$ 0,00)")}
              </table>

              <!-- Próximos passos -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:#0f172a;margin-bottom:8px;">
                      Próximas etapas da sua certificação
                    </div>
                    <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#334155;">
                      <strong>1.</strong> Contato da equipe no WhatsApp com o link de pagamento ou boleto à vista.
                    </p>
                    <p style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:#334155;">
                      <strong>2.</strong> Efetivação da matrícula e envio dos documentos comprobatórios.
                    </p>
                    <p style="margin:0;font-size:13px;line-height:1.5;color:#334155;">
                      <strong>3.</strong> Realização das avaliações online e emissão do Diploma Técnico registrado no SISTEC / MEC.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- CTA WhatsApp -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <p style="margin:0 0 12px 0;font-size:13px;color:#64748b;">
                      Se preferir agilizar agora mesmo, clique no botão abaixo para falar com nossa equipe:
                    </p>
                    <a href="${poloWhatsappUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 24px;border-radius:10px;">
                      Falar no WhatsApp da Equipe
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 24px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
                <strong>Unicive Polo Manaus Flores</strong> &bull; WhatsApp: (92) 2020-1260<br />
                Este é um e-mail automático de confirmação da sua solicitação de inscrição.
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

  // Suporte opcional para consulta segura de CEP via servidor (evita CORS/CSP no browser)
  if (request.method === "GET") {
    const cepParam = onlyDigits(request.query?.cep || "");
    if (cepParam.length !== 8) {
      return response.status(400).json({ error: "Informe um CEP válido com 8 dígitos." });
    }

    try {
      const viaCepRes = await fetch(`https://viacep.com.br/ws/${cepParam}/json/`, {
        headers: { Accept: "application/json" },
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

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const body = await parseBody(request);

    // Camada 1: Honeypot anti-bot
    if (body.website_hp && String(body.website_hp).trim().length > 0) {
      console.warn("[tecnico-competencia-inscricao] Bot bloqueado via honeypot.");
      return response.status(200).json({ success: true, botBlocked: true });
    }

    // Camada 2: Bloqueio básico contra script injection
    if (/(<script|javascript:|on\w+\s*=)/i.test(JSON.stringify(body))) {
      console.warn("[tecnico-competencia-inscricao] Conteúdo suspeito bloqueado.");
      return response.status(400).json({ error: "Conteúdo inválido detectado nos dados enviados." });
    }

    const cpf = sanitizeString(body.cpf, 20);
    const cpfDigitos = onlyDigits(cpf);
    const nome = sanitizeString(body.nome, 140);
    const email = sanitizeString(body.email, 140).toLowerCase();
    const celular = sanitizeString(body.celular, 25);
    const celularDigitos = onlyDigits(celular);

    const nacionalidade = sanitizeString(body.nacionalidade, 60);
    const naturalidade = sanitizeString(body.naturalidade, 100);
    const sexo = sanitizeString(body.sexo, 40);
    const rg = sanitizeString(body.rg, 30);
    const orgaoEmissor = sanitizeString(body.orgaoEmissor, 40);
    const estadoCivil = sanitizeString(body.estadoCivil, 40);
    const dataNascimento = sanitizeString(body.dataNascimento, 20);
    const dataNascimentoFormatada = formatDatePtBr(dataNascimento);

    const cep = sanitizeString(body.cep, 15);
    const cepDigitos = onlyDigits(cep);
    const rua = sanitizeString(body.rua, 180);
    const numero = sanitizeString(body.numero, 30);
    const complemento = sanitizeString(body.complemento, 120);
    const bairro = sanitizeString(body.bairro, 120);
    const cidade = sanitizeString(body.cidade, 120);
    const estado = sanitizeString(body.estado, 40);
    const pais = sanitizeString(body.pais, 60);

    const curso = sanitizeString(body.curso, 180);
    const categoria = sanitizeString(body.categoria || "Técnico por Competência", 120);
    const formaPagamentoCodigo =
      body.formaPagamento === "cartao_credito" ? "cartao_credito" : "boleto_vista";
    const parcelasRaw = Number(body.parcelas || 1);
    const parcelas =
      formaPagamentoCodigo === "cartao_credito"
        ? Math.min(12, Math.max(1, Number.isFinite(parcelasRaw) ? Math.round(parcelasRaw) : 12))
        : 1;
    const valorParcela = sanitizeString(body.valorParcela, 40);
    const valorTotal = sanitizeString(body.valorTotal, 40);

    const issues = [];
    if (!curso) issues.push("Selecione um curso técnico.");
    if (cpfDigitos.length !== 11) issues.push("CPF inválido. Informe os 11 dígitos.");
    if (!nome || nome.length < 3) issues.push("Informe seu nome completo.");
    if (!email || !isEmailValid(email)) issues.push("Informe um e-mail válido.");
    if (celularDigitos.length !== 10 && celularDigitos.length !== 11) {
      issues.push("Informe um celular/WhatsApp válido com DDD.");
    }
    if (!nacionalidade) issues.push("Informe a nacionalidade.");
    if (!naturalidade) issues.push("Informe a naturalidade.");
    if (sexo !== "Feminino" && sexo !== "Masculino") issues.push("Selecione o sexo (Feminino ou Masculino).");
    if (!rg) issues.push("Informe o RG.");
    if (!orgaoEmissor) issues.push("Informe o órgão emissor.");
    if (!estadoCivil) issues.push("Selecione o estado civil.");
    if (!dataNascimento) issues.push("Informe a data de nascimento.");
    if (cepDigitos.length !== 8) issues.push("Informe um CEP válido com 8 dígitos.");
    if (!rua) issues.push("Informe a rua/logradouro.");
    if (!numero) issues.push("Informe o número do endereço.");
    if (!bairro) issues.push("Informe o bairro.");
    if (!cidade) issues.push("Informe a cidade.");
    if (!estado) issues.push("Selecione o estado.");
    if (!pais) issues.push("Selecione o país.");
    if (!valorTotal) issues.push("Valor do pagamento não informado.");

    if (issues.length > 0) {
      return response.status(400).json({ error: issues.join(" ") });
    }

    const formaPagamentoDescricao =
      formaPagamentoCodigo === "cartao_credito"
        ? `Cartão de Crédito em ${parcelas}x de ${valorParcela || valorTotal} sem juros`
        : `À vista por Boleto (${valorTotal})`;

    const dataEnvioIso = new Date().toISOString();
    const dataEnvioBr = formatNowManaus();

    const emailTemplateData = {
      nome,
      cpf,
      email,
      celular,
      celularDigitos,
      nacionalidade,
      naturalidade,
      sexo,
      rg,
      orgaoEmissor,
      estadoCivil,
      dataNascimentoFormatada,
      cep,
      rua,
      numero,
      complemento,
      bairro,
      cidade,
      estado,
      pais,
      curso,
      categoria,
      formaPagamentoCodigo,
      formaPagamentoDescricao,
      parcelas,
      valorParcela: valorParcela || valorTotal,
      valorTotal,
      dataEnvioBr,
    };

    const emailHtmlEquipe = buildTeamNotificationEmailHtml(emailTemplateData);
    const emailHtmlAluno = buildStudentConfirmationEmailHtml(emailTemplateData);

    const primeiroNome = nome.split(" ")[0] || nome;
    const assuntoEquipe = `Nova Inscrição Técnico por Competência — ${nome} (${curso})`;
    const assuntoAluno = `Recebemos sua inscrição! — ${curso} | Unicive Polo Manaus Flores`;

    const payload = {
      origem: "Inscricao_Tecnico_Por_Competencia",
      nome,
      primeiro_nome: primeiroNome,
      email,
      assunto_equipe: assuntoEquipe,
      email_html_equipe: emailHtmlEquipe,
      assunto_aluno: assuntoAluno,
      email_html_aluno: emailHtmlAluno,
      // Aliases mantidos para compatibilidade
      assunto: assuntoEquipe,
      email_html: emailHtmlEquipe,
      celular,
      celular_digitos: celularDigitos,
      cpf,
      curso,
      categoria,
      forma_pagamento: formaPagamentoDescricao,
      forma_pagamento_codigo: formaPagamentoCodigo,
      parcelas,
      valor_parcela: valorParcela || valorTotal,
      valor_total: valorTotal,
      dados_aluno: {
        nome,
        cpf,
        email,
        celular,
        nacionalidade,
        naturalidade,
        sexo,
        rg,
        orgao_emissor: orgaoEmissor,
        estado_civil: estadoCivil,
        data_nascimento: dataNascimentoFormatada,
      },
      endereco: {
        cep,
        rua,
        numero,
        complemento: complemento || "Não informado",
        bairro,
        cidade,
        estado,
        pais,
      },
      data_envio: dataEnvioIso,
      data_envio_br: dataEnvioBr,
      user_agent: sanitizeString(request.headers["user-agent"] || "", 200),
    };

    const webhookRes = await fetch(MAKE_INSCRICAO_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!webhookRes.ok) {
      const errorText = await webhookRes.text().catch(() => "");
      console.error("[tecnico-competencia-inscricao] Make.com webhook erro:", webhookRes.status, errorText);
      return response.status(502).json({
        error: "Não foi possível enviar sua inscrição agora. Tente novamente em instantes.",
      });
    }

    return response.status(200).json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    console.error("[tecnico-competencia-inscricao]", message);
    return response.status(500).json({ error: "Falha interna ao processar a inscrição." });
  }
}
