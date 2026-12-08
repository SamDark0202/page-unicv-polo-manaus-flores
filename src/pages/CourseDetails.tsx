import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SemipresencialInfoCard from "@/components/courses/SemipresencialInfoCard";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCourseBySlugQuery } from "@/hooks/useCourses";
import { buildCoursePath, COURSE_MODALITY_LABEL } from "@/lib/courseRoute";
import {
  buildGraduationEnrollmentPath,
  formatBRL,
  getCashPrice,
  getCashSavings,
  getEffectiveDiscountPercent,
  hasGraduationPricing,
} from "@/lib/graduationPricing";
import { trackCardClick, trackWhatsAppClick } from "@/lib/tracker";
import type { CourseModality } from "@/types/course";
import { ArrowRight, Barcode, CheckCircle2, Clock3, GraduationCap, ShieldAlert, Sparkles } from "lucide-react";
import { Helmet } from "react-helmet";
import { Link, useParams } from "react-router-dom";

const WHATSAPP_NUMBER = "559220201260";

const VALID_MODALITIES: CourseModality[] = ["bacharelado", "licenciatura", "tecnologo"];

function isCourseModality(value: string | undefined): value is CourseModality {
  return !!value && VALID_MODALITIES.includes(value as CourseModality);
}

function splitAbout(value: string) {
  const parts = value
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return { intro: "", body: value };
  }

  const [intro, ...rest] = parts;
  return {
    intro,
    body: rest.join("\n\n"),
  };
}

