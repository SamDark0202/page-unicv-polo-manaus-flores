import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useCoursesQuery } from "@/hooks/useCourses";
import { COURSE_MODALITY_LABEL } from "@/lib/courseRoute";
import {
  formatBRL,
  getBoletoInstallmentOptions,
  getBoletoTotal,
  getCashPrice,
  getCashSavings,
  SEMIPRESENCIAL_POLOS,
} from "@/lib/graduationPricing";
import {
  mergeStudentDocumentsToPdf,
  type StudentDocumentEntry,
} from "@/lib/mergeDocumentsToPdf";
import {
  BRAZILIAN_STATES,
  COR_RACA_OPTIONS,
  COUNTRIES,
  ESTADO_CIVIL_OPTIONS,
  fetchCitiesByStateUf,
  NECESSIDADES_ESPECIAIS_OPTIONS,
  VENCIMENTO_DIAS_OPTIONS,
} from "@/data/locationsData";
import { trackFormSubmit } from "@/lib/tracker";
import type { Course } from "@/types/course";
import {
  ArrowLeft,
  ArrowRight,
  Barcode,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  GraduationCap,
  Info,
  Loader2,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Ticket,
  Upload,
  User,
  X,
} from "lucide-react";

type PaymentMethod = "boleto_parcelado" | "avista";
type IdDocumentType = "rg" | "cnh";

type AppliedCoupon = {
  codigo: string;
  descricao: string | null;
  tipoDesconto: "percentual" | "valor_fixo";
  valorDesconto: number;
  aplicarEm: "taxa_matricula" | "curso_avista" | "curso_boleto";
  descontoTaxa: number;
  taxaFinal: number;
  descontoCurso: number;
  parcelas: number;
  valorParcelaFinal: number;
  valorTotalFinal: number;
  isentoTaxa: boolean;
};

type DocKey =
  | "rgFrenteVerso"
  | "cnhDoc"
  | "cpfDoc"
  | "comprovanteResidencia"
  | "certificadoEnsinoMedio"
  | "certidaoNascimentoCasamento"
  | "comprovacaoFuncional";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB por arquivo antes da compressão

function formatCpf(val: string) {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function isValidCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += Number(digits[i]) * (10 - i);
  let check1 = (sum * 10) % 11;
  if (check1 === 10) check1 = 0;
  if (check1 !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) sum += Number(digits[i]) * (11 - i);
  let check2 = (sum * 10) % 11;
  if (check2 === 10) check2 = 0;
  return check2 === Number(digits[10]);
}

