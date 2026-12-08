import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Course, CourseDeliveryMode, CourseInput, CourseModality } from "@/types/course";
import { useCourseMutations } from "@/hooks/useCourses";
import { useToast } from "@/hooks/use-toast";
import { slugify } from "@/utils/slugify";
import { formatBRL, roundCurrency } from "@/lib/graduationPricing";

const modalityOptions: Array<{ value: CourseModality; label: string }> = [
  { value: "bacharelado", label: "Bacharelado" },
  { value: "licenciatura", label: "Licenciatura" },
  { value: "tecnologo", label: "Tecnologo" },
];

const deliveryModeOptions: Array<{ value: CourseDeliveryMode; label: string }> = [
  { value: "ead", label: "EAD" },
  { value: "semipresencial", label: "Semipresencial" },
];

type Props = {
  course: Course | null;
  onCancel: () => void;
  onSaved: () => void;
  readOnly?: boolean;
};

type FormState = CourseInput;

const emptyState: FormState = {
  modality: "bacharelado",
  deliveryMode: "ead",
  slug: "",
  imageUrl: "",
  name: "",
  duration: "",
  preview: "",
  about: "",
  jobMarket: "",
  requirements: "",
  curriculum: [],
  active: true,
  fullPrice: null,
  boletoMonthlyPrice: null,
  boletoInstallments: null,
  cashPrice: null,
  discountPercent: null,
  enrollmentFee: 99,
  requiresFunctionalId: false,
  enrollmentNote: "",
};

function cloneCourse(course: Course | null): FormState {
  if (!course) return { ...emptyState };
  return {
    id: course.id,
    modality: course.modality,
    deliveryMode: course.deliveryMode,
    slug: course.slug,
    imageUrl: course.imageUrl,
    name: course.name,
    duration: course.duration,
    preview: course.preview,
    about: course.about,
    jobMarket: course.jobMarket,
    requirements: course.requirements,
    curriculum: course.curriculum,
    active: course.active,
    fullPrice: course.fullPrice ?? null,
    boletoMonthlyPrice: course.boletoMonthlyPrice ?? null,
    boletoInstallments: course.boletoInstallments ?? null,
    cashPrice: course.cashPrice ?? null,
    discountPercent: course.discountPercent ?? null,
    enrollmentFee: course.enrollmentFee ?? 99,
    requiresFunctionalId: Boolean(course.requiresFunctionalId),
    enrollmentNote: course.enrollmentNote ?? "",
  };
}

