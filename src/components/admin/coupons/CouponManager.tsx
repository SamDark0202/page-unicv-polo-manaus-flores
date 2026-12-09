import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createGraduationCoupon,
  deleteGraduationCoupon,
  listGraduationCoupons,
  updateGraduationCoupon,
  type CouponDiscountType,
  type CouponTarget,
  type GraduationCoupon,
} from "@/lib/couponService";
import { formatBRL } from "@/lib/graduationPricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Copy,
  Loader2,
  Pencil,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Ticket,
  Trash2,
} from "lucide-react";

type CouponManagerProps = {
  canManage?: boolean;
};

type FormState = {
  codigo: string;
  descricao: string;
  aplicar_em: CouponTarget;
  tipo_desconto: CouponDiscountType;
  valor_desconto: string;
  uso_maximo: string;
  valido_de: string;
  valido_ate: string;
  ativo: boolean;
};

const EMPTY_FORM: FormState = {
  codigo: "",
  descricao: "",
  aplicar_em: "taxa_matricula",
  tipo_desconto: "percentual",
  valor_desconto: "50",
  uso_maximo: "",
  valido_de: "",
  valido_ate: "",
  ativo: true,
};

const TARGET_LABEL: Record<CouponTarget, string> = {
  taxa_matricula: "Taxa de Matrícula",
  curso_avista: "Pagamento À Vista",
  curso_boleto: "Mensalidades (Boleto)",
};

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function formatDatePtBr(iso: string | null): string {
  if (!iso) return "Sem limite";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return dt.toLocaleDateString("pt-BR", { timeZone: "America/Manaus" });
}

function getCouponStatus(coupon: GraduationCoupon): {
  label: string;
  variant: "active" | "inactive" | "expired" | "exhausted" | "scheduled";
} {
  if (!coupon.ativo) return { label: "Inativo", variant: "inactive" };
  const now = Date.now();
  if (coupon.valido_de && new Date(coupon.valido_de).getTime() > now) {
    return { label: "Agendado", variant: "scheduled" };
  }
  if (coupon.valido_ate && new Date(coupon.valido_ate).getTime() < now) {
    return { label: "Expirado", variant: "expired" };
  }
  if (coupon.uso_maximo !== null && coupon.usos_atuais >= coupon.uso_maximo) {
    return { label: "Esgotado", variant: "exhausted" };
  }
  return { label: "Ativo", variant: "active" };
}

function generateRandomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "UNICIVE";
  for (let i = 0; i < 4; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function CouponManager({ canManage = true }: CouponManagerProps) {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<GraduationCoupon | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const {
    data: coupons = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ["admin-graduacao-cupons"],
    queryFn: listGraduationCoupons,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const code = form.codigo.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (code.length < 2 || code.length > 40) {
        throw new Error("O código deve ter entre 2 e 40 caracteres (letras, números, - ou _).");
      }
      const discountVal = Number(form.valor_desconto.replace(",", "."));
      if (!Number.isFinite(discountVal) || discountVal <= 0) {
        throw new Error("Informe um valor de desconto maior que zero.");
      }
      if (form.tipo_desconto === "percentual" && discountVal > 100) {
        throw new Error("O desconto percentual não pode ultrapassar 100%.");
      }

      const maxUses = form.uso_maximo.trim() ? Number(form.uso_maximo.trim()) : null;
      if (maxUses !== null && (!Number.isFinite(maxUses) || maxUses < 1)) {
        throw new Error("Limite de usos deve ser um número inteiro maior ou igual a 1.");
      }

      const validoDe = form.valido_de ? `${form.valido_de}T00:00:00-04:00` : null;
      const validoAte = form.valido_ate ? `${form.valido_ate}T23:59:59-04:00` : null;
      if (validoDe && validoAte && new Date(validoAte) < new Date(validoDe)) {
        throw new Error("A data final de validade deve ser maior ou igual à data inicial.");
      }

      const payload = {
        codigo: code,
        descricao: form.descricao.trim() || null,
        aplicar_em: form.aplicar_em,
        tipo_desconto: form.tipo_desconto,
        valor_desconto: discountVal,
        uso_maximo: maxUses,
        valido_de: validoDe,
        valido_ate: validoAte,
        ativo: form.ativo,
      };

      if (editingCoupon) {
        return updateGraduationCoupon(editingCoupon.id, payload);
      }
      return createGraduationCoupon(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-graduacao-cupons"] });
      toast.success(editingCoupon ? "Cupom atualizado com sucesso!" : "Cupom criado com sucesso!");
      setDialogOpen(false);
      setEditingCoupon(null);
      setForm(EMPTY_FORM);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar cupom.");
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) => updateGraduationCoupon(id, { ativo }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-graduacao-cupons"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível alterar o status do cupom.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteGraduationCoupon(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-graduacao-cupons"] });
      toast.success("Cupom excluído.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível excluir o cupom.");
    },
  });

  const filteredCoupons = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return coupons;
    return coupons.filter(
      (c) =>
        c.codigo.toLowerCase().includes(term) ||
        (c.descricao || "").toLowerCase().includes(term) ||
        TARGET_LABEL[c.aplicar_em].toLowerCase().includes(term)
    );
  }, [coupons, searchTerm]);

  const stats = useMemo(() => {
    const activeCount = coupons.filter((c) => getCouponStatus(c).variant === "active").length;
    const totalUses = coupons.reduce((sum, c) => sum + c.usos_atuais, 0);
    const fullExemptCount = coupons.filter(
      (c) => c.aplicar_em === "taxa_matricula" && c.tipo_desconto === "percentual" && c.valor_desconto >= 100
    ).length;
    return {
      total: coupons.length,
      activeCount,
      totalUses,
      fullExemptCount,
    };
  }, [coupons]);

  function openCreateDialog() {
    setEditingCoupon(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEditDialog(coupon: GraduationCoupon) {
    setEditingCoupon(coupon);
    setForm({
      codigo: coupon.codigo,
      descricao: coupon.descricao || "",
      aplicar_em: coupon.aplicar_em,
      tipo_desconto: coupon.tipo_desconto,
      valor_desconto: String(coupon.valor_desconto),
      uso_maximo: coupon.uso_maximo !== null ? String(coupon.uso_maximo) : "",
      valido_de: toDateInputValue(coupon.valido_de),
      valido_ate: toDateInputValue(coupon.valido_ate),
      ativo: coupon.ativo,
    });
    setDialogOpen(true);
  }

  function handleCopyCode(code: string) {
    navigator.clipboard.writeText(code).then(() => {
      toast.success(`Código ${code} copiado!`);
    });
  }

  function handleDelete(coupon: GraduationCoupon) {
    if (!window.confirm(`Deseja realmente excluir o cupom "${coupon.codigo}"?`)) return;
    deleteMutation.mutate(coupon.id);
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total de Cupons</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.total}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Cupons Ativos</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {stats.activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Utilizações Registradas</CardDescription>
            <CardTitle className="text-2xl font-bold">{stats.totalUses}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Isenção 100% na Taxa</CardDescription>
            <CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {stats.fullExemptCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Barra de ações e tabela */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Ticket className="h-5 w-5 text-primary" />
              Cupons de Desconto — Matrícula Graduação
            </CardTitle>
            <CardDescription>
              Crie códigos promocionais para desconto ou isenção da taxa de matrícula, pagamento à vista ou mensalidades no boleto.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching}>
              <RefreshCw className={`h-4 w-4 mr-1.5 ${isRefetching ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            {canManage && (
              <Button size="sm" onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-1.5" />
                Novo Cupom
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Buscar por código ou campanha..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Carregando cupons...
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="rounded-xl border border-dashed py-12 text-center space-y-3">
              <Ticket className="h-8 w-8 text-muted-foreground mx-auto opacity-60" />
              <div>
                <p className="font-semibold text-sm">Nenhum cupom encontrado</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Clique em <strong>Novo Cupom</strong> para criar seu primeiro código promocional.
                </p>
              </div>
              {canManage && (
                <Button size="sm" variant="outline" onClick={openCreateDialog}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  Criar primeiro cupom
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Onde aplica</TableHead>
                    <TableHead>Desconto</TableHead>
                    <TableHead>Usos</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead>Status</TableHead>
                    {canManage && <TableHead className="text-right">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCoupons.map((coupon) => {
                    const status = getCouponStatus(coupon);
                    const discountText =
                      coupon.tipo_desconto === "percentual"
                        ? `${coupon.valor_desconto}%`
                        : formatBRL(coupon.valor_desconto);

                    return (
                      <TableRow key={coupon.id}>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-sm tracking-wide">{coupon.codigo}</span>
                            <button
                              type="button"
                              title="Copiar código"
                              onClick={() => handleCopyCode(coupon.codigo)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {coupon.descricao && (
                            <p className="text-xs text-muted-foreground mt-0.5">{coupon.descricao}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-medium">
                            {TARGET_LABEL[coupon.aplicar_em]}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-bold tabular-nums">
                          {discountText}
                          {coupon.aplicar_em === "taxa_matricula" &&
                            coupon.tipo_desconto === "percentual" &&
                            coupon.valor_desconto >= 100 && (
                              <span className="block text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                Isenção total da taxa
                              </span>
                            )}
                        </TableCell>
                        <TableCell className="tabular-nums text-sm">
                          {coupon.usos_atuais} / {coupon.uso_maximo ?? "∞"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {coupon.valido_de || coupon.valido_ate ? (
                            <span>
                              {coupon.valido_de ? formatDatePtBr(coupon.valido_de) : "Início imediato"} →{" "}
                              {coupon.valido_ate ? formatDatePtBr(coupon.valido_ate) : "Sem fim"}
                            </span>
                          ) : (
                            "Sem prazo"
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {canManage && (
                              <Switch
                                checked={coupon.ativo}
                                onCheckedChange={(checked) =>
                                  toggleActiveMutation.mutate({ id: coupon.id, ativo: checked })
                                }
                              />
                            )}
                            <Badge
                              variant={status.variant === "active" ? "default" : "secondary"}
                              className={
                                status.variant === "active"
                                  ? "bg-emerald-600 hover:bg-emerald-600 text-white"
                                  : status.variant === "expired" || status.variant === "exhausted"
                                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                                  : ""
                              }
                            >
                              {status.label}
                            </Badge>
                          </div>
                        </TableCell>
                        {canManage && (
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Editar cupom"
                                onClick={() => openEditDialog(coupon)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Excluir cupom"
                                className="text-destructive hover:text-destructive"
                                onClick={() => handleDelete(coupon)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Criar / Editar Cupom */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCoupon ? "Editar Cupom" : "Novo Cupom de Desconto"}</DialogTitle>
            <DialogDescription>
              Configure o código, onde o desconto será aplicado e as regras de uso na página de matrícula.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="cupom-codigo">Código do cupom *</Label>
              <div className="flex gap-2">
                <Input
                  id="cupom-codigo"
                  required
                  maxLength={40}
                  placeholder="Ex: FLORES50, ISENTO100"
                  value={form.codigo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      codigo: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                    }))
                  }
                  className="font-mono font-bold uppercase"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setForm((prev) => ({ ...prev, codigo: generateRandomCode() }))}
                >
                  <Sparkles className="h-4 w-4 mr-1.5" />
                  Gerar
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cupom-descricao">Descrição / Campanha (opcional)</Label>
              <Input
                id="cupom-descricao"
                maxLength={120}
                placeholder="Ex: Campanha indicação de parceiros"
                value={form.descricao}
                onChange={(e) => setForm((prev) => ({ ...prev, descricao: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Onde aplicar *</Label>
                <Select
                  value={form.aplicar_em}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, aplicar_em: val as CouponTarget }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="taxa_matricula">Taxa de Matrícula (R$ 99)</SelectItem>
                    <SelectItem value="curso_avista">Pagamento À Vista (1x)</SelectItem>
                    <SelectItem value="curso_boleto">Mensalidades no Boleto</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Tipo de desconto *</Label>
                <Select
                  value={form.tipo_desconto}
                  onValueChange={(val) =>
                    setForm((prev) => ({ ...prev, tipo_desconto: val as CouponDiscountType }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentual">Percentual (%)</SelectItem>
                    <SelectItem value="valor_fixo">Valor fixo (R$)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cupom-valor">
                    Valor ({form.tipo_desconto === "percentual" ? "%" : "R$"}) *
                  </Label>
                  {form.aplicar_em === "taxa_matricula" && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          tipo_desconto: "percentual",
                          valor_desconto: "100",
                        }))
                      }
                      className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Percent className="h-3 w-3" />
                      Isenção 100%
                    </button>
                  )}
                </div>
                <Input
                  id="cupom-valor"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={form.tipo_desconto === "percentual" ? "100" : undefined}
                  required
                  value={form.valor_desconto}
                  onChange={(e) => setForm((prev) => ({ ...prev, valor_desconto: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cupom-uso-max">Limite de usos (vazio = ilimitado)</Label>
                <Input
                  id="cupom-uso-max"
                  type="number"
                  min="1"
                  placeholder="Ex: 50"
                  value={form.uso_maximo}
                  onChange={(e) => setForm((prev) => ({ ...prev, uso_maximo: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cupom-de">Válido a partir de</Label>
                <Input
                  id="cupom-de"
                  type="date"
                  value={form.valido_de}
                  onChange={(e) => setForm((prev) => ({ ...prev, valido_de: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cupom-ate">Válido até</Label>
                <Input
                  id="cupom-ate"
                  type="date"
                  value={form.valido_ate}
                  onChange={(e) => setForm((prev) => ({ ...prev, valido_ate: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium">Cupom ativo</p>
                <p className="text-xs text-muted-foreground">Permite uso imediato no formulário de matrícula.</p>
              </div>
              <Switch
                checked={form.ativo}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, ativo: checked }))}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                {editingCoupon ? "Salvar alterações" : "Criar cupom"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
