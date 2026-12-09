import { createClient } from "@supabase/supabase-js";
import { hasRequiredRole, insertAuditLog, resolveAdminAccess } from "./_adminAccessCore.js";

const VALID_DISCOUNT_TYPES = new Set(["percentual", "valor_fixo"]);
const VALID_TARGETS = new Set(["taxa_matricula", "curso_avista", "curso_boleto"]);

function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

async function parseJsonBody(request) {
  if (request.body && typeof request.body === "object" && !Buffer.isBuffer(request.body)) {
    return request.body;
  }
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function validateCouponPayload(body, { partial = false } = {}) {
  const payload = {};
  const issues = [];

  if (!partial || body.codigo !== undefined) {
    const cleanCode = String(body.codigo || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (cleanCode.length < 2 || cleanCode.length > 40) {
      issues.push("Código do cupom deve ter entre 2 e 40 caracteres (letras, números, - ou _).");
    } else {
      payload.codigo = cleanCode;
    }
  }

  if (body.descricao !== undefined) {
    const desc = String(body.descricao || "").trim().slice(0, 140);
    payload.descricao = desc || null;
  }

  if (!partial || body.tipo_desconto !== undefined) {
    const tipo = String(body.tipo_desconto || "").trim();
    if (!VALID_DISCOUNT_TYPES.has(tipo)) {
      issues.push("Tipo de desconto inválido (use 'percentual' ou 'valor_fixo').");
    } else {
      payload.tipo_desconto = tipo;
    }
  }

  if (!partial || body.valor_desconto !== undefined) {
    const valor = Number(body.valor_desconto);
    const tipoCheck = payload.tipo_desconto || body.tipo_desconto;
    if (!Number.isFinite(valor) || valor <= 0) {
      issues.push("Valor do desconto deve ser maior que zero.");
    } else if (tipoCheck === "percentual" && valor > 100) {
      issues.push("O desconto percentual não pode ultrapassar 100%.");
    } else {
      payload.valor_desconto = Math.round(valor * 100) / 100;
    }
  }

  if (!partial || body.aplicar_em !== undefined) {
    const target = String(body.aplicar_em || "taxa_matricula").trim();
    if (!VALID_TARGETS.has(target)) {
      issues.push("Destino do desconto inválido.");
    } else {
      payload.aplicar_em = target;
    }
  }

  if (body.uso_maximo !== undefined) {
    if (body.uso_maximo === null || body.uso_maximo === "") {
      payload.uso_maximo = null;
    } else {
      const maxUses = Math.round(Number(body.uso_maximo));
      if (!Number.isFinite(maxUses) || maxUses < 1) {
        issues.push("Limite de usos deve ser um número inteiro maior ou igual a 1.");
      } else {
        payload.uso_maximo = maxUses;
      }
    }
  }

  if (body.valido_de !== undefined) {
    payload.valido_de = body.valido_de ? String(body.valido_de) : null;
  }

  if (body.valido_ate !== undefined) {
    payload.valido_ate = body.valido_ate ? String(body.valido_ate) : null;
  }

  if (payload.valido_de && payload.valido_ate) {
    if (new Date(payload.valido_ate).getTime() < new Date(payload.valido_de).getTime()) {
      issues.push("A data final de validade deve ser maior ou igual à data inicial.");
    }
  }

  if (body.ativo !== undefined) {
    payload.ativo = Boolean(body.ativo);
  } else if (!partial) {
    payload.ativo = true;
  }

  return { payload, issues };
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  const admin = getAdminClient();
  if (!admin) {
    return response.status(500).json({ error: "Configuração do Supabase indisponível." });
  }

  const access = await resolveAdminAccess(request, admin);
  if (!access.ok) {
    return response.status(access.status).json({ error: access.error });
  }

  const actor = access.actor;
  const method = String(request.method || "GET").toUpperCase();

  try {
    if (method === "GET") {
      if (!hasRequiredRole(actor, ["administrador", "analista", "vendedor"])) {
        return response.status(403).json({ error: "Sem permissão para visualizar cupons." });
      }

      const { data, error } = await admin
        .from("graduacao_cupons")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        return response.status(500).json({ error: error.message || "Falha ao listar cupons." });
      }

      return response.status(200).json({ coupons: data || [] });
    }

    if (!hasRequiredRole(actor, ["administrador"])) {
      return response.status(403).json({ error: "Apenas administradores podem gerenciar cupons." });
    }

    if (method === "POST") {
      const body = await parseJsonBody(request);
      const { payload, issues } = validateCouponPayload(body, { partial: false });
      if (issues.length > 0) {
        return response.status(400).json({ error: issues.join(" ") });
      }

      const { data, error } = await admin
        .from("graduacao_cupons")
        .insert(payload)
        .select("*")
        .single();

      if (error) {
        if (error.code === "23505") {
          return response.status(409).json({
            error: `Já existe um cupom cadastrado com o código "${payload.codigo}".`,
          });
        }
        return response.status(500).json({ error: error.message || "Não foi possível criar o cupom." });
      }

      await insertAuditLog(admin, actor, "create", "graduacao_cupons", data.id, payload, request);
      return response.status(201).json({ coupon: data });
    }

    if (method === "PUT" || method === "PATCH") {
      const body = await parseJsonBody(request);
      const id = String(body.id || request.query?.id || "").trim();
      if (!id) {
        return response.status(400).json({ error: "Identificador do cupom é obrigatório." });
      }

      const { payload, issues } = validateCouponPayload(body, { partial: true });
      if (issues.length > 0) {
        return response.status(400).json({ error: issues.join(" ") });
      }
      if (Object.keys(payload).length === 0) {
        return response.status(400).json({ error: "Nenhum campo informado para atualização." });
      }

      const { data, error } = await admin
        .from("graduacao_cupons")
        .update(payload)
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        if (error.code === "23505") {
          return response.status(409).json({
            error: "Já existe outro cupom cadastrado com este código.",
          });
        }
        return response.status(500).json({ error: error.message || "Não foi possível atualizar o cupom." });
      }

      await insertAuditLog(admin, actor, "update", "graduacao_cupons", id, payload, request);
      return response.status(200).json({ coupon: data });
    }

    if (method === "DELETE") {
      const url = new URL(request.url, "http://localhost");
      const id = String(url.searchParams.get("id") || request.query?.id || "").trim();
      if (!id) {
        return response.status(400).json({ error: "Identificador do cupom é obrigatório para exclusão." });
      }

      const { error } = await admin.from("graduacao_cupons").delete().eq("id", id);
      if (error) {
        return response.status(500).json({ error: error.message || "Não foi possível excluir o cupom." });
      }

      await insertAuditLog(admin, actor, "delete", "graduacao_cupons", id, null, request);
      return response.status(200).json({ deleted: true });
    }

    response.setHeader("Allow", "GET, POST, PUT, PATCH, DELETE");
    return response.status(405).json({ error: "Method Not Allowed" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro interno ao gerenciar cupons.";
    console.error("[admin-coupons] Erro:", message);
    return response.status(500).json({ error: "Erro interno ao processar operação de cupom." });
  }
}