function formatPhone(val: string) {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

function formatCep(val: string) {
  const digits = val.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
}

function formatDatePtBr(iso: string): string {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isAcceptedDocumentFile(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  if (mime === "application/pdf" || mime.startsWith("image/")) {
    return true;
  }
  return /\.(pdf|jpe?g|jfif|png|webp|gif|bmp|avif)$/i.test(file.name);
}

export default function InscricaoGraduacao() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: allCourses = [], isLoading: isLoadingCourses } = useCoursesQuery({ activeOnly: true });

  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);
  const maxFirstInstallmentIso = useMemo(() => toIsoDate(addDays(today, 45)), [today]);
  const cashDeadlineIso = useMemo(() => toIsoDate(addDays(today, 7)), [today]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState<string>("");

  // Cupom de desconto (Passo 4)
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  // Checkout Pro redirect state (Etapa 5 — somente boleto)
  const [checkoutInfo, setCheckoutInfo] = useState<{
    protocolo: string;
    checkoutUrl: string | null;
    taxaMatricula: number;
    pendingCheckoutConfig?: boolean;
  } | null>(null);

  // Cidades por UF (Endereço e Naturalidade)
  const [addressCities, setAddressCities] = useState<string[]>([]);
  const [loadingAddressCities, setLoadingAddressCities] = useState(false);
  const [birthCities, setBirthCities] = useState<string[]>([]);
  const [loadingBirthCities, setLoadingBirthCities] = useState(false);

  // Dados do formulário
  const [formData, setFormData] = useState({
    // Passo 1 — Endereço (sem Zona)
    cep: "",
    pais: "Brasil",
    estado: "AM",
    cidade: "Manaus",
    endereco: "",
    bairro: "",
    numero: "",
    complemento: "",

    // Passo 2 — Dados do Aluno
    cpf: "",
    nome: "",
    email: "",
    celular: "",
    rg: "",
    orgaoExpedidor: "",
    dataNascimento: "",
    sexo: "",
    corRaca: "",
    estadoCivil: "",
    nacionalidade: "Brasil",
    estadoNaturalidade: "AM",
    cidadeNaturalidade: "Manaus",
    nomeMae: "",
    nomePai: "",
    necessidadesEspeciais: "Não Possui Deficiência",
    origemEscolaPublica: "",

    // Passo 4 — Pagamento, Polo e LGPD
    poloSemipresencial: "",
    formaPagamento: "boleto_parcelado" as PaymentMethod,
    parcelasBoleto: 36,
    dataPrimeiraMensalidade: toIsoDate(addDays(new Date(), 10)),
    diaVencimento: 10,
    lgpdAceito: false,

    // Honeypot anti-bot
    website_hp: "",
  });

  // Passo 3 — Documentos
  const [idDocumentType, setIdDocumentType] = useState<IdDocumentType>("rg");
  const [documents, setDocuments] = useState<Record<DocKey, File | null>>({
    rgFrenteVerso: null,
    cnhDoc: null,
    cpfDoc: null,
    comprovanteResidencia: null,
    certificadoEnsinoMedio: null,
    certidaoNascimentoCasamento: null,
    comprovacaoFuncional: null,
  });

  const fileInputRefs = useRef<Partial<Record<DocKey, HTMLInputElement | null>>>({});

  // Inicializa curso selecionado a partir dos parâmetros da URL (?curso=slug&modalidade=...)
  useEffect(() => {
    if (!allCourses.length || selectedCourseId) return;
    const cursoParam = (searchParams.get("curso") || "").trim().toLowerCase();
    const modParam = (searchParams.get("modalidade") || "").trim().toLowerCase();

    const exactMatch = allCourses.find(
      (c) =>
        (c.slug.toLowerCase() === cursoParam || c.id === cursoParam) &&
        (!modParam || c.modality === modParam)
    );
    if (exactMatch) {
      setSelectedCourseId(exactMatch.id);
      return;
    }

    const slugMatch = allCourses.find((c) => c.slug.toLowerCase() === cursoParam);
    if (slugMatch) {
      setSelectedCourseId(slugMatch.id);
      return;
    }

    const modMatch = modParam ? allCourses.find((c) => c.modality === modParam) : null;
    setSelectedCourseId((modMatch || allCourses[0]).id);
  }, [allCourses, searchParams, selectedCourseId]);

  const selectedCourse: Course | null = useMemo(() => {
    return allCourses.find((c) => c.id === selectedCourseId) || allCourses[0] || null;
  }, [allCourses, selectedCourseId]);

  const isSemipresencial = Boolean(
    selectedCourse &&
      (selectedCourse.deliveryMode === "semipresencial" || selectedCourse.modality === "licenciatura")
  );

  const boletoOptions = useMemo(() => {
    return selectedCourse ? getBoletoInstallmentOptions(selectedCourse) : [];
  }, [selectedCourse]);

  // Atualiza parcela padrão ao trocar de curso
  useEffect(() => {
    if (!selectedCourse) return;
    const defaultCount = selectedCourse.boletoInstallments || boletoOptions[0]?.count || 36;
    setFormData((prev) => ({ ...prev, parcelasBoleto: defaultCount }));
  }, [selectedCourse?.id]);

  // Carrega cidades do Endereço quando UF muda (Brasil)
  useEffect(() => {
    if (formData.pais !== "Brasil" || !formData.estado) {
      setAddressCities([]);
      return;
    }
    let cancelled = false;
    setLoadingAddressCities(true);
    fetchCitiesByStateUf(formData.estado)
      .then((list) => {
        if (!cancelled) setAddressCities(list);
      })
      .catch(() => {
        if (!cancelled) setAddressCities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAddressCities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formData.pais, formData.estado]);

  // Carrega cidades da Naturalidade quando UF muda (Brasil)
  useEffect(() => {
    if (formData.nacionalidade !== "Brasil" || !formData.estadoNaturalidade) {
      setBirthCities([]);
      return;
    }
    let cancelled = false;
    setLoadingBirthCities(true);
    fetchCitiesByStateUf(formData.estadoNaturalidade)
      .then((list) => {
        if (!cancelled) setBirthCities(list);
      })
      .catch(() => {
        if (!cancelled) setBirthCities([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingBirthCities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [formData.nacionalidade, formData.estadoNaturalidade]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const selectedBoletoOption = useMemo(() => {
    return (
      boletoOptions.find((o) => o.count === formData.parcelasBoleto) ||
      boletoOptions.find((o) => o.isDefault) ||
      boletoOptions[0] ||
      null
    );
  }, [boletoOptions, formData.parcelasBoleto]);

  const cashPrice = selectedCourse ? getCashPrice(selectedCourse) : null;
  const cashSavings = selectedCourse ? getCashSavings(selectedCourse) : null;
  const enrollmentFee = selectedCourse?.enrollmentFee ?? 99;

  const effectiveEnrollmentFee =
    formData.formaPagamento === "boleto_parcelado"
      ? appliedCoupon?.aplicarEm === "taxa_matricula"
        ? appliedCoupon.taxaFinal
        : enrollmentFee
      : 0;

  const effectiveCashPrice =
    formData.formaPagamento === "avista" && appliedCoupon?.aplicarEm === "curso_avista"
      ? appliedCoupon.valorTotalFinal
      : cashPrice;

  const effectiveBoletoInstallmentValue =
    formData.formaPagamento === "boleto_parcelado" && appliedCoupon?.aplicarEm === "curso_boleto"
      ? appliedCoupon.valorParcelaFinal
      : selectedBoletoOption?.installmentValue ?? null;

  const isFeeExemptByCoupon =
    formData.formaPagamento === "boleto_parcelado" && Boolean(appliedCoupon?.isentoTaxa) && effectiveEnrollmentFee === 0;

  // Limpa cupom se mudar curso, modalidade de pagamento ou parcelas (evita valor defasado)
  useEffect(() => {
    if (!appliedCoupon) return;
    const stillCompatible =
      (appliedCoupon.aplicarEm === "curso_avista" && formData.formaPagamento === "avista") ||
      ((appliedCoupon.aplicarEm === "taxa_matricula" || appliedCoupon.aplicarEm === "curso_boleto") &&
        formData.formaPagamento === "boleto_parcelado" &&
        (appliedCoupon.aplicarEm !== "curso_boleto" || appliedCoupon.parcelas === formData.parcelasBoleto));
    if (!stillCompatible) {
      setAppliedCoupon(null);
      setCouponError(null);
    }
  }, [selectedCourse?.id, formData.formaPagamento, formData.parcelasBoleto]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!code) {
      setCouponError("Digite o código do cupom.");
      return;
    }
    if (!selectedCourse) return;

    setIsValidatingCoupon(true);
    setCouponError(null);
    try {
      const qs = new URLSearchParams({
        cupom: code,
        courseId: selectedCourse.id,
        formaPagamento: formData.formaPagamento,
        parcelas: String(selectedBoletoOption?.count || formData.parcelasBoleto || 36),
      });
      const res = await fetch(`/api/graduacao-matricula?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.valid) {
        setAppliedCoupon(null);
        setCouponError(data?.error || "Cupom inválido ou indisponível.");
        return;
      }
      setAppliedCoupon(data as AppliedCoupon);
      setCouponInput(data.codigo || code);
      setCouponError(null);
      toast.success(`Cupom ${data.codigo} aplicado!`);
    } catch {
      setCouponError("Não foi possível validar o cupom agora. Tente novamente.");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  };

  // Opções para SearchableSelect
  const countryOptions = useMemo(
    () => COUNTRIES.map((c) => ({ value: c, label: c })),
    []
  );
  const stateOptions = useMemo(
    () => BRAZILIAN_STATES.map((st) => ({ value: st.uf, label: `${st.name} (${st.uf})`, keywords: `${st.uf} ${st.name}` })),
    []
  );
  const addressCityOptions = useMemo(
    () => addressCities.map((c) => ({ value: c, label: c })),
    [addressCities]
  );
  const birthCityOptions = useMemo(
    () => birthCities.map((c) => ({ value: c, label: c })),
    [birthCities]
  );
  const corRacaOptions = useMemo(
    () => COR_RACA_OPTIONS.map((v) => ({ value: v, label: v })),
    []
  );
  const necessidadesOptions = useMemo(
    () => NECESSIDADES_ESPECIAIS_OPTIONS.map((v) => ({ value: v, label: v })),
    []
  );
  const courseSearchOptions = useMemo(
    () =>
      allCourses.map((c) => ({
        value: c.id,
        label: `${c.name} (${COURSE_MODALITY_LABEL[c.modality]} • ${c.deliveryMode === "semipresencial" ? "Semipresencial" : "EAD"})`,
        keywords: `${c.name} ${c.modality} ${c.deliveryMode}`,
      })),
    [allCourses]
  );

  // Busca automática de CEP server-side
  const handleCepChange = async (rawValue: string) => {
    const formatted = formatCep(rawValue);
    setFormData((prev) => ({ ...prev, cep: formatted }));
    const digits = formatted.replace(/\D/g, "");
    if (digits.length === 8) {
      setIsLookingUpCep(true);
      try {
        const res = await fetch(`/api/graduacao-matricula?cep=${digits}`);
        if (res.ok) {
          const data = await res.json();
          setFormData((prev) => ({
            ...prev,
            pais: "Brasil",
            endereco: data.rua || prev.endereco,
            bairro: data.bairro || prev.bairro,
            estado: data.estado || prev.estado,
            cidade: data.cidade || prev.cidade,
          }));
        }
      } catch {
        // Permite preenchimento manual
      } finally {
        setIsLookingUpCep(false);
      }
    }
  };

  const handleFileSelect = (key: DocKey, file: File | null) => {
    if (!file) {
      setDocuments((prev) => ({ ...prev, [key]: null }));
      return;
    }
    if (!isAcceptedDocumentFile(file)) {
      toast.error("Formato inválido. Envie apenas PDF, JPG, PNG ou WEBP.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("Arquivo muito grande. O limite por documento é de 10 MB.");
      return;
    }
    setDocuments((prev) => ({ ...prev, [key]: file }));
  };

  const validateStep1 = () => {
    if (!selectedCourse) {
      toast.error("Selecione o curso desejado.");
      return false;
    }
    if (formData.cep.replace(/\D/g, "").length !== 8) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return false;
    }
    if (!formData.pais.trim()) {
      toast.error("Selecione o país.");
      return false;
    }
    if (!formData.estado.trim()) {
      toast.error("Informe o estado.");
      return false;
    }
    if (!formData.cidade.trim()) {
      toast.error("Informe a cidade.");
      return false;
    }
    if (!formData.endereco.trim()) {
      toast.error("Informe o endereço / logradouro.");
      return false;
    }
    if (!formData.bairro.trim()) {
      toast.error("Informe o bairro.");
      return false;
    }
    if (!formData.numero.trim()) {
      toast.error("Informe o número do endereço.");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!isValidCpf(formData.cpf)) {
      toast.error("Informe um CPF válido.");
      return false;
    }
    if (formData.nome.trim().length < 3) {
      toast.error("Informe o nome completo do aluno.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      toast.error("Informe um e-mail válido.");
      return false;
    }
    const phoneDigits = formData.celular.replace(/\D/g, "");
    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      toast.error("Informe um celular/WhatsApp válido com DDD.");
      return false;
    }
    if (!formData.rg.trim()) {
      toast.error("Informe o número do RG.");
      return false;
    }
    if (!formData.orgaoExpedidor.trim()) {
      toast.error("Informe o órgão expedidor do RG.");
      return false;
    }
    if (!formData.dataNascimento.trim()) {
      toast.error("Informe a data de nascimento.");
      return false;
    }
    if (formData.sexo !== "Masculino" && formData.sexo !== "Feminino") {
      toast.error("Selecione o sexo (Masculino ou Feminino).");
      return false;
    }
    if (!formData.corRaca.trim()) {
      toast.error("Selecione a cor/raça.");
      return false;
    }
    if (!formData.estadoCivil.trim()) {
      toast.error("Selecione o estado civil.");
      return false;
    }
    if (!formData.nacionalidade.trim()) {
      toast.error("Selecione a nacionalidade.");
      return false;
    }
    if (!formData.estadoNaturalidade.trim()) {
      toast.error("Informe o estado de naturalidade.");
      return false;
    }
    if (!formData.cidadeNaturalidade.trim()) {
      toast.error("Informe a cidade de naturalidade.");
      return false;
    }
    if (formData.nomeMae.trim().length < 3) {
      toast.error("Informe o nome completo da mãe.");
      return false;
    }
    if (!formData.necessidadesEspeciais.trim()) {
      toast.error("Selecione uma opção em Necessidades Especiais.");
      return false;
    }
    if (formData.origemEscolaPublica !== "Sim" && formData.origemEscolaPublica !== "Não") {
      toast.error("Informe se concluiu o Ensino Médio em escola pública (Sim ou Não).");
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (idDocumentType === "cnh") {
      if (!documents.cnhDoc) {
        toast.error("Anexe sua CNH (obrigatório).");
        return false;
      }
    } else {
      if (!documents.rgFrenteVerso) {
        toast.error("Anexe o documento RG Frente e Verso (obrigatório).");
        return false;
      }
      if (!documents.cpfDoc) {
        toast.error("Anexe o documento CPF (obrigatório).");
        return false;
      }
    }
    if (!documents.comprovanteResidencia) {
      toast.error("Anexe o Comprovante de Residência (obrigatório).");
      return false;
    }
    if (selectedCourse?.requiresFunctionalId && !documents.comprovacaoFuncional) {
      toast.error(
        "Para este curso é obrigatório anexar a Carteira Funcional ou Contracheque recente (último mês)."
      );
      return false;
    }
    return true;
  };

  const validateStep4 = () => {
    if (isSemipresencial && !formData.poloSemipresencial) {
      toast.error("Selecione o polo presencial onde deseja realizar as aulas.");
      return false;
    }
    if (formData.formaPagamento === "boleto_parcelado") {
      if (!selectedBoletoOption) {
        toast.error("Selecione uma opção de parcelamento no boleto.");
        return false;
      }
      if (!formData.dataPrimeiraMensalidade) {
        toast.error("Selecione a data da primeira mensalidade.");
        return false;
      }
      if (formData.dataPrimeiraMensalidade < todayIso || formData.dataPrimeiraMensalidade > maxFirstInstallmentIso) {
        toast.error(
          `A data da primeira mensalidade deve estar entre hoje (${formatDatePtBr(todayIso)}) e ${formatDatePtBr(maxFirstInstallmentIso)} (máximo 45 dias).`
        );
        return false;
      }
      if (!VENCIMENTO_DIAS_OPTIONS.includes(formData.diaVencimento as (typeof VENCIMENTO_DIAS_OPTIONS)[number])) {
        toast.error("Selecione o dia preferencial de vencimento (5, 10, 15, 20, 25 ou 30).");
        return false;
      }
    }
    if (!formData.lgpdAceito) {
      toast.error("Você precisa concordar com o Termo de Consentimento LGPD para continuar.");
      return false;
    }
    return true;
  };

  const handleSubmitEnrollment = async () => {
    if (!selectedCourse) return;
    if (!validateStep1() || !validateStep2() || !validateStep3() || !validateStep4()) return;

    setIsSubmitting(true);
    setSubmitProgress("Preparando seus documentos...");

    try {
      const docEntries: StudentDocumentEntry[] = [];
      if (idDocumentType === "cnh") {
        if (documents.cnhDoc) {
          docEntries.push({
            key: "cnhDoc",
            label: "CNH (Identificação com CPF)",
            file: documents.cnhDoc,
          });
        }
      } else {
        if (documents.rgFrenteVerso) {
          docEntries.push({
            key: "rgFrenteVerso",
            label: "RG Frente e Verso",
            file: documents.rgFrenteVerso,
          });
        }
        if (documents.cpfDoc) {
          docEntries.push({ key: "cpfDoc", label: "CPF", file: documents.cpfDoc });
        }
      }
      if (documents.comprovanteResidencia) {
        docEntries.push({
          key: "comprovanteResidencia",
          label: "Comprovante de Residência",
          file: documents.comprovanteResidencia,
        });
      }
      if (documents.certificadoEnsinoMedio) {
        docEntries.push({
          key: "certificadoEnsinoMedio",
          label: "Certificado de Conclusão do Ensino Médio",
          file: documents.certificadoEnsinoMedio,
        });
      }
      if (documents.certidaoNascimentoCasamento) {
        docEntries.push({
          key: "certidaoNascimentoCasamento",
          label: "Certidão de Nascimento/casamento",
          file: documents.certidaoNascimentoCasamento,
        });
      }
      if (documents.comprovacaoFuncional) {
        docEntries.push({
          key: "comprovacaoFuncional",
          label: "Carteira Funcional ou Contracheque Recente",
          file: documents.comprovacaoFuncional,
        });
      }

      const merged = await mergeStudentDocumentsToPdf(docEntries, {
        studentName: formData.nome.trim(),
        cpf: formData.cpf.trim(),
        courseName: selectedCourse.name,
      });

      if (merged.sizeBytes > 14 * 1024 * 1024) {
        throw new Error(
          "O PDF consolidado excedeu o limite de 14 MB. Envie imagens ou PDFs mais leves e tente novamente."
        );
      }

      setSubmitProgress(
        formData.formaPagamento === "avista"
          ? "Enviando sua matrícula e documentação com segurança..."
          : "Registrando matrícula e gerando checkout da taxa (Mercado Pago)..."
      );

      const selectedPoloObj = SEMIPRESENCIAL_POLOS.find((p) => p.id === formData.poloSemipresencial);

      const metadataPayload = {
        courseId: selectedCourse.id,
        cursoSlug: selectedCourse.slug,
        cursoNome: selectedCourse.name,
        modalidade: selectedCourse.modality,
        modalidadeEntrega: selectedCourse.deliveryMode,
        poloSemipresencial: isSemipresencial ? selectedPoloObj?.fullLabel || formData.poloSemipresencial : null,

        cep: formData.cep,
        pais: formData.pais,
        estado: formData.estado,
        cidade: formData.cidade,
        endereco: formData.endereco,
        bairro: formData.bairro,
        numero: formData.numero,
        complemento: formData.complemento,

        cpf: formData.cpf,
        nome: formData.nome,
        email: formData.email,
        celular: formData.celular,
        rg: formData.rg,
        orgaoExpedidor: formData.orgaoExpedidor,
        dataNascimento: formData.dataNascimento,
        sexo: formData.sexo,
        corRaca: formData.corRaca,
        estadoCivil: formData.estadoCivil,
        nacionalidade: formData.nacionalidade,
        estadoNaturalidade: formData.estadoNaturalidade,
        cidadeNaturalidade: formData.cidadeNaturalidade,
        nomeMae: formData.nomeMae,
        nomePai: formData.nomePai,
        necessidadesEspeciais: formData.necessidadesEspeciais,
        origemEscolaPublica: formData.origemEscolaPublica === "Sim",

        formaPagamento: formData.formaPagamento,
        parcelas: formData.formaPagamento === "boleto_parcelado" ? selectedBoletoOption?.count || selectedCourse.boletoInstallments || 36 : 1,
        dataPrimeiraMensalidade:
          formData.formaPagamento === "boleto_parcelado" ? formData.dataPrimeiraMensalidade : null,
        diaVencimentoMensalidades:
          formData.formaPagamento === "boleto_parcelado" ? formData.diaVencimento : null,
        prazoPagamentoAvista: formData.formaPagamento === "avista" ? cashDeadlineIso : null,

        documentosIncluidos: merged.includedLabels,
        lgpdAceito: formData.lgpdAceito,
        website_hp: formData.website_hp,
        cupomCodigo: appliedCoupon?.codigo || null,
        returnOrigin: typeof window !== "undefined" ? window.location.origin : "",
      };

      const multipart = new FormData();
      multipart.append("payload", JSON.stringify(metadataPayload));
      multipart.append("documentos_pdf", merged.pdfFile, merged.pdfFile.name);

      const response = await fetch("/api/graduacao-matricula", {
        method: "POST",
        body: multipart,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || "Não foi possível enviar sua matrícula. Tente novamente.");
      }

      trackFormSubmit(`matricula_graduacao_${selectedCourse.modality}_${selectedCourse.slug}`);
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", {
          content_name: selectedCourse.name,
          value: formData.formaPagamento === "avista" ? cashPrice || 0 : enrollmentFee,
          currency: "BRL",
        });
      }

      // Fluxo À Vista: NÃO vai para checkout de taxa -> vai direto para confirmação específica
      if (formData.formaPagamento === "avista") {
        toast.success("Matrícula enviada com sucesso!");
        navigate(
          `/graduacao/matricula/confirmacao?modo=avista&ref=${encodeURIComponent(result.protocolo || "")}`,
          {
            replace: true,
            state: {
              protocolo: result.protocolo,
              nome: formData.nome.trim(),
              curso: selectedCourse.name,
              modalidade: COURSE_MODALITY_LABEL[selectedCourse.modality],
              valorAvista: effectiveCashPrice,
              prazoPagamentoAvista: cashDeadlineIso,
              poloSemipresencial: isSemipresencial ? selectedPoloObj?.fullLabel || null : null,
            },
          }
        );
        return;
      }

      // Fluxo Boleto com isenção 100% na taxa via cupom -> vai direto para confirmação!
      if (result.isentoCupom) {
        toast.success(`Matrícula confirmada com cupom ${result.cupomCodigo || appliedCoupon?.codigo || ""}!`);
        navigate(
          `/graduacao/matricula/confirmacao?modo=boleto&status=approved&ref=${encodeURIComponent(result.protocolo || "")}`,
          {
            replace: true,
            state: {
              protocolo: result.protocolo,
              nome: formData.nome.trim(),
              curso: selectedCourse.name,
              modalidade: COURSE_MODALITY_LABEL[selectedCourse.modality],
              poloSemipresencial: isSemipresencial ? selectedPoloObj?.fullLabel || null : null,
            },
          }
        );
        return;
      }

      // Fluxo Boleto: redireciona para o Mercado Pago Checkout Pro
      toast.success("Ficha e documentos salvos! Redirecionando para a taxa de matrícula...");
      setCheckoutInfo({
        protocolo: result.protocolo || "",
        checkoutUrl: result.checkoutUrl || null,
        taxaMatricula: result.taxaMatricula ?? effectiveEnrollmentFee,
        pendingCheckoutConfig: Boolean(result.pendingCheckoutConfig),
      });
      setStep(5);

      if (result.checkoutUrl) {
        window.setTimeout(() => {
          window.location.href = result.checkoutUrl;
        }, 1200);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro inesperado ao enviar matrícula.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
      setSubmitProgress("");
    }
  };

  const docFields: Array<{
    key: DocKey;
    label: string;
    required: boolean;
    helper?: string;
    highlight?: boolean;
  }> = [
    ...(idDocumentType === "cnh"
      ? [{ key: "cnhDoc" as DocKey, label: "CNH (Frente e Verso ou Digital)", required: true }]
      : [
          { key: "rgFrenteVerso" as DocKey, label: "RG (Frente e Verso)", required: true },
          { key: "cpfDoc" as DocKey, label: "CPF", required: true },
        ]),
    { key: "comprovanteResidencia", label: "Comprovante de Residência", required: true },
    { key: "certificadoEnsinoMedio", label: "Certificado de Conclusão do Ensino Médio", required: false },
    { key: "certidaoNascimentoCasamento", label: "Certidão de Nascimento ou Casamento", required: false },
    ...(selectedCourse?.requiresFunctionalId
      ? [
          {
            key: "comprovacaoFuncional" as DocKey,
            label: "Carteira Funcional ou Contracheque Recente (último mês)",
            required: true,
            helper:
              "Obrigatório para este curso: envie sua carteira funcional ou contracheque recente do último mês para comprovação.",
            highlight: true,
          },
        ]
      : []),
  ];

  const backTargetPath = selectedCourse ? `/${selectedCourse.modality}` : "/bacharelado";

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-hidden">
      <Helmet>
        <title>
          {selectedCourse
            ? `Matrícula: ${selectedCourse.name} | Unicive Polo Flores`
            : "Matrícula Graduação | Unicive Polo Flores"}
        </title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <main className="flex-1 py-5 sm:py-8 px-3 sm:px-4">
        <div className="container mx-auto max-w-5xl px-0 sm:px-4">
          {/* Topo limpo focado em conversão */}
          {step < 5 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-slate-300 hover:text-white hover:bg-slate-800/80 px-2.5 sm:px-3 h-9 text-xs sm:text-sm"
                onClick={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2 | 3 | 4) : navigate(backTargetPath))}
              >
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                {step > 1 ? "Voltar Etapa Anterior" : "Voltar aos Cursos"}
              </Button>

              <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-3 py-1 text-[11px] sm:text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                Matrícula Oficial Protegida • LGPD
              </Badge>
            </div>
          )}

          {/* Stepper Visual */}
          {step < 5 && (
            <div className="mb-6">
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {[
                  { num: 1, short: "Endereço", full: "1. Endereço" },
                  { num: 2, short: "Dados", full: "2. Dados do Aluno" },
                  { num: 3, short: "Docs", full: "3. Documentos" },
                  { num: 4, short: "Pagamento", full: "4. Pagamento" },
                ].map((item) => {
                  const isActive = step === item.num;
                  const isDone = step > item.num;
                  return (
                    <div
                      key={item.num}
                      className={`rounded-xl border px-2 py-2.5 sm:px-3.5 sm:py-3 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2 text-center sm:text-left transition-all ${
                        isActive
                          ? "bg-emerald-600/20 border-emerald-500 text-white shadow-lg shadow-emerald-950/40"
                          : isDone
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-900/70 border-slate-800 text-slate-500"
                      }`}
                    >
                      <div
                        className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isActive
                            ? "bg-emerald-500 text-slate-950"
                            : isDone
                            ? "bg-emerald-500/80 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : item.num}
                      </div>
                      <span className="text-[10px] font-bold sm:hidden leading-tight truncate max-w-full">{item.short}</span>
                      <span className="hidden sm:inline text-xs font-bold">{item.full}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Banner do Curso Selecionado */}
          {step < 5 && (
            <div className="mb-6 bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
              {isLoadingCourses || !selectedCourse ? (
                <div className="flex items-center gap-3 text-sm text-slate-300 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  Carregando catálogo oficial de graduação...
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px]">
                        <GraduationCap className="h-3.5 w-3.5 mr-1" />
                        {COURSE_MODALITY_LABEL[selectedCourse.modality]}
                      </Badge>
                      <Badge variant="outline" className="border-slate-700 text-slate-300 text-[11px]">
                        {isSemipresencial ? "Semipresencial" : "100% EAD"}
                      </Badge>
                      <span className="text-xs text-slate-400">{selectedCourse.duration}</span>
                    </div>

                    <h1 className="text-lg sm:text-2xl font-black text-white leading-snug break-words">
                      {selectedCourse.name}
                    </h1>

                    {step < 4 && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 pt-0.5">
                        {selectedCourse.boletoMonthlyPrice && selectedCourse.boletoInstallments && (
                          <span>
                            Boleto:{" "}
                            <strong className="text-emerald-400 font-extrabold">
                              {selectedCourse.boletoInstallments}x de {formatBRL(selectedCourse.boletoMonthlyPrice)}
                            </strong>
                          </span>
                        )}
                        {cashPrice !== null && (
                          <span>
                            À vista (+5% OFF):{" "}
                            <strong className="text-sky-300 font-extrabold">{formatBRL(cashPrice)}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {step === 1 && (
                    <div className="w-full lg:w-80 shrink-0">
                      <Label className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1.5 block">
                        Alterar curso (se desejar)
                      </Label>
                      <SearchableSelect
                        value={selectedCourse.id}
                        onChange={(val) => setSelectedCourseId(val)}
                        options={courseSearchOptions}
                        placeholder="Selecione o curso"
                        searchPlaceholder="Buscar curso de graduação..."
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Honeypot invisível anti-bot */}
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

          {/* ==================== PASSO 1: ENDEREÇO DO ESTUDANTE (SEM ZONA) ==================== */}
          {step === 1 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (validateStep1()) setStep(2);
              }}
              className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="bg-slate-800/80 border-b border-slate-700/70 px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-emerald-400" />
                  <h2 className="text-base font-extrabold text-white">Passo 1 — Endereço do Estudante</h2>
                </div>
                <span className="text-xs text-slate-400">Campos com * são obrigatórios</span>
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="cep" className="text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                      <span>
                        CEP <span className="text-red-400">*</span>
                      </span>
                      {isLookingUpCep && <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />}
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
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="pais" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      País <span className="text-red-400">*</span>
                    </Label>
                    <SearchableSelect
                      id="pais"
                      value={formData.pais}
                      onChange={(val) =>
                        setFormData((prev) => ({
                          ...prev,
                          pais: val,
                          estado: val === "Brasil" ? prev.estado || "AM" : "",
                          cidade: val === "Brasil" ? prev.cidade : "",
                        }))
                      }
                      options={countryOptions}
                      placeholder="Selecione o país"
                      searchPlaceholder="Pesquisar país..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="estado" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Estado <span className="text-red-400">*</span>
                    </Label>
                    {formData.pais === "Brasil" ? (
                      <SearchableSelect
                        id="estado"
                        value={formData.estado}
                        onChange={(val) =>
                          setFormData((prev) => ({ ...prev, estado: val, cidade: "" }))
                        }
                        options={stateOptions}
                        placeholder="Selecione o estado"
                        searchPlaceholder="Pesquisar estado..."
                      />
                    ) : (
                      <Input
                        id="estado"
                        required
                        placeholder="Estado / Província"
                        value={formData.estado}
                        onChange={(e) => setFormData((prev) => ({ ...prev, estado: e.target.value }))}
                        className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="cidade" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Cidade <span className="text-red-400">*</span>
                    </Label>
                    {formData.pais === "Brasil" && addressCityOptions.length > 0 ? (
                      <SearchableSelect
                        id="cidade"
                        value={formData.cidade}
                        onChange={(val) => setFormData((prev) => ({ ...prev, cidade: val }))}
                        options={addressCityOptions}
                        loading={loadingAddressCities}
                        placeholder="Selecione a cidade"
                        searchPlaceholder="Pesquisar cidade..."
                      />
                    ) : (
                      <Input
                        id="cidade"
                        required
                        placeholder="Digite a cidade"
                        value={formData.cidade}
                        onChange={(e) => setFormData((prev) => ({ ...prev, cidade: e.target.value }))}
                        className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                      />
                    )}
                  </div>

                  <div>
                    <Label htmlFor="endereco" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Endereço <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="endereco"
                      autoComplete="street-address"
                      required
                      maxLength={180}
                      placeholder="Rua, Avenida, Travessa..."
                      value={formData.endereco}
                      onChange={(e) => setFormData((prev) => ({ ...prev, endereco: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="bairro" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Bairro <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="bairro"
                      required
                      maxLength={120}
                      placeholder="Seu bairro"
                      value={formData.bairro}
                      onChange={(e) => setFormData((prev) => ({ ...prev, bairro: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="numero" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Número <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="numero"
                      required
                      maxLength={30}
                      placeholder="Número (ou S/N)"
                      value={formData.numero}
                      onChange={(e) => setFormData((prev) => ({ ...prev, numero: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="complemento" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Complemento
                    </Label>
                    <Input
                      id="complemento"
                      maxLength={120}
                      placeholder="Apto, Bloco, Casa, Referência..."
                      value={formData.complemento}
                      onChange={(e) => setFormData((prev) => ({ ...prev, complemento: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex justify-end">
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-5 sm:px-8 min-h-[3rem] h-auto py-3 rounded-xl whitespace-normal text-center"
                  >
                    <span>Continuar para Dados do Aluno</span>
                    <ArrowRight className="h-4 w-4 ml-2 shrink-0" />
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* ==================== PASSO 2: DADOS DO ALUNO ==================== */}
          {step === 2 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (validateStep2()) setStep(3);
              }}
              className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="bg-slate-800/80 border-b border-slate-700/70 px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-emerald-400" />
                  <h2 className="text-base font-extrabold text-white">Passo 2 — Dados do Aluno</h2>
                </div>
                <span className="text-xs text-slate-400">Campos com * são obrigatórios</span>
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                {/* CPF */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="cpf" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      CPF <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="cpf"
                      inputMode="numeric"
                      required
                      placeholder="000.000.000-00"
                      value={formData.cpf}
                      onChange={(e) => setFormData((prev) => ({ ...prev, cpf: formatCpf(e.target.value) }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Nome | E-mail | Celular */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="nome" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Nome do Aluno <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="nome"
                      autoComplete="name"
                      required
                      maxLength={140}
                      placeholder="Nome completo"
                      value={formData.nome}
                      onChange={(e) => setFormData((prev) => ({ ...prev, nome: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="email" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      E-mail <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={140}
                      placeholder="email@exemplo.com"
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="celular" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Celular (WhatsApp) <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="celular"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={15}
                      placeholder="(00) 00000-0000"
                      value={formData.celular}
                      onChange={(e) => setFormData((prev) => ({ ...prev, celular: formatPhone(e.target.value) }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* RG | Órgão Expedidor | Data de Nascimento */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="rg" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      RG <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="rg"
                      required
                      maxLength={30}
                      placeholder="RG do Aluno"
                      value={formData.rg}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rg: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="orgaoExpedidor" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Órgão Expedidor <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="orgaoExpedidor"
                      required
                      maxLength={40}
                      placeholder="Ex: SSP/AM"
                      value={formData.orgaoExpedidor}
                      onChange={(e) => setFormData((prev) => ({ ...prev, orgaoExpedidor: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="dataNascimento" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Data de Nascimento <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="dataNascimento"
                      type="date"
                      required
                      max={todayIso}
                      value={formData.dataNascimento}
                      onChange={(e) => setFormData((prev) => ({ ...prev, dataNascimento: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Sexo | Cor/Raça | Estado Civil */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="sexo" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Sexo <span className="text-red-400">*</span>
                    </Label>
                    <Select
                      value={formData.sexo}
                      onValueChange={(val) => setFormData((prev) => ({ ...prev, sexo: val }))}
                    >
                      <SelectTrigger
                        id="sexo"
                        className="bg-slate-950/90 border-slate-700 text-slate-100 h-11 sm:h-10"
                      >
                        <SelectValue placeholder="Selecione o sexo" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                        <SelectItem value="Masculino">Masculino</SelectItem>
                        <SelectItem value="Feminino">Feminino</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="corRaca" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Cor/Raça <span className="text-red-400">*</span>
                    </Label>
                    <SearchableSelect
                      id="corRaca"
                      value={formData.corRaca}
                      onChange={(val) => setFormData((prev) => ({ ...prev, corRaca: val }))}
                      options={corRacaOptions}
                      placeholder="Selecione a cor/raça"
                      searchPlaceholder="Pesquisar cor/raça..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="estadoCivil" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Estado Civil <span className="text-red-400">*</span>
                    </Label>
                    <Select
                      value={formData.estadoCivil}
                      onValueChange={(val) => setFormData((prev) => ({ ...prev, estadoCivil: val }))}
                    >
                      <SelectTrigger
                        id="estadoCivil"
                        className="bg-slate-950/90 border-slate-700 text-slate-100 h-11 sm:h-10"
                      >
                        <SelectValue placeholder="Selecione o estado civil" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                        {ESTADO_CIVIL_OPTIONS.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Nacionalidade -> Estado Naturalidade -> Cidade Naturalidade (cascata pesquisável) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="nacionalidade" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Nacionalidade (País) <span className="text-red-400">*</span>
                    </Label>
                    <SearchableSelect
                      id="nacionalidade"
                      value={formData.nacionalidade}
                      onChange={(val) =>
                        setFormData((prev) => ({
                          ...prev,
                          nacionalidade: val,
                          estadoNaturalidade: val === "Brasil" ? prev.estadoNaturalidade || "AM" : "",
                          cidadeNaturalidade: "",
                        }))
                      }
                      options={countryOptions}
                      placeholder="Selecione a nacionalidade"
                      searchPlaceholder="Pesquisar país..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="estadoNaturalidade" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Estado Naturalidade <span className="text-red-400">*</span>
                    </Label>
                    {formData.nacionalidade === "Brasil" ? (
                      <SearchableSelect
                        id="estadoNaturalidade"
                        value={formData.estadoNaturalidade}
                        onChange={(val) =>
                          setFormData((prev) => ({
                            ...prev,
                            estadoNaturalidade: val,
                            cidadeNaturalidade: "",
                          }))
                        }
                        options={stateOptions}
                        placeholder="Selecione o estado"
                        searchPlaceholder="Pesquisar estado..."
                      />
                    ) : (
                      <Input
                        id="estadoNaturalidade"
                        required
                        placeholder="Estado / Província de nascimento"
                        value={formData.estadoNaturalidade}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, estadoNaturalidade: e.target.value }))
                        }
                        className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                      />
                    )}
                  </div>

                  <div>
                    <Label htmlFor="cidadeNaturalidade" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Cidade Naturalidade <span className="text-red-400">*</span>
                    </Label>
                    {formData.nacionalidade === "Brasil" && birthCityOptions.length > 0 ? (
                      <SearchableSelect
                        id="cidadeNaturalidade"
                        value={formData.cidadeNaturalidade}
                        onChange={(val) => setFormData((prev) => ({ ...prev, cidadeNaturalidade: val }))}
                        options={birthCityOptions}
                        loading={loadingBirthCities}
                        placeholder="Selecione a cidade"
                        searchPlaceholder="Pesquisar cidade..."
                      />
                    ) : (
                      <Input
                        id="cidadeNaturalidade"
                        required
                        placeholder="Cidade de nascimento"
                        value={formData.cidadeNaturalidade}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, cidadeNaturalidade: e.target.value }))
                        }
                        className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                      />
                    )}
                  </div>
                </div>

                {/* Nome da Mãe | Nome do Pai */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nomeMae" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Nome da Mãe <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="nomeMae"
                      required
                      maxLength={140}
                      placeholder="Nome completo da mãe"
                      value={formData.nomeMae}
                      onChange={(e) => setFormData((prev) => ({ ...prev, nomeMae: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="nomePai" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Nome do Pai <span className="text-slate-400 font-normal">(opcional)</span>
                    </Label>
                    <Input
                      id="nomePai"
                      maxLength={140}
                      placeholder="Nome completo do pai"
                      value={formData.nomePai}
                      onChange={(e) => setFormData((prev) => ({ ...prev, nomePai: e.target.value }))}
                      className="bg-slate-950/90 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10"
                    />
                  </div>
                </div>

                {/* Necessidades Especiais | Origem Escola Pública */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="necessidadesEspeciais" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Necessidades Especiais <span className="text-red-400">*</span>
                    </Label>
                    <SearchableSelect
                      id="necessidadesEspeciais"
                      value={formData.necessidadesEspeciais}
                      onChange={(val) =>
                        setFormData((prev) => ({ ...prev, necessidadesEspeciais: val }))
                      }
                      options={necessidadesOptions}
                      placeholder="Selecione a necessidade especial"
                      searchPlaceholder="Pesquisar opção..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="origemEscolaPublica" className="text-xs font-bold text-slate-200 mb-1.5 block">
                      Origem Escola Pública <span className="text-red-400">*</span>
                    </Label>
                    <Select
                      value={formData.origemEscolaPublica}
                      onValueChange={(val) =>
                        setFormData((prev) => ({ ...prev, origemEscolaPublica: val }))
                      }
                    >
                      <SelectTrigger
                        id="origemEscolaPublica"
                        className="bg-slate-950/90 border-slate-700 text-slate-100 h-11 sm:h-10"
                      >
                        <SelectValue placeholder="Selecione (Sim ou Não)" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                        <SelectItem value="Sim">Sim — Concluí em escola pública</SelectItem>
                        <SelectItem value="Não">Não — Concluí em escola particular</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate-400 leading-relaxed">
                      <Info className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" />
                      <span>
                        Refere-se ao Ensino Médio: selecione <strong>Sim</strong> se concluiu em escola pública ou{" "}
                        <strong>Não</strong> se concluiu em escola particular.
                      </span>
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-col-reverse sm:flex-row justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => setStep(1)}
                    className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 h-12 px-6 rounded-xl"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Voltar para Endereço
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-5 sm:px-8 min-h-[3rem] h-auto py-3 rounded-xl whitespace-normal text-center"
                  >
                    <span>Continuar para Documentos</span>
                    <ArrowRight className="h-4 w-4 ml-2 shrink-0" />
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* ==================== PASSO 3: DOCUMENTOS DO ALUNO ==================== */}
          {step === 3 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (validateStep3()) setStep(4);
              }}
              className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="bg-slate-800/80 border-b border-slate-700/70 px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-emerald-400" />
                  <h2 className="text-base font-extrabold text-white">Passo 3 — Documentos do Aluno</h2>
                </div>
                <span className="text-xs text-slate-400">Aceita PDF, JPG, PNG ou WEBP (até 10 MB cada)</span>
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                {/* Escolha minimalista: RG ou CNH */}
                <div className="space-y-2.5">
                  <Label className="text-xs sm:text-sm font-bold text-slate-100 block">
                    Documento de identificação <span className="text-red-400">*</span>
                  </Label>
                  <div
                    role="radiogroup"
                    aria-label="Tipo de documento de identificação"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={idDocumentType === "rg"}
                      onClick={() => setIdDocumentType("rg")}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                        idDocumentType === "rg"
                          ? "border-emerald-500 bg-emerald-500/10 text-white"
                          : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          idDocumentType === "rg" ? "border-emerald-400" : "border-slate-600"
                        }`}
                      >
                        {idDocumentType === "rg" && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold leading-tight">Enviar RG</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Solicita RG (frente e verso) e CPF</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={idDocumentType === "cnh"}
                      onClick={() => {
                        setIdDocumentType("cnh");
                        setDocuments((prev) => ({ ...prev, cpfDoc: null }));
                        if (fileInputRefs.current.cpfDoc) {
                          fileInputRefs.current.cpfDoc.value = "";
                        }
                      }}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
                        idDocumentType === "cnh"
                          ? "border-emerald-500 bg-emerald-500/10 text-white"
                          : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span
                        className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          idDocumentType === "cnh" ? "border-emerald-400" : "border-slate-600"
                        }`}
                      >
                        {idDocumentType === "cnh" && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold leading-tight">Enviar CNH</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Dispensa o envio separado do CPF</p>
                      </div>
                    </button>
                  </div>
                </div>

                {selectedCourse?.requiresFunctionalId && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs sm:text-sm text-amber-200 flex items-start gap-2.5">
                    <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong>Documento obrigatório para {selectedCourse.name}:</strong> anexe sua{" "}
                      <strong>Carteira Funcional</strong> ou <strong>Contracheque recente (último mês)</strong> para comprovação.
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {docFields.map((doc) => {
                    const currentFile = documents[doc.key];
                    return (
                      <div
                        key={doc.key}
                        className={`rounded-xl border p-4 space-y-2.5 transition-all ${
                          doc.highlight
                            ? "border-amber-500/50 bg-amber-950/20 md:col-span-2 lg:col-span-3"
                            : currentFile
                            ? "border-emerald-500/50 bg-emerald-950/20"
                            : "border-slate-700/80 bg-slate-950/70"
                        }`}
                      >
                        <Label className="text-xs font-bold text-slate-100 block">
                          {doc.label} {doc.required && <span className="text-red-400">*</span>}
                        </Label>

                        {doc.helper && (
                          <p className="text-[11px] text-amber-200/90 leading-relaxed">{doc.helper}</p>
                        )}

                        <input
                          ref={(el) => {
                            fileInputRefs.current[doc.key] = el;
                          }}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,application/pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            handleFileSelect(doc.key, f);
                          }}
                        />

                        {currentFile ? (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-slate-900 px-3 py-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileCheck2 className="h-4 w-4 text-emerald-400 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{currentFile.name}</p>
                                <p className="text-[10px] text-slate-400">{formatFileSize(currentFile.size)}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remover ${doc.label}`}
                              onClick={() => {
                                handleFileSelect(doc.key, null);
                                if (fileInputRefs.current[doc.key]) {
                                  fileInputRefs.current[doc.key]!.value = "";
                                }
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 shrink-0"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileInputRefs.current[doc.key]?.click()}
                            className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-600 hover:border-emerald-400 bg-slate-900/70 hover:bg-slate-900 px-3 py-3 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                          >
                            <Upload className="h-4 w-4 text-emerald-400 shrink-0" />
                            <span>Escolher arquivo</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-col-reverse sm:flex-row justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => setStep(2)}
                    className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 h-12 px-6 rounded-xl"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Voltar para Dados
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-5 sm:px-8 min-h-[3rem] h-auto py-3 rounded-xl whitespace-normal text-center"
                  >
                    <span>Continuar para Pagamento</span>
                    <ArrowRight className="h-4 w-4 ml-2 shrink-0" />
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* ==================== PASSO 4: PAGAMENTO, POLO SEMIPRESENCIAL E TERMO LGPD ==================== */}
          {step === 4 && selectedCourse && (
            <div className="bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl p-4 sm:p-7 space-y-5 sm:space-y-6">
              <div>
                <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
                  Passo 4 • Pagamento e Finalização
                </Badge>
                <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
                  Finalize sua matrícula
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Escolha o formato de pagamento ideal para você.
                </p>
              </div>

              {/* Seleção do Polo Semipresencial (quando curso for semipresencial / licenciatura) */}
              {isSemipresencial && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/15 p-3.5 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                          Polo presencial em Manaus <span className="text-red-400">*</span>
                        </h3>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Toque abaixo para selecionar a unidade das aulas presenciais:
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border shrink-0 ${
                        formData.poloSemipresencial
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                          : "bg-amber-500/15 text-amber-300 border-amber-500/40"
                      }`}
                    >
                      {formData.poloSemipresencial ? "Polo selecionado" : "Toque para selecionar"}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Polo semipresencial"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  >
                    {SEMIPRESENCIAL_POLOS.map((polo) => {
                      const active = formData.poloSemipresencial === polo.id;
                      return (
                        <button
                          key={polo.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setFormData((prev) => ({ ...prev, poloSemipresencial: polo.id }))}
                          className={`w-full text-left rounded-xl p-3.5 border transition-all flex items-start gap-3 active:scale-[0.99] ${
                            active
                              ? "bg-emerald-500/15 border-emerald-500 text-white"
                              : "bg-slate-950/85 border-slate-700/80 hover:border-amber-400/60 text-slate-200"
                          }`}
                        >
                          <span
                            className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              active ? "border-emerald-400 bg-emerald-500/15" : "border-slate-500"
                            }`}
                          >
                            {active && <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-bold leading-snug break-words">{polo.name}</p>
                            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug break-words">
                              {polo.address}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Opções de Forma de Pagamento — Mobile-first, limpo e sem repetição */}
              <div className="space-y-2.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                  Modalidade de pagamento
                </Label>
                <div
                  role="radiogroup"
                  aria-label="Forma de pagamento"
                  className="rounded-2xl border border-slate-800 bg-slate-950/80 divide-y divide-slate-800/80 overflow-hidden"
                >
                  {/* Item 1: Parcelado no Boleto */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={formData.formaPagamento === "boleto_parcelado"}
                    onClick={() => setFormData((prev) => ({ ...prev, formaPagamento: "boleto_parcelado" }))}
                    className={`w-full text-left px-4 sm:px-5 py-4 transition-colors flex flex-col gap-1.5 ${
                      formData.formaPagamento === "boleto_parcelado"
                        ? "bg-emerald-500/[0.08]"
                        : "hover:bg-slate-900/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          formData.formaPagamento === "boleto_parcelado"
                            ? "border-emerald-400 bg-emerald-500/15"
                            : "border-slate-600"
                        }`}
                      >
                        {formData.formaPagamento === "boleto_parcelado" && (
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-white">
                          <Barcode className="h-4 w-4 text-emerald-400 shrink-0" />
                          Parcelado no Boleto
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
                          Mais escolhido
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 pl-8 leading-relaxed">
                      Mensalidades no boleto, sem usar limite do cartão de crédito.
                    </p>
                  </button>

                  {/* Item 2: À Vista */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={formData.formaPagamento === "avista"}
                    onClick={() => setFormData((prev) => ({ ...prev, formaPagamento: "avista" }))}
                    className={`w-full text-left px-4 sm:px-5 py-4 transition-colors flex flex-col gap-1.5 ${
                      formData.formaPagamento === "avista"
                        ? "bg-sky-500/[0.08]"
                        : "hover:bg-slate-900/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                          formData.formaPagamento === "avista"
                            ? "border-sky-400 bg-sky-500/15"
                            : "border-slate-600"
                        }`}
                      >
                        {formData.formaPagamento === "avista" && (
                          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-white">
                          <CreditCard className="h-4 w-4 text-sky-400 shrink-0" />
                          À Vista (1x)
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap">
                          +5% OFF
                        </span>
                      </div>
                    </div>
                    <div className="pl-8 space-y-0.5">
                      {cashPrice !== null && (
                        <p className="text-sm font-extrabold text-sky-400 tabular-nums">
                          {formatBRL(cashPrice)}
                          {cashSavings !== null && cashSavings > 0 && (
                            <span className="text-xs font-medium text-emerald-400 ml-2">
                              (economia de {formatBRL(cashSavings)})
                            </span>
                          )}
                        </p>
                      )}
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Pix, boleto ou cartão • link enviado via WhatsApp e e-mail.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Detalhes condicionais — Boleto Parcelado */}
              {formData.formaPagamento === "boleto_parcelado" && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-4 sm:p-5 space-y-4 sm:space-y-5">
                  <div>
                    <Label htmlFor="parcelasBoleto" className="text-xs sm:text-sm font-bold text-slate-100 mb-1.5 block">
                      Quantidade de parcelas <span className="text-red-400">*</span>
                    </Label>
                    <Select
                      value={String(formData.parcelasBoleto)}
                      onValueChange={(val) =>
                        setFormData((prev) => ({ ...prev, parcelasBoleto: Number(val) }))
                      }
                    >
                      <SelectTrigger
                        id="parcelasBoleto"
                        className="bg-slate-900 border-slate-700 text-white h-12 text-sm sm:text-base font-semibold tabular-nums"
                      >
                        <SelectValue placeholder="Selecione o parcelamento" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900 border-slate-700 text-slate-100 max-h-72">
                        {boletoOptions.map((opt) => (
                          <SelectItem key={opt.count} value={String(opt.count)} className="tabular-nums">
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="dataPrimeiraMensalidade" className="text-xs font-bold text-slate-200 mb-1.5 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        Data da 1ª Mensalidade <span className="text-red-400">*</span>
                      </Label>
                      <Input
                        id="dataPrimeiraMensalidade"
                        type="date"
                        required
                        min={todayIso}
                        max={maxFirstInstallmentIso}
                        value={formData.dataPrimeiraMensalidade}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, dataPrimeiraMensalidade: e.target.value }))
                        }
                        className="bg-slate-900 border-slate-700 text-slate-100 h-11 sm:h-10"
                      />
                      <p className="mt-1 text-[11px] text-slate-400">
                        Limite: {formatDatePtBr(maxFirstInstallmentIso)} (até 45 dias).
                      </p>
                    </div>

                    <div>
                      <Label className="text-xs font-bold text-slate-200 mb-1.5 block">
                        Dia de vencimento mensal <span className="text-red-400">*</span>
                      </Label>
                      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                        {VENCIMENTO_DIAS_OPTIONS.map((dia) => {
                          const selected = formData.diaVencimento === dia;
                          return (
                            <button
                              key={dia}
                              type="button"
                              onClick={() => setFormData((prev) => ({ ...prev, diaVencimento: dia }))}
                              className={`h-11 sm:h-10 rounded-lg border text-sm font-bold transition-all ${
                                selected
                                  ? "bg-emerald-500 border-emerald-400 text-slate-950"
                                  : "bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500"
                              }`}
                            >
                              {dia}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Detalhes condicionais — À Vista */}
              {formData.formaPagamento === "avista" && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-4 sm:p-5 space-y-1.5 text-xs text-slate-400 leading-relaxed">
                  <p className="text-sky-300 font-bold flex items-center gap-2 text-xs sm:text-sm">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Vencimento até {formatDatePtBr(cashDeadlineIso)} (7 dias)
                  </p>
                  <p>
                    Sem cobrança online agora. Nossa secretaria gera sua matrícula e envia o link de pagamento pelo WhatsApp e e-mail.
                  </p>
                </div>
              )}

              {/* Cupom de Desconto (opcional, minimalista e mobile-first) */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:p-4 space-y-2.5">
                <Label htmlFor="cupomDesconto" className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Ticket className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  Cupom de desconto <span className="text-slate-500 font-normal">(opcional)</span>
                </Label>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-emerald-300 font-mono truncate">
                        {appliedCoupon.codigo}
                      </p>
                      <p className="text-[11px] text-emerald-200/90 mt-0.5">
                        {appliedCoupon.isentoTaxa
                          ? "Isenção total da taxa de matrícula aplicada"
                          : appliedCoupon.descontoTaxa > 0
                          ? `Desconto de ${formatBRL(appliedCoupon.descontoTaxa)} na taxa de matrícula`
                          : `Desconto de ${formatBRL(appliedCoupon.descontoCurso)} aplicado`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      aria-label="Remover cupom"
                      className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      id="cupomDesconto"
                      maxLength={40}
                      placeholder="Digite seu código"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""));
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      className="bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 h-11 sm:h-10 font-mono uppercase flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isValidatingCoupon || !couponInput.trim()}
                      onClick={handleApplyCoupon}
                      className="border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:text-white h-11 sm:h-10 px-5 shrink-0 font-bold"
                    >
                      {isValidatingCoupon ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
                    </Button>
                  </div>
                )}

                {couponError && <p className="text-xs text-red-400">{couponError}</p>}
              </div>

              {/* Termo de Consentimento LGPD */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Checkbox
                    checked={formData.lgpdAceito}
                    onCheckedChange={(checked) =>
                      setFormData((prev) => ({ ...prev, lgpdAceito: checked === true }))
                    }
                    className="mt-0.5 border-slate-500 data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 shrink-0"
                  />
                  <span className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-white">Consentimento LGPD (Lei nº 13.709/2018):</strong>{" "}
                    Declaro que os dados e documentos enviados são verdadeiros e autorizo a{" "}
                    <strong>Unicive Polo Manaus Flores (RC Educação)</strong> a utilizá-los exclusivamente para efetivação da minha matrícula e contato institucional, conforme a{" "}
                    <Link
                      to="/politica-de-privacidade"
                      target="_blank"
                      className="text-emerald-400 underline hover:text-emerald-300"
                    >
                      Política de Privacidade
                    </Link>
                    .
                  </span>
                </label>
              </div>

              {/* Resumo único e limpo antes de enviar */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-slate-400 shrink-0">Aluno</span>
                  <span className="font-semibold text-white text-right break-words min-w-0">{formData.nome}</span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-slate-400 shrink-0">Curso</span>
                  <span className="font-semibold text-white text-right break-words min-w-0">{selectedCourse.name}</span>
                </div>
                {isSemipresencial && formData.poloSemipresencial && (
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-slate-400 shrink-0">Polo</span>
                    <span className="font-semibold text-amber-300 text-right break-words min-w-0">
                      {SEMIPRESENCIAL_POLOS.find((p) => p.id === formData.poloSemipresencial)?.name}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-800">
                  <span className="text-slate-300 font-semibold">Plano</span>
                  <span className="font-extrabold text-emerald-400 text-right tabular-nums">
                    {formData.formaPagamento === "avista"
                      ? `À Vista • ${formatBRL(effectiveCashPrice)}`
                      : selectedBoletoOption && effectiveBoletoInstallmentValue !== null
                      ? `${selectedBoletoOption.count}x de ${formatBRL(effectiveBoletoInstallmentValue)}`
                      : "-"}
                  </span>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-400">Cupom ({appliedCoupon.codigo})</span>
                    <span className="font-semibold text-emerald-400 tabular-nums shrink-0">
                      -{formatBRL(appliedCoupon.descontoTaxa > 0 ? appliedCoupon.descontoTaxa : appliedCoupon.descontoCurso)}
                    </span>
                  </div>
                )}
                {formData.formaPagamento === "boleto_parcelado" && (
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-400">
                      {isFeeExemptByCoupon ? "Taxa de matrícula" : "Taxa de matrícula (Mercado Pago)"}
                    </span>
                    <span className="font-bold text-white tabular-nums shrink-0">
                      {isFeeExemptByCoupon ? (
                        <span className="text-emerald-400">Isenta (R$ 0,00)</span>
                      ) : (
                        formatBRL(effectiveEnrollmentFee)
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* Botões finais (100% responsivos sem estouro de texto) */}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={() => setStep(3)}
                  className="w-full sm:w-auto border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 h-12 px-5 rounded-xl whitespace-normal text-center"
                >
                  <ArrowLeft className="h-4 w-4 mr-2 shrink-0" />
                  Voltar para Documentos
                </Button>

                <Button
                  type="button"
                  size="lg"
                  disabled={isSubmitting}
                  onClick={handleSubmitEnrollment}
                  className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-sm sm:text-base min-h-[3.25rem] h-auto py-3.5 px-5 sm:px-7 rounded-xl shadow-xl shadow-emerald-950/60 whitespace-normal text-center leading-snug"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin shrink-0" />
                      <span>{submitProgress || "Processando..."}</span>
                    </>
                  ) : formData.formaPagamento === "avista" ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 mr-2 shrink-0" />
                      <span>Concluir matrícula à vista</span>
                    </>
                  ) : isFeeExemptByCoupon ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 mr-2 shrink-0" />
                      <span>Concluir matrícula (taxa isenta)</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5 mr-2 shrink-0" />
                      <span>Pagar taxa de matrícula</span>
                    </>
                  )}
                </Button>
              </div>

              {/* Transparência Institucional & Segurança de Checkout */}
              <div className="pt-5 border-t border-slate-800/90 space-y-3.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    Checkout seguro (SSL)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    Pagamento via Mercado Pago
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    Polo Credenciado Unicive
                  </span>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 px-3.5 sm:px-4 py-3.5 text-[11px] text-slate-400 leading-relaxed">
                  <p className="text-slate-200 font-semibold mb-1.5">
                    Dados oficiais — Polo Unicive Manaus (Flores)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                    <p>
                      <span className="text-slate-500">Razão Social:</span>{" "}
                      <span className="text-slate-300">R C DA ROCHA FONSECA (RC Educação)</span>
                    </p>
                    <p>
                      <span className="text-slate-500">CNPJ:</span>{" "}
                      <span className="text-slate-300 tabular-nums">46.420.464/0001-58</span>
                    </p>
                    <p className="sm:col-span-2">
                      <span className="text-slate-500">Endereço:</span>{" "}
                      <span className="text-slate-300">
                        Av. Professor Nilton Lins, 1984 — Andar 3, Sala 300, Flores, Manaus/AM — CEP 69.058-030
                      </span>
                    </p>
                    <p className="sm:col-span-2">
                      <span className="text-slate-500">Telefone / WhatsApp:</span>{" "}
                      <span className="text-slate-300 tabular-nums">(92) 2020-1260</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PASSO 5: REDIRECIONAMENTO CHECKOUT PRO MERCADO PAGO ==================== */}
          {step === 5 && checkoutInfo && (
            <div className="max-w-2xl mx-auto bg-slate-900/95 border border-emerald-500/40 rounded-3xl p-6 sm:p-10 text-center space-y-5 shadow-2xl">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                {checkoutInfo.checkoutUrl ? (
                  <Loader2 className="h-8 w-8 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-8 w-8" />
                )}
              </div>

              <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                Protocolo: {checkoutInfo.protocolo}
              </Badge>

              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {checkoutInfo.checkoutUrl
                  ? "Redirecionando para o Mercado Pago..."
                  : "Ficha e Documentos Recebidos com Sucesso!"}
              </h2>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {checkoutInfo.checkoutUrl ? (
                  <>
                    Seus dados e documentos já foram registrados com segurança. Agora conclua o pagamento da taxa de matrícula de{" "}
                    <strong className="text-emerald-400">{formatBRL(checkoutInfo.taxaMatricula)}</strong> pelo ambiente oficial do{" "}
                    <strong>Mercado Pago</strong>.
                  </>
                ) : (
                  <>
                    Sua ficha e documentos foram registrados com sucesso! O checkout online está em manutenção no momento — clique abaixo para acompanhar sua confirmação e falar com nosso atendimento no WhatsApp.
                  </>
                )}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                {checkoutInfo.checkoutUrl ? (
                  <Button
                    size="lg"
                    asChild
                    className="bg-sky-600 hover:bg-sky-500 text-white font-extrabold h-12 px-8 rounded-xl"
                  >
                    <a href={checkoutInfo.checkoutUrl}>
                      Pagar Taxa de Matrícula no Mercado Pago
                      <ExternalLink className="h-4 w-4 ml-2" />
                    </a>
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    onClick={() =>
                      navigate(
                        `/graduacao/matricula/confirmacao?modo=boleto&status=pending&ref=${encodeURIComponent(checkoutInfo.protocolo)}`
                      )
                    }
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold h-12 px-8 rounded-xl"
                  >
                    Ir para Página de Confirmação
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
