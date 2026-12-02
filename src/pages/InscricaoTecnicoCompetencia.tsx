import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  loadTechnicalCompetenceCourses,
  type TechnicalCompetenceCourse,
} from "@/lib/technicalCompetenceStorage";
import {
  formatBRL,
  getTechnicalCourseDetails,
  getTechnicalCourseTotals,
} from "@/data/technicalCompetenceDetails";
import { trackFormSubmit, trackWhatsAppClick } from "@/lib/tracker";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Barcode,
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Home,
  Loader2,
  Lock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Zap,
} from "lucide-react";

const WHATSAPP_PHONE = "559220201260";

const BRAZILIAN_STATES = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
];

const formatCpf = (val: string) => {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

const formatPhone = (val: string) => {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
};

const formatCep = (val: string) => {
  const digits = val.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

type PaymentMethod = "boleto_vista" | "cartao_credito";

interface LocationState {
  course?: TechnicalCompetenceCourse;
}

export default function InscricaoTecnicoCompetencia() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const allCourses = useMemo(() => loadTechnicalCompetenceCourses(), []);

  const initialCourseId = useMemo(() => {
    const stateCourse = (location.state as LocationState | null)?.course;
    if (stateCourse?.id) return stateCourse.id;
    const paramId = searchParams.get("curso") || "";
    const matchById = allCourses.find((c) => c.id === paramId);
    if (matchById) return matchById.id;
    const matchByName = allCourses.find(
      (c) => c.name.toLowerCase() === paramId.toLowerCase()
    );
    if (matchByName) return matchByName.id;
    return allCourses[0]?.id || "";
  }, [allCourses, location.state, searchParams]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Etapa 1 — Identificação do Aluno (conforme ficha oficial)
  const [formData, setFormData] = useState({
    cpf: "",
    nome: "",
    email: "",
    celular: "",
    nacionalidade: "brasileira",
    naturalidade: "",
    sexo: "",
    rg: "",
    orgaoEmissor: "",
    estadoCivil: "",
    dataNascimento: "",
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    estado: "",
    pais: "Brasil",
    website_hp: "", // honeypot anti-bot
  });

  // Etapa 2 — Pagamento
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("boleto_vista");
  const [installments, setInstallments] = useState<number>(12);

  const selectedCourse = useMemo(() => {
    return allCourses.find((c) => c.id === selectedCourseId) || allCourses[0];
  }, [allCourses, selectedCourseId]);

  const courseDetails = useMemo(() => {
    return selectedCourse ? getTechnicalCourseDetails(selectedCourse) : null;
  }, [selectedCourse]);

  const pricing = useMemo(() => {
    if (!selectedCourse) return { cashTotal: 840, cardTotal: 897 };
    return getTechnicalCourseTotals(selectedCourse);
  }, [selectedCourse]);

  const installmentOptions = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const count = idx + 1;
      const value = pricing.cardTotal / count;
      return {
        count,
        value,
        formattedValue: formatBRL(value),
        label: `${count}x de ${formatBRL(value)} sem juros`,
      };
    });
  }, [pricing.cardTotal]);

  const selectedInstallmentOption =
    installmentOptions.find((opt) => opt.count === installments) || installmentOptions[11];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // Busca automática de endereço pelo CEP via endpoint seguro (/api/tecnico-competencia-inscricao)
  const handleCepChange = async (rawValue: string) => {
    const formatted = formatCep(rawValue);
    setFormData((prev) => ({ ...prev, cep: formatted }));

    const digits = formatted.replace(/\D/g, "");
    if (digits.length === 8) {
      setIsLookingUpCep(true);
      try {
        const res = await fetch(`/api/tecnico-competencia-inscricao?cep=${digits}`);
        if (res.ok) {
          const data = await res.json();
          setFormData((prev) => ({
            ...prev,
            rua: data.rua || prev.rua,
            bairro: data.bairro || prev.bairro,
            cidade: data.cidade || prev.cidade,
            estado: data.estado || prev.estado,
          }));
        }
      } catch {
        // Silencioso: usuário pode preencher manualmente sem travar
      } finally {
        setIsLookingUpCep(false);
      }
    }
  };

  const validateStep1 = () => {
    if (!selectedCourse) {
      toast.error("Selecione o curso desejado.");
      return false;
    }

    const cpfDigits = formData.cpf.replace(/\D/g, "");
    if (cpfDigits.length !== 11) {
      toast.error("Informe um CPF válido com 11 dígitos.");
      return false;
    }

    if (formData.nome.trim().length < 3) {
      toast.error("Informe seu nome completo.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      toast.error("Informe um endereço de e-mail válido.");
      return false;
    }

    const phoneDigits = formData.celular.replace(/\D/g, "");
    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      toast.error("Informe um número de celular/WhatsApp válido com DDD.");
      return false;
    }

    if (!formData.nacionalidade.trim()) {
      toast.error("Informe sua nacionalidade.");
      return false;
    }

    if (!formData.naturalidade.trim()) {
      toast.error("Informe sua naturalidade (Cidade/UF).");
      return false;
    }

    if (formData.sexo !== "Feminino" && formData.sexo !== "Masculino") {
      toast.error("Selecione o sexo (Feminino ou Masculino).");
      return false;
    }

    if (!formData.rg.trim()) {
      toast.error("Informe o número do RG.");
      return false;
    }

    if (!formData.orgaoEmissor.trim()) {
      toast.error("Informe o órgão emissor do RG.");
      return false;
    }

    if (!formData.estadoCivil.trim()) {
      toast.error("Selecione o estado civil.");
      return false;
    }

    if (!formData.dataNascimento.trim()) {
      toast.error("Informe sua data de nascimento.");
      return false;
    }

    const cepDigits = formData.cep.replace(/\D/g, "");
    if (cepDigits.length !== 8) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return false;
    }

    if (!formData.rua.trim()) {
      toast.error("Informe a rua / logradouro.");
      return false;
    }

    if (!formData.numero.trim()) {
      toast.error("Informe o número do endereço.");
      return false;
    }

    if (!formData.bairro.trim()) {
      toast.error("Informe o bairro.");
      return false;
    }

    if (!formData.cidade.trim()) {
      toast.error("Informe a cidade.");
      return false;
    }

    if (!formData.estado.trim()) {
      toast.error("Selecione o estado.");
      return false;
    }

    if (!formData.pais.trim()) {
      toast.error("Selecione o país.");
      return false;
    }

    return true;
  };

  const handleGoToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1()) return;
    setStep(2);
  };

  const handleFinishEnrollment = async () => {
    if (!selectedCourse) return;
    setIsSubmitting(true);

    const isCard = paymentMethod === "cartao_credito";
    const valorTotal = isCard ? formatBRL(pricing.cardTotal) : formatBRL(pricing.cashTotal);
    const valorParcela = isCard ? selectedInstallmentOption.formattedValue : formatBRL(pricing.cashTotal);

    try {
      const response = await fetch("/api/tecnico-competencia-inscricao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          curso: selectedCourse.name,
          categoria: selectedCourse.category,
          formaPagamento: paymentMethod,
          parcelas: isCard ? installments : 1,
          valorParcela,
          valorTotal,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Erro ao enviar sua inscrição. Tente novamente.");
      }

      trackFormSubmit(`inscricao_tecnico_competencia_${selectedCourse.id}`);
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", {
          content_name: selectedCourse.name,
          value: isCard ? pricing.cardTotal : pricing.cashTotal,
          currency: "BRL",
        });
      }

      toast.success("Solicitação de inscrição enviada com sucesso!");
      setStep(3);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao concluir a inscrição.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const firstName = formData.nome.trim().split(" ")[0] || "Aluno";
  const paymentSummaryText =
    paymentMethod === "cartao_credito"
      ? `Cartão de Crédito em ${installments}x de ${selectedInstallmentOption.formattedValue} sem juros (Total: ${formatBRL(pricing.cardTotal)})`
      : `À vista por Boleto (${formatBRL(pricing.cashTotal)})`;

  const handleOpenConfirmationWhatsApp = () => {
    trackWhatsAppClick("inscricao_tecnico_competencia_conclusao");
    if (typeof window.fbq === "function") {
      window.fbq("track", "Contact");
    }
    const msg = `Olá! Meu nome é ${formData.nome.trim()} e acabei de enviar minha solicitação de inscrição no site para o curso ${selectedCourse?.name || "Técnico por Competência"} (${paymentSummaryText}). Gostaria de receber o link de pagamento para efetivar minha matrícula e iniciar minha certificação técnica!`;
    window.open(
      `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-hidden">
      <main className="flex-1 py-4 sm:py-8 px-3 sm:px-4">
        <div className="container mx-auto max-w-5xl px-0 sm:px-4">
          {/* Topo limpo focado em conversão (sem header, sem logo e sem links de saída) */}
          {step < 3 && (
            <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-between gap-2.5">
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-300 hover:text-white hover:bg-slate-800/80 px-2.5 sm:px-3 h-9 text-xs sm:text-sm"
                onClick={() => (step === 2 ? setStep(1) : navigate("/tecnico-por-competencia"))}
              >
                <ArrowLeft className="h-4 w-4 mr-1.5 flex-shrink-0" />
                {step === 2 ? "Voltar para Dados" : "Voltar aos Cursos"}
              </Button>

              <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
                <span>Inscrição Segura • Sem Taxa</span>
              </Badge>
            </div>
          )}

          {/* Stepper Visual Responsivo (sem cortes no mobile ou desktop) */}
          {step < 3 && (
            <div className="mb-6 sm:mb-8">
              <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-3xl mx-auto">
                {[
                  { num: 1, shortLabel: "Seus Dados", fullLabel: "Identificação do Aluno" },
                  { num: 2, shortLabel: "Pagamento", fullLabel: "Forma de Pagamento" },
                  { num: 3, shortLabel: "Conclusão", fullLabel: "Confirmação" },
                ].map((item) => {
                  const isActive = step === item.num;
                  const isDone = step > item.num;
                  return (
                    <div
                      key={item.num}
                      className={`rounded-xl border px-2 py-2.5 sm:px-3.5 sm:py-3 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 text-center sm:text-left transition-all ${
                        isActive
                          ? "bg-blue-600/20 border-blue-500 text-white shadow-lg shadow-blue-950/40"
                          : isDone
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-900/70 border-slate-800 text-slate-500"
                      }`}
                    >
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0 ${
                          isActive
                            ? "bg-blue-500 text-white"
                            : isDone
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : item.num}
                      </div>
                      <span className="text-[11px] font-bold leading-tight sm:hidden">
                        {item.shortLabel}
                      </span>
                      <span className="hidden sm:inline text-xs md:text-sm font-bold leading-tight">
                        {item.fullLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Banner do Curso Selecionado (Etapas 1 e 2) */}
          {step < 3 && selectedCourse && courseDetails && (
            <div className="mb-6 sm:mb-8 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="grid md:grid-cols-[210px_1fr] items-stretch">
                <div className="relative h-32 sm:h-36 md:h-auto bg-slate-800">
                  <img
                    src={courseDetails.imageUrl}
                    alt={selectedCourse.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-slate-900/85 via-slate-900/20 to-transparent" />
                </div>

                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[11px]">
                        <GraduationCap className="h-3.5 w-3.5 mr-1" />
                        Curso Selecionado
                      </Badge>
                      <span className="text-xs text-slate-400">{selectedCourse.category}</span>
                    </div>

                    <h1 className="text-lg sm:text-2xl font-black text-white leading-snug break-words">
                      {selectedCourse.name}
                    </h1>

                    <div className="flex flex-col xs:flex-row flex-wrap items-start xs:items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-0.5">
                      <span>
                        Boleto à vista:{" "}
                        <strong className="text-emerald-400 font-extrabold">
                          {formatBRL(pricing.cashTotal)}
                        </strong>
                      </span>
                      <span>
                        Cartão sem juros:{" "}
                        <strong className="text-blue-300 font-extrabold">
                          até 12x de {formatBRL(pricing.cardTotal / 12)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {step === 1 && (
                    <div className="w-full lg:w-64 flex-shrink-0">
                      <Label className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5 block">
                        Alterar curso (se desejar)
                      </Label>
                      <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                        <SelectTrigger className="bg-slate-950 border-slate-700 text-white text-xs sm:text-sm h-10 w-full">
                          <SelectValue placeholder="Selecione um curso" />
                        </SelectTrigger>
                        <SelectContent className="max-h-72">
                          {allCourses.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== ETAPA 1: IDENTIFICAÇÃO DO ALUNO ==================== */}
          {step === 1 && (
            <form
              onSubmit={handleGoToPayment}
              className="bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200"
            >
              {/* Barra de Título estilo Ficha Oficial */}
              <div className="bg-slate-700 text-white px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-300 flex-shrink-0" />
                  <h2 className="text-sm sm:text-base font-extrabold tracking-wide uppercase">
                    Identificação do Aluno
                  </h2>
                </div>
                <span className="text-[11px] sm:text-xs text-slate-300">Campos com * são obrigatórios</span>
              </div>

              <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
                {/* Honeypot anti-bot invisível */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    name="website_hp"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website_hp}
                    onChange={(e) => setFormData((prev) => ({ ...prev, website_hp: e.target.value }))}
                  />
                </div>

                {/* Linha 1: CPF | Nome | E-mail | Celular */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-3">
                    <Label htmlFor="cpf" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      CPF <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="cpf"
                      inputMode="numeric"
                      required
                      placeholder="000.000.000-00"
                      value={formData.cpf}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, cpf: formatCpf(e.target.value) }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-4">
                    <Label htmlFor="nome" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Nome <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="nome"
                      autoComplete="name"
                      required
                      maxLength={140}
                      placeholder="Nome completo"
                      value={formData.nome}
                      onChange={(e) => setFormData((prev) => ({ ...prev, nome: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <Label htmlFor="email" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      E-mail <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={140}
                      placeholder="seuemail@exemplo.com"
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <Label htmlFor="celular" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Celular <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="celular"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      maxLength={15}
                      placeholder="(92) 99999-9999"
                      value={formData.celular}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, celular: formatPhone(e.target.value) }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Linha 2: Nacionalidade | Naturalidade | Sexo */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="nacionalidade" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Nacionalidade <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="nacionalidade"
                      required
                      maxLength={60}
                      placeholder="brasileira"
                      value={formData.nacionalidade}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, nacionalidade: e.target.value }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="naturalidade" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Naturalidade <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="naturalidade"
                      required
                      maxLength={100}
                      placeholder="Cidade/UF"
                      value={formData.naturalidade}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, naturalidade: e.target.value }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="sexo" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Sexo <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.sexo}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, sexo: value }))}
                    >
                      <SelectTrigger id="sexo" className="bg-white border-slate-300 text-slate-900 text-base sm:text-sm h-11 sm:h-10">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Feminino">Feminino</SelectItem>
                        <SelectItem value="Masculino">Masculino</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Linha 3: RG | Órgão emissor | Estado civil | Data de nascimento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="rg" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      RG <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="rg"
                      required
                      inputMode="numeric"
                      maxLength={30}
                      placeholder="Número do RG"
                      value={formData.rg}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rg: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="orgaoEmissor" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Órgão emissor <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="orgaoEmissor"
                      required
                      maxLength={40}
                      placeholder="Ex: SSP/AM"
                      value={formData.orgaoEmissor}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, orgaoEmissor: e.target.value }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="estadoCivil" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Estado civil <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.estadoCivil}
                      onValueChange={(value) =>
                        setFormData((prev) => ({ ...prev, estadoCivil: value }))
                      }
                    >
                      <SelectTrigger id="estadoCivil" className="bg-white border-slate-300 text-slate-900 text-base sm:text-sm h-11 sm:h-10">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Solteiro(a)">Solteiro(a)</SelectItem>
                        <SelectItem value="Casado(a)">Casado(a)</SelectItem>
                        <SelectItem value="União Estável">União Estável</SelectItem>
                        <SelectItem value="Divorciado(a)">Divorciado(a)</SelectItem>
                        <SelectItem value="Viúvo(a)">Viúvo(a)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="dataNascimento" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Data de nascimento <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="dataNascimento"
                      required
                      type="date"
                      value={formData.dataNascimento}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, dataNascimento: e.target.value }))
                      }
                      className="bg-white border-slate-300 text-slate-900 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Linha 4: CEP | Rua | Número | Complemento */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-200">
                  <div className="lg:col-span-2">
                    <Label htmlFor="cep" className="text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                      <span>
                        CEP <span className="text-red-500">*</span>
                      </span>
                      {isLookingUpCep && <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />}
                    </Label>
                    <Input
                      id="cep"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      required
                      maxLength={9}
                      placeholder="00000-000"
                      value={formData.cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-5">
                    <Label htmlFor="rua" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Rua <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="rua"
                      autoComplete="street-address"
                      required
                      maxLength={180}
                      placeholder="Nome da rua / avenida"
                      value={formData.rua}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rua: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <Label htmlFor="numero" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Número <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="numero"
                      inputMode="numeric"
                      required
                      maxLength={30}
                      placeholder="Nº"
                      value={formData.numero}
                      onChange={(e) => setFormData((prev) => ({ ...prev, numero: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-3">
                    <Label htmlFor="complemento" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Complemento
                    </Label>
                    <Input
                      id="complemento"
                      maxLength={120}
                      placeholder="Apto, bloco, casa..."
                      value={formData.complemento}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, complemento: e.target.value }))
                      }
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Linha 5: Bairro | Cidade | Estado | País */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-4">
                    <Label htmlFor="bairro" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Bairro <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="bairro"
                      required
                      maxLength={120}
                      placeholder="Seu bairro"
                      value={formData.bairro}
                      onChange={(e) => setFormData((prev) => ({ ...prev, bairro: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-4">
                    <Label htmlFor="cidade" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Cidade <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="cidade"
                      required
                      maxLength={120}
                      placeholder="Sua cidade"
                      value={formData.cidade}
                      onChange={(e) => setFormData((prev) => ({ ...prev, cidade: e.target.value }))}
                      className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 text-base sm:text-sm h-11 sm:h-10"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <Label htmlFor="estado" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      Estado <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.estado}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, estado: value }))}
                    >
                      <SelectTrigger id="estado" className="bg-white border-slate-300 text-slate-900 text-base sm:text-sm h-11 sm:h-10">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        {BRAZILIAN_STATES.map((st) => (
                          <SelectItem key={st.uf} value={st.uf}>
                            {st.uf} — {st.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="lg:col-span-2">
                    <Label htmlFor="pais" className="text-xs font-bold text-slate-700 mb-1.5 block">
                      País <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.pais}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, pais: value }))}
                    >
                      <SelectTrigger id="pais" className="bg-white border-slate-300 text-slate-900 text-base sm:text-sm h-11 sm:h-10">
                        <SelectValue placeholder="Brasil" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Brasil">Brasil</SelectItem>
                        <SelectItem value="Outro">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Botão Próxima Etapa */}
                <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
                  <p className="text-xs text-slate-500">
                    Seus dados são usados exclusivamente para o pré-cadastro oficial da sua certificação técnica.
                  </p>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-8 py-6 rounded-xl shadow-lg"
                  >
                    CONTINUAR PARA PAGAMENTO
                    <ArrowRight className="h-5 w-5 ml-2" />
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* ==================== ETAPA 2: FORMA DE PAGAMENTO ==================== */}
          {step === 2 && selectedCourse && (
            <div className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-8 space-y-5 sm:space-y-6">
              <div>
                <Badge className="bg-blue-500/20 text-blue-300 border border-blue-400/30 mb-2">
                  Etapa 2 de 2 • Escolha o Pagamento
                </Badge>
                <h2 className="text-xl sm:text-3xl font-black text-white leading-tight">
                  Como prefere realizar o pagamento?
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Nossa equipe enviará o link de pagamento ou boleto à vista diretamente no seu WhatsApp para efetivar sua matrícula.
                </p>
              </div>

              {/* Opções de Pagamento */}
              <div className="grid md:grid-cols-2 gap-4">
                {/* Opção 1: À vista por Boleto */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("boleto_vista")}
                  className={`text-left rounded-2xl p-5 border-2 transition-all relative ${
                    paymentMethod === "boleto_vista"
                      ? "bg-emerald-950/50 border-emerald-500 shadow-lg shadow-emerald-950/50"
                      : "bg-slate-950/70 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                      <Barcode className="h-6 w-6" />
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full">
                      Maior Desconto
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white">À vista por Boleto</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Pagamento único à vista com desconto especial e sem taxa de matrícula.
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-emerald-400">
                      {formatBRL(pricing.cashTotal)}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">à vista</span>
                  </div>
                </button>

                {/* Opção 2: Cartão de Crédito em até 12x sem juros */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cartao_credito")}
                  className={`text-left rounded-2xl p-5 border-2 transition-all relative ${
                    paymentMethod === "cartao_credito"
                      ? "bg-blue-950/50 border-blue-500 shadow-lg shadow-blue-950/50"
                      : "bg-slate-950/70 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400">
                      <CreditCard className="h-6 w-6" />
                    </div>
                    <span className="bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full">
                      Até 12x Sem Juros
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white">Cartão de Crédito</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-4">
                    Parcele de 1x até 12x sem juros no cartão de crédito, sem taxa de matrícula.
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-black text-blue-400">
                      12x de {formatBRL(pricing.cardTotal / 12)}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 block mt-1">
                    Total no cartão: <strong className="text-slate-200">{formatBRL(pricing.cardTotal)}</strong>
                  </span>
                </button>
              </div>

              {/* Seletor de Parcelas (quando Cartão de Crédito está selecionado) */}
              {paymentMethod === "cartao_credito" && (
                <div className="bg-slate-950 border border-blue-500/40 rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <Label htmlFor="parcelas" className="text-sm font-extrabold text-white block">
                        Escolha a quantidade de parcelas (até 12x sem juros)
                      </Label>
                      <p className="text-xs text-slate-400">
                        Selecione abaixo para visualizar o valor exato de cada parcela.
                      </p>
                    </div>
                    <Badge className="bg-blue-500/20 text-blue-200 border border-blue-400/40 self-start sm:self-center">
                      Total: {formatBRL(pricing.cardTotal)}
                    </Badge>
                  </div>

                  <Select
                    value={String(installments)}
                    onValueChange={(v) => setInstallments(Number(v))}
                  >
                    <SelectTrigger
                      id="parcelas"
                      className="bg-slate-900 border-slate-700 text-white h-12 text-base font-bold"
                    >
                      <SelectValue placeholder="Escolha as parcelas" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {installmentOptions.map((opt) => (
                        <SelectItem key={opt.count} value={String(opt.count)}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Destaque da parcela escolhida */}
                  <div className="bg-blue-950/40 border border-blue-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-200">
                      Condição selecionada no cartão:
                    </span>
                    <span className="text-lg sm:text-xl font-black text-white">
                      {installments}x de{" "}
                      <span className="text-emerald-400">
                        {selectedInstallmentOption.formattedValue}
                      </span>{" "}
                      <span className="text-xs font-semibold text-blue-300">sem juros</span>
                    </span>
                  </div>
                </div>
              )}

              {/* Resumo antes de Concluir */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2.5 text-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-xs sm:text-sm text-slate-400">Aluno:</span>
                  <span className="font-bold text-white sm:text-right break-words">{formData.nome}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-xs sm:text-sm text-slate-400">Curso:</span>
                  <span className="font-bold text-white sm:text-right break-words">{selectedCourse.name}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-xs sm:text-sm text-slate-400">Taxa de Matrícula:</span>
                  <span className="font-bold text-emerald-400">Isenta (R$ 0,00)</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-2 pt-2.5 border-t border-slate-800">
                  <span className="text-xs sm:text-sm text-slate-300 font-semibold">Pagamento escolhido:</span>
                  <span className="font-extrabold text-emerald-400 sm:text-right break-words">
                    {paymentSummaryText}
                  </span>
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => setStep(1)}
                  className="w-full sm:w-auto border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 py-6 px-6 rounded-xl"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Revisar Meus Dados
                </Button>

                <Button
                  type="button"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={handleFinishEnrollment}
                  className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-base py-6 px-10 rounded-xl shadow-xl shadow-emerald-950/60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      ENVIANDO INSCRIÇÃO...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-5 w-5 mr-2" />
                      CONCLUIR INSCRIÇÃO
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* ==================== ETAPA 3: TELA FINAL GAMIFICADA ==================== */}
          {step === 3 && selectedCourse && (
            <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-500">
              {/* Card Principal de Conquista Desbloqueada */}
              <div className="relative overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950/40 p-5 sm:p-10 shadow-2xl shadow-emerald-950/40 text-center">
                {/* Glow decorativo */}
                <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />

                <div className="relative z-10 flex flex-col items-center">
                  {/* Badge Gamificado */}
                  <div className="inline-flex items-center justify-center flex-wrap gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 px-3.5 py-1.5 text-amber-300 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider mb-5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                    <span>Conquista Desbloqueada • Fase 1 (+100 XP)</span>
                  </div>

                  {/* Troféu central com anel brilhante */}
                  <div className="relative mb-5">
                    <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full bg-gradient-to-br from-emerald-400 via-teal-500 to-blue-600 p-1 shadow-xl shadow-emerald-500/30">
                      <div className="h-full w-full rounded-full bg-slate-950 flex items-center justify-center">
                        <Trophy className="h-9 w-9 sm:h-11 sm:w-11 text-amber-400" />
                      </div>
                    </div>
                    <span className="absolute -bottom-1 -right-1 h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg border-2 border-slate-950">
                      <Check className="h-4 w-4 sm:h-5 sm:w-5 stroke-[3]" />
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-4xl font-black text-white mb-3 leading-tight">
                    Parabéns, {firstName}! <br className="hidden sm:block" />
                    <span className="bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                      Solicitação de Inscrição Recebida!
                    </span>
                  </h1>

                  <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed mb-6">
                    Nossa equipe recebeu sua solicitação de inscrição para{" "}
                    <strong className="text-white">{selectedCourse.name}</strong> e{" "}
                    <strong className="text-emerald-300">
                      em breve entrará em contato com você pelo WhatsApp
                    </strong>{" "}
                    para enviar o link de pagamento, efetivar sua matrícula e dar início ao
                    processo da sua certificação técnica.
                  </p>

                  {/* Barra de Progresso da Jornada */}
                  <div className="w-full max-w-xl bg-slate-950/90 border border-slate-800 rounded-2xl p-4 sm:p-5 text-left mb-6 sm:mb-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-extrabold mb-2">
                      <span className="text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 flex-shrink-0" />
                        Progresso da Certificação
                      </span>
                      <span className="text-amber-300">Nível 1/4 • 25%</span>
                    </div>

                    <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden mb-4 sm:mb-5">
                      <div className="h-full w-1/4 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 transition-all duration-700" />
                    </div>

                    <div className="space-y-3">
                      {/* Fase 1 */}
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                        <div className="h-7 w-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="h-4 w-4 stroke-[3]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-extrabold text-white">
                              1. Inscrição Solicitada
                            </span>
                            <span className="text-[11px] font-bold text-emerald-400">Concluída</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5 break-words">
                            Seus dados e sua opção de pagamento ({paymentSummaryText}) foram enviados à nossa equipe.
                          </p>
                        </div>
                      </div>

                      {/* Fase 2 */}
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-500/10 border border-blue-500/40">
                        <div className="h-7 w-7 rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0 mt-0.5 animate-pulse">
                          <MessageCircle className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-extrabold text-blue-200">
                              2. Envio do Link no WhatsApp
                            </span>
                            <span className="text-[11px] font-bold text-amber-300">Em andamento</span>
                          </div>
                          <p className="text-xs text-slate-300 mt-0.5 break-words">
                            Nossa equipe vai chamar você no WhatsApp{" "}
                            <strong>{formData.celular}</strong> para enviar o link/boleto e ativar sua matrícula.
                          </p>
                        </div>
                      </div>

                      {/* Fase 3 */}
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 opacity-75">
                        <div className="h-7 w-7 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Lock className="h-3.5 w-3.5" />
                        </div>
                        <div className="flex-1">
                          <span className="text-sm font-bold text-slate-300 block">
                            3. Matrícula Efetivada & Análise Documental
                          </span>
                          <p className="text-xs text-slate-500">
                            Envio dos documentos e validação da experiência profissional.
                          </p>
                        </div>
                      </div>

                      {/* Fase 4 */}
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 opacity-75">
                        <div className="h-7 w-7 rounded-full bg-slate-800 text-amber-400/70 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Award className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <span className="text-sm font-bold text-slate-300 block">
                            4. Avaliações Online & Diploma Técnico (SISTEC/MEC)
                          </span>
                          <p className="text-xs text-slate-500">
                            Conquista final da sua certificação técnica reconhecida nacionalmente.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Botões finais */}
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xl">
                    <Button
                      type="button"
                      size="lg"
                      onClick={handleOpenConfirmationWhatsApp}
                      className="w-full sm:flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm sm:text-base py-6 rounded-xl shadow-lg shadow-emerald-950/50"
                    >
                      <MessageCircle className="h-5 w-5 mr-2" />
                      FALAR NO WHATSAPP AGORA
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => navigate("/")}
                      className="w-full sm:w-auto border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-sm sm:text-base py-6 px-6 rounded-xl"
                    >
                      <Home className="h-5 w-5 mr-2" />
                      Voltar para a Página Inicial
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
