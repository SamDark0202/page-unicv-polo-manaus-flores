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

export async function listGraduationCoupons(): Promise<GraduationCoupon[]> {
  const { data, error } = await adminSupabase
    .from("graduacao_cupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Não foi possível carregar os cupons.");
  }

  return (data || []).map((row) => normalizeCouponRow(row as Record<string, unknown>));
}

export async function createGraduationCoupon(input: GraduationCouponInput): Promise<GraduationCoupon> {
  const cleanCode = input.codigo.trim().toUpperCase().replace(/\s+/g, "");
  const { data, error } = await adminSupabase
    .from("graduacao_cupons")
    .insert({
      codigo: cleanCode,
      descricao: input.descricao?.trim() || null,
      tipo_desconto: input.tipo_desconto,
      valor_desconto: Number(input.valor_desconto),
      aplicar_em: input.aplicar_em,
      uso_maximo: input.uso_maximo && input.uso_maximo > 0 ? Math.round(input.uso_maximo) : null,
      valido_de: input.valido_de || null,
      valido_ate: input.valido_ate || null,
      ativo: input.ativo,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(`Já existe um cupom cadastrado com o código "${cleanCode}".`);
    }
    throw new Error(error.message || "Não foi possível criar o cupom.");
  }

  return normalizeCouponRow(data as Record<string, unknown>);
}

export async function updateGraduationCoupon(
  id: string,
  input: Partial<GraduationCouponInput>
): Promise<GraduationCoupon> {
  const payload: Record<string, unknown> = {};
  if (input.codigo !== undefined) payload.codigo = input.codigo.trim().toUpperCase().replace(/\s+/g, "");
  if (input.descricao !== undefined) payload.descricao = input.descricao?.trim() || null;
  if (input.tipo_desconto !== undefined) payload.tipo_desconto = input.tipo_desconto;
  if (input.valor_desconto !== undefined) payload.valor_desconto = Number(input.valor_desconto);
  if (input.aplicar_em !== undefined) payload.aplicar_em = input.aplicar_em;
  if (input.uso_maximo !== undefined) {
    payload.uso_maximo = input.uso_maximo && input.uso_maximo > 0 ? Math.round(input.uso_maximo) : null;
  }
  if (input.valido_de !== undefined) payload.valido_de = input.valido_de || null;
  if (input.valido_ate !== undefined) payload.valido_ate = input.valido_ate || null;
  if (input.ativo !== undefined) payload.ativo = input.ativo;

  const { data, error } = await adminSupabase
    .from("graduacao_cupons")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error("Já existe outro cupom cadastrado com este código.");
    }
    throw new Error(error.message || "Não foi possível atualizar o cupom.");
  }

  return normalizeCouponRow(data as Record<string, unknown>);
}

export async function deleteGraduationCoupon(id: string): Promise<void> {
  const { error } = await adminSupabase.from("graduacao_cupons").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "Não foi possível excluir o cupom.");
  }
}
