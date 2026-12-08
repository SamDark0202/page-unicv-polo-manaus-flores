import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buildCoursePath } from "@/lib/courseRoute";
import {
  buildGraduationEnrollmentPath,
  formatBRL,
  getCashPrice,
  getCashSavings,
  getEffectiveDiscountPercent,
  hasGraduationPricing,
} from "@/lib/graduationPricing";
import { supabaseImgUrl } from "@/lib/imageUrl";
import { trackCardClick } from "@/lib/tracker";
import type { Course } from "@/types/course";
import {
  ArrowRight,
  Barcode,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

type Props = {
  course: Course;
  useOptimizedImage?: boolean;
};

export default function GraduationCourseCard({ course, useOptimizedImage = false }: Props) {
  const hasPricing = hasGraduationPricing(course);
  const discountPercent = getEffectiveDiscountPercent(course);
  const cashPrice = getCashPrice(course);
  const cashSavings = getCashSavings(course);
  const enrollmentPath = buildGraduationEnrollmentPath(course);
  const detailsPath = buildCoursePath(course);
  const imageSrc = course.imageUrl
    ? useOptimizedImage
      ? supabaseImgUrl(course.imageUrl, 640, 80)
      : course.imageUrl
    : "";

  const ModalityIcon =
    course.modality === "tecnologo"
      ? Briefcase
      : course.modality === "licenciatura"
      ? Users
      : GraduationCap;

  return (
    <Card className="group flex flex-col justify-between overflow-hidden border border-border/80 bg-card hover:border-emerald-500/50 hover:shadow-elevated transition-all duration-300 hover:-translate-y-1">
      <div>
        {imageSrc && (
          <div className="relative overflow-hidden border-b bg-muted">
            <img
              src={imageSrc}
              alt={course.name}
              className="aspect-video w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
              loading="lazy"
              decoding="async"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

            <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
              <Badge variant="secondary" className="bg-white/95 text-slate-900 font-semibold shadow-sm text-[11px]">
                {course.deliveryMode === "semipresencial" ? "Semipresencial" : "EAD"}
              </Badge>

              {discountPercent !== null && discountPercent > 0 && (
                <Badge className="bg-emerald-500 hover:bg-emerald-500 text-slate-950 font-extrabold text-[11px] shadow-md border-0 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  {discountPercent}% OFF
                </Badge>
              )}
            </div>

            <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5 text-[11px] font-medium text-white/95 drop-shadow">
              <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
              <span>Reconhecido pelo MEC</span>
            </div>
          </div>
        )}

        <CardHeader className="p-4 pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <CardTitle className="text-lg leading-snug mb-1.5 line-clamp-2 group-hover:text-primary transition-colors">
                {course.name}
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {course.duration}
                </span>
                {course.requiresFunctionalId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-bold border border-amber-500/30">
                    <ShieldAlert className="h-3 w-3" />
                    Requer Comprovação Funcional
                  </span>
                )}
              </div>
            </div>
            <ModalityIcon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-1 space-y-3">
          <CardDescription className="text-xs sm:text-sm leading-relaxed line-clamp-2 min-h-[2.5rem]">
            {course.preview}
          </CardDescription>

          {/* Bloco de Valores focado em Conversão */}
          {hasPricing ? (
            <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] via-background to-primary/[0.04] p-3.5 space-y-2.5">
              {/* Parcelado no Boleto */}
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    <Barcode className="h-3.5 w-3.5" />
                    Parcelado no Boleto
                  </span>
                  {course.fullPrice && course.fullPrice > (course.boletoMonthlyPrice || 0) && (
                    <span className="text-[11px] text-muted-foreground line-through">
                      De {formatBRL(course.fullPrice)}/mês
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {course.boletoInstallments}x de
                  </span>
                  <span className="text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400">
                    {formatBRL(course.boletoMonthlyPrice)}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">/mês</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Sem precisar usar o limite do cartão de crédito
                </p>
              </div>

              {/* À vista com desconto adicional */}
              {cashPrice !== null && (
                <div className="pt-2 border-t border-emerald-500/15 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      À vista (+5% OFF):
                    </span>
                    {cashSavings !== null && cashSavings > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 block">
                        Economize {formatBRL(cashSavings)}
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-extrabold text-foreground whitespace-nowrap bg-background/90 border border-border rounded-lg px-2 py-1">
                    {formatBRL(cashPrice)}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-2.5 py-2">
              <div className="flex items-center space-x-2">
                <Star className="h-3.5 w-3.5 text-warning fill-current" />
                <div className="flex flex-col items-start">
                  <span className="text-xs text-muted-foreground">Reconhecido pelo MEC</span>
                  <span className="text-xs font-medium">
                    {course.deliveryMode === "semipresencial" ? "SEMIPRESENCIAL" : "MODALIDADE EAD"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </div>

      <div className="px-4 pb-4 pt-0 space-y-2">
        <Button
          size="sm"
          asChild
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl h-10 shadow-md shadow-emerald-950/15"
          onClick={() =>
            trackCardClick(course.name, {
              modality: course.modality,
              action: "matricula_direta",
            })
          }
        >
          <Link to={enrollmentPath}>
            Fazer Matrícula
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Link>
        </Button>

        <Button
          size="sm"
          variant="outline"
          asChild
          className="w-full rounded-xl h-9 text-xs font-semibold"
          onClick={() =>
            trackCardClick(course.name, {
              modality: course.modality,
              action: "ver_detalhes",
            })
          }
        >
          <Link to={detailsPath}>Ver detalhes e matriz curricular</Link>
        </Button>
      </div>
    </Card>
  );
}