function parseOptionalNumberInput(raw: string): number | null {
  const clean = raw.replace(",", ".").trim();
  if (!clean) return null;
  const parsed = Number(clean);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseOptionalIntInput(raw: string): number | null {
  const parsed = parseOptionalNumberInput(raw);
  return parsed !== null ? Math.round(parsed) : null;
}

export default function CourseForm({ course, onCancel, onSaved, readOnly = false }: Props) {
  const [form, setForm] = useState<FormState>(() => cloneCourse(course));
  const [errors, setErrors] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const { upsert } = useCourseMutations();
  const { toast } = useToast();
  const [curriculumDraft, setCurriculumDraft] = useState(() => (course ? course.curriculum.join("\n") : ""));

  useEffect(() => {
    setForm(cloneCourse(course));
    setCurriculumDraft(course ? course.curriculum.join("\n") : "");
    setSlugTouched(!!course?.slug);
    setErrors([]);
  }, [course]);

  const submitting = upsert.isPending;

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleCurriculumChange(value: string) {
    setCurriculumDraft(value);
    const items = value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    updateField("curriculum", items);
  }

  function validate(): string[] {
    const issues: string[] = [];
    if (!form.slug.trim()) issues.push("Informe o slug (URL) do curso.");
    if (form.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      issues.push("O slug deve conter apenas letras minúsculas, números e hífen.");
    }
    if (!form.name.trim()) issues.push("Informe o nome do curso.");
    if (!form.duration.trim()) issues.push("Informe a duração.");
    if (!form.preview.trim()) issues.push("Informe o texto de pré-visualização.");
    if (!form.about.trim()) issues.push("Preencha a descrição completa do curso.");
    if (!form.jobMarket.trim()) issues.push("Descreva o mercado de trabalho.");
    if (!form.requirements.trim()) issues.push("Defina os requisitos do curso.");
    if (form.curriculum.length === 0) issues.push("Inclua pelo menos uma disciplina na matriz curricular.");
    return issues;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (readOnly) return;
    const issues = validate();
    setErrors(issues);
    if (issues.length > 0) return;

    const payload: CourseInput = {
      ...form,
      slug: slugify(form.slug || form.name),
      curriculum: form.curriculum,
    };

    try {
      await upsert.mutateAsync(payload);
      toast({
        title: "Curso salvo",
        description: `${form.name} atualizado com sucesso.`,
      });
      onSaved();
    } catch (err) {
      console.error(err);
      toast({ title: "Erro", description: "Não foi possível salvar o curso." });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{readOnly ? "Visualizar curso" : course ? "Editar curso" : "Novo curso"}</h1>
          <p className="text-sm text-muted-foreground">
            {readOnly
              ? "Visualização em modo leitura para consulta das informações do curso."
              : "Preencha todas as informações para que o curso fique disponível nas páginas públicas."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            {readOnly ? "Voltar" : "Cancelar"}
          </Button>
          {!readOnly && (
            <Button type="submit" disabled={submitting}>
              {submitting ? "Salvando..." : "Salvar curso"}
            </Button>
          )}
        </div>
      </div>

      {errors.length > 0 && (
        <Card className="border-red-300 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700 text-base">Revise os campos obrigatórios</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 text-sm text-red-600 space-y-1">
              {errors.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Informações gerais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Tipo de curso</Label>
              <Select
                value={form.modality}
                onValueChange={(value) => updateField("modality", value as CourseModality)}
                disabled={readOnly}
              >
                <SelectTrigger className="mt-1 w-full rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {modalityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Modalidade</Label>
              <Select
                value={form.deliveryMode}
                onValueChange={(value) => updateField("deliveryMode", value as CourseDeliveryMode)}
                disabled={readOnly}
              >
                <SelectTrigger className="mt-1 w-full rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {deliveryModeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 mt-6 md:mt-0">
              <Switch checked={form.active} onCheckedChange={(value) => updateField("active", value)} disabled={readOnly} />
              <span className="text-sm">{form.active ? "Curso visível no site" : "Curso oculto"}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Nome do curso</Label>
              <Input
                value={form.name}
                onChange={(event) => {
                  const nextName = event.target.value;
                  updateField("name", nextName);
                  if (!slugTouched) {
                    updateField("slug", slugify(nextName));
                  }
                }}
                disabled={readOnly}
              />
            </div>
            <div>
              <Label>Duração</Label>
              <Input value={form.duration} onChange={(event) => updateField("duration", event.target.value)} disabled={readOnly} />
            </div>
          </div>

          <div>
            <Label>Slug da URL</Label>
            <Input
              value={form.slug}
              onChange={(event) => {
                setSlugTouched(true);
                updateField("slug", slugify(event.target.value));
              }}
              placeholder="exemplo: analise-e-desenvolvimento-de-sistemas"
              disabled={readOnly}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              URL publica: /cursos/{form.modality}/{form.slug || "seu-slug"}
            </p>
          </div>

          <div>
            <Label>Imagem do curso (URL)</Label>
            <Input
              value={form.imageUrl}
              onChange={(event) => updateField("imageUrl", event.target.value)}
              placeholder="https://..."
              disabled={readOnly}
            />
          </div>

          {form.imageUrl.trim() && (
            <div>
              <Label>Pré-visualização da imagem</Label>
              <div className="mt-2 overflow-hidden rounded-lg border bg-muted">
                <img
                  src={form.imageUrl}
                  alt={`Preview do curso ${form.name || ""}`}
                  className="h-44 w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          )}

          <div>
            <Label>Texto de pré-visualização</Label>
            <Textarea
              rows={3}
              value={form.preview}
              onChange={(event) => updateField("preview", event.target.value)}
              disabled={readOnly}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Valores e Condições de Matrícula</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Valor cheio mensal (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 543.94"
                value={form.fullPrice ?? ""}
                onChange={(event) => updateField("fullPrice", parseOptionalNumberInput(event.target.value))}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">Preço riscado de referência ("De R$ ...")</p>
            </div>
            <div>
              <Label>Mensalidade no boleto (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 149.00"
                value={form.boletoMonthlyPrice ?? ""}
                onChange={(event) => updateField("boletoMonthlyPrice", parseOptionalNumberInput(event.target.value))}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">Valor promocional parcelado no boleto</p>
            </div>
            <div>
              <Label>Parcelas no boleto (meses)</Label>
              <Input
                type="number"
                step="1"
                min="1"
                max="72"
                placeholder="Ex: 36"
                value={form.boletoInstallments ?? ""}
                onChange={(event) => updateField("boletoInstallments", parseOptionalIntInput(event.target.value))}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">Duração em meses (18, 24, 30, 36, 48...)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Label>Valor à vista com desconto (R$)</Label>
                {!readOnly && form.boletoMonthlyPrice && form.boletoInstallments && (
                  <button
                    type="button"
                    className="text-[11px] font-semibold text-primary hover:underline"
                    onClick={() => {
                      const total = (form.boletoMonthlyPrice || 0) * (form.boletoInstallments || 0);
                      updateField("cashPrice", roundCurrency(total * 0.95));
                    }}
                  >
                    Calcular -5%
                  </button>
                )}
              </div>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 5095.66"
                value={form.cashPrice ?? ""}
                onChange={(event) => updateField("cashPrice", parseOptionalNumberInput(event.target.value))}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">1 parcela (Pix, boleto à vista ou cartão)</p>
            </div>
            <div>
              <Label>Percentual de bolsa / desconto (%)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                max="100"
                placeholder="Ex: 65.76"
                value={form.discountPercent ?? ""}
                onChange={(event) => updateField("discountPercent", parseOptionalNumberInput(event.target.value))}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">Exibido no selo de bolsa do card</p>
            </div>
            <div>
              <Label>Taxa de matrícula — Boleto (R$)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="99.00"
                value={form.enrollmentFee}
                onChange={(event) => updateField("enrollmentFee", parseOptionalNumberInput(event.target.value) ?? 99)}
                disabled={readOnly}
              />
              <p className="mt-1 text-xs text-muted-foreground">Padrão R$ 99,00 via Mercado Pago (à vista é isento de checkout)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
            <div className="flex items-start gap-3 rounded-lg border p-3 bg-muted/30">
              <Switch
                checked={form.requiresFunctionalId}
                onCheckedChange={(value) => updateField("requiresFunctionalId", value)}
                disabled={readOnly}
              />
              <div>
                <p className="text-sm font-medium">Exigir Carteira Funcional / Contracheque recente</p>
                <p className="text-xs text-muted-foreground">
                  Habilita upload obrigatório de comprovação funcional na ficha de matrícula (ex.: Segurança Pública, Serviços Penais).
                </p>
              </div>
            </div>
            <div>
              <Label>Observação especial de matrícula (opcional)</Label>
              <Input
                value={form.enrollmentNote}
                onChange={(event) => updateField("enrollmentNote", event.target.value)}
                placeholder="Ex: Obrigatório comprovação funcional (carteira funcional ou contracheque)"
                disabled={readOnly}
              />
            </div>
          </div>

          {form.boletoMonthlyPrice && form.boletoInstallments && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 mb-1">
                Prévia de exibição no site
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                {form.fullPrice ? (
                  <span className="line-through text-muted-foreground">De {formatBRL(form.fullPrice)}/mês</span>
                ) : null}
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  Boleto: {form.boletoInstallments}x de {formatBRL(form.boletoMonthlyPrice)}
                </span>
                {form.cashPrice ? (
                  <span className="font-semibold text-foreground">
                    À vista: {formatBRL(form.cashPrice)}
                  </span>
                ) : null}
                <span className="text-muted-foreground">Taxa: {formatBRL(form.enrollmentFee)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Conteúdo do curso</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Sobre o curso</Label>
            <Textarea
              rows={6}
              value={form.about}
              onChange={(event) => updateField("about", event.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <Label>Mercado de trabalho</Label>
            <Textarea
              rows={4}
              value={form.jobMarket}
              onChange={(event) => updateField("jobMarket", event.target.value)}
              disabled={readOnly}
            />
          </div>

          <div>
            <Label>Requisitos</Label>
            <Textarea
              rows={4}
              value={form.requirements}
              onChange={(event) => updateField("requirements", event.target.value)}
              disabled={readOnly}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Matriz curricular</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label>Disciplinas (uma por linha)</Label>
            <Textarea
              rows={8}
              value={curriculumDraft}
              onChange={(event) => handleCurriculumChange(event.target.value)}
              disabled={readOnly}
            />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