export default function CourseDetails() {
  const { modality, slug } = useParams();
  const validModality = isCourseModality(modality) ? modality : undefined;
  const safeSlug = (slug || "").trim();

  const { data: course, isLoading, error } = useCourseBySlugQuery({
    slug: safeSlug,
    modality: validModality,
    activeOnly: true,
  });

  const fetchError = error instanceof Error ? error.message : null;

  if (!validModality) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-3xl font-bold">Curso nao encontrado</h1>
          <p className="mt-4 text-muted-foreground">A modalidade informada na URL e invalida.</p>
          <Button asChild className="mt-8">
            <Link to="/">Voltar para a pagina inicial</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          Carregando detalhes do curso...
        </main>
        <Footer />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-3xl font-bold">Curso nao encontrado</h1>
          <p className="mt-4 text-muted-foreground">
            {fetchError || "Este curso nao esta disponivel no momento ou foi removido."}
          </p>
          <Button asChild className="mt-8">
            <Link to={`/${validModality}`}>Ver lista de cursos</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const intro = splitAbout(course.about);
  const canonicalPath = buildCoursePath(course);
  const canonicalUrl = `${window.location.origin}${canonicalPath}`;
  const seoDescription = (course.preview || course.about || "").slice(0, 160);
  const enrollmentPath = buildGraduationEnrollmentPath(course);
  const hasPricing = hasGraduationPricing(course);
  const discountPercent = getEffectiveDiscountPercent(course);
  const cashPrice = getCashPrice(course);
  const cashSavings = getCashSavings(course);
  const isSemipresencial = course.modality === "licenciatura" || course.deliveryMode === "semipresencial";

  const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Ola! Tenho interesse no curso ${course.name} (${COURSE_MODALITY_LABEL[course.modality]}). Pode me enviar mais detalhes?`
  )}`;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{`${course.name} | ${COURSE_MODALITY_LABEL[course.modality]} | Unicive Polo Flores`}</title>
        <meta name="description" content={seoDescription} />
        <meta name="robots" content="index,follow" />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={course.name} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:url" content={canonicalUrl} />
      </Helmet>

      <Header />

      <main className="container mx-auto px-4 py-12 lg:py-16">
        <article className="mx-auto max-w-[1200px] space-y-8">
          <header className="rounded-3xl border bg-card p-5 shadow-soft lg:p-8">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(420px,540px)] lg:items-start">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge variant="secondary" className="uppercase tracking-wide text-xs">
                    {COURSE_MODALITY_LABEL[course.modality]}
                  </Badge>
                  <Badge variant="outline" className="uppercase tracking-wide text-xs">
                    {course.deliveryMode === "semipresencial" ? "Semipresencial" : "EAD"}
                  </Badge>
                  {discountPercent !== null && discountPercent > 0 && (
                    <Badge className="bg-emerald-500 hover:bg-emerald-500 text-slate-950 font-extrabold text-xs border-0">
                      <Sparkles className="h-3 w-3 mr-1" />
                      Bolsa de {discountPercent}% OFF
                    </Badge>
                  )}
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Clock3 className="h-4 w-4 mr-1" />
                    {course.duration}
                  </div>
                </div>
                <h1 className="text-3xl lg:text-4xl font-bold flex items-start gap-3">
                  <GraduationCap className="mt-1 h-7 w-7 text-primary shrink-0" />
                  <span>{course.name}</span>
                </h1>
                <p className="text-base lg:text-lg text-foreground/80">{course.preview}</p>

                {hasPricing && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.08] via-background to-primary/[0.04] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        <Barcode className="h-4 w-4" />
                        Parcelado no Boleto Bancário
                      </span>
                      {course.fullPrice && course.fullPrice > (course.boletoMonthlyPrice || 0) && (
                        <span className="text-xs text-muted-foreground line-through">
                          De {formatBRL(course.fullPrice)}/mês
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-muted-foreground">
                        {course.boletoInstallments}x de
                      </span>
                      <span className="text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-400">
                        {formatBRL(course.boletoMonthlyPrice)}
                      </span>
                      <span className="text-xs text-muted-foreground">no boleto</span>
                    </div>

                    {cashPrice !== null && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-emerald-500/20 text-sm">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          À vista (+5% OFF adicional):
                        </span>
                        <div className="flex items-center gap-2">
                          <strong className="text-base font-black text-foreground">{formatBRL(cashPrice)}</strong>
                          {cashSavings !== null && cashSavings > 0 && (
                            <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-0 text-[11px] font-bold">
                              Economize {formatBRL(cashSavings)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {course.requiresFunctionalId && (
                      <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                        <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          {course.enrollmentNote ||
                            "Obrigatório comprovação funcional (carteira funcional ou contracheque recente do último mês)."}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Button
                    size="lg"
                    asChild
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl shadow-md"
                    onClick={() =>
                      trackCardClick(course.name, {
                        modality: course.modality,
                        action: "matricula_pagina_curso",
                      })
                    }
                  >
                    <Link to={enrollmentPath}>
                      Fazer Matrícula Agora
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      trackWhatsAppClick("course_page", { course: course.name });
                      window.open(whatsappLink, "_blank");
                    }}
                  >
                    Falar com um consultor
                  </Button>
                </div>
              </div>

              {course.imageUrl && (
                <div className="mx-auto w-full max-w-[540px] overflow-hidden rounded-2xl border-4 border-emerald-500/80 bg-muted/30 lg:mx-0 lg:justify-self-end">
                  <img
                    src={course.imageUrl}
                    alt={course.name}
                    className="aspect-[116/77] w-full object-cover object-center lg:h-[360px] lg:w-[540px]"
                    loading="eager"
                  />
                </div>
              )}
            </div>
          </header>

          {isSemipresencial && <SemipresencialInfoCard compact />}

          {intro.intro && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold text-muted-foreground">Introducao</h2>
              <p className="text-base leading-relaxed">{intro.intro}</p>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Sobre o curso</h2>
            <p className="leading-relaxed whitespace-pre-line">{intro.body || course.about}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Mercado de trabalho</h2>
            <p className="leading-relaxed whitespace-pre-line">{course.jobMarket}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Matriz curricular</h2>
            {course.curriculum.length > 0 ? (
              <Accordion type="single" collapsible className="rounded-xl border">
                <AccordionItem value="curriculum">
                  <AccordionTrigger className="text-base text-left">Ver disciplinas</AccordionTrigger>
                  <AccordionContent>
                    <ul className="list-disc pl-5 space-y-1 text-sm">
                      {course.curriculum.map((item, index) => (
                        <li key={`${course.id}-curriculum-${index}`}>{item}</li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ) : (
              <p className="text-sm text-muted-foreground">Atualize a matriz curricular para este curso.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Requisitos</h2>
            <p className="leading-relaxed whitespace-pre-line">{course.requirements}</p>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              asChild
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl shadow-md"
              onClick={() =>
                trackCardClick(course.name, {
                  modality: course.modality,
                  action: "matricula_rodape_curso",
                })
              }
            >
              <Link to={enrollmentPath}>
                Fazer Matrícula Agora
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="rounded-xl"
              onClick={() => {
                trackWhatsAppClick("course_page", { course: course.name });
                window.open(whatsappLink, "_blank");
              }}
            >
              Falar com um consultor
            </Button>
            <Button size="lg" variant="outline" className="rounded-xl" asChild>
              <Link to={`/${course.modality}`}>Voltar para a lista</Link>
            </Button>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
