import { adminSupabase } from "./supabaseClient";

export type CouponDiscountType = "percentual" | "valor_fixo";
export type CouponTarget = "taxa_matricula" | "curso_avista" | "curso_boleto";

export type GraduationCoupon = {
  id: string;
  codigo: string;
  descricao: string | null;
  tipo_desconto: CouponDiscountType;
  valor_desconto: number;
  aplicar_em: CouponTarget;
  uso_maximo: number | null;
  usos_atuais: number;
  valido_de: string | null;
  valido_ate: string | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

export type GraduationCouponInput = {
  codigo: string;
  descricao?: string | null;
  tipo_desconto: CouponDiscountType;
  valor_desconto: number;
  aplicar_em: CouponTarget;
  uso_maximo?: number | null;
  valido_de?: string | null;
  valido_ate?: string | null;
  ativo: boolean;
};

function normalizeCouponRow(row: Record<string, unknown>): GraduationCoupon {
  return {
    id: String(row.id),
    codigo: String(row.codigo || ""),
    descricao: row.descricao ? String(row.descricao) : null,
    tipo_desconto: row.tipo_desconto === "valor_fixo" ? "valor_fixo" : "percentual",
    valor_desconto: Number(row.valor_desconto || 0),
    aplicar_em:
      row.aplicar_em === "curso_avista" || row.aplicar_em === "curso_boleto"
        ? row.aplicar_em
        : "taxa_matricula",
    uso_maximo: row.uso_maximo === null || row.uso_maximo === undefined ? null : Number(row.uso_maximo),
    usos_atuais: Number(row.usos_atuais || 0),
    valido_de: row.valido_de ? String(row.valido_de) : null,
    valido_ate: row.valido_ate ? String(row.valido_ate) : null,
    ativo: Boolean(row.ativo),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
  };
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const { data, error } = await adminSupabase.auth.getSession();
  if (error) throw error;
  const token = data.session?.access_token;
  if (!token) {
    throw new Error("Sessão administrativa expirada. Faça login novamente.");
  }
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function listGraduationCoupons(): Promise<GraduationCoupon[]> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin-coupons", { method: "GET", headers });
  const body = (await res.json().catch(() => ({}))) as { coupons?: Record<string, unknown>[]; error?: string };
  if (!res.ok) {
    throw new Error(body.error || "Não foi possível carregar os cupons.");
  }
  return (body.coupons || []).map((row) => normalizeCouponRow(row));
}

export async function createGraduationCoupon(input: GraduationCouponInput): Promise<GraduationCoupon> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin-coupons", {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
  const body = (await res.json().catch(() => ({}))) as { coupon?: Record<string, unknown>; error?: string };
  if (!res.ok || !body.coupon) {
    throw new Error(body.error || "Não foi possível criar o cupom.");
  }
  return normalizeCouponRow(body.coupon);
}

export async function updateGraduationCoupon(
  id: string,
  input: Partial<GraduationCouponInput>
): Promise<GraduationCoupon> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch("/api/admin-coupons", {
    method: "PUT",
    headers,
    body: JSON.stringify({ id, ...input }),
  });
  const body = (await res.json().catch(() => ({}))) as { coupon?: Record<string, unknown>; error?: string };
  if (!res.ok || !body.coupon) {
    throw new Error(body.error || "Não foi possível atualizar o cupom.");
  }
  return normalizeCouponRow(body.coupon);
}

export async function deleteGraduationCoupon(id: string): Promise<void> {
  const headers = await getAdminAuthHeaders();
  const res = await fetch(`/api/admin-coupons?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers,
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(body.error || "Não foi possível excluir o cupom.");
  }
}
