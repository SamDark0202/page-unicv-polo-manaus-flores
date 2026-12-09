import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/graduationPricing";
import { trackWhatsAppClick } from "@/lib/tracker";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";

const WHATSAPP_PHONE = "559220201260";

type ConfirmationState = {
  protocolo?: string;
  nome?: string;
  curso?: string;
  modalidade?: string;
  valorAvista?: number | null;
  prazoPagamentoAvista?: string | null;
  poloSemipresencial?: string | null;
};

type RemoteStatus = {
  protocolo: string;
  primeiroNome: string;
  cursoNome: string;
  modalidade: string;
  formaPagamento: "boleto_parcelado" | "avista";
  valorTotal: number;
  prazoPagamentoAvista: string | null;
  poloSemipresencial: string | null;
  mpStatus: string;
};

function formatDatePtBr(iso?: string | null): string {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export default function ConfirmacaoGraduacao() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navState = (location.state as ConfirmationState | null) || null;

  const modoParam = (searchParams.get("modo") || "").toLowerCase();
  const statusParam = (searchParams.get("status") || searchParams.get("collection_status") || "").toLowerCase();
  const refParam = (searchParams.get("ref") || searchParams.get("external_reference") || navState?.protocolo || "").trim();

  const [remote, setRemote] = useState<RemoteStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(refParam && !navState?.curso));

  useEffect(() => {
    if (!refParam) return;
    let cancelled = false;
    setIsLoading(true);
    fetch(`/api/graduacao-matricula?ref=${encodeURIComponent(refParam)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.protocolo) {
          setRemote(data as RemoteStatus);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refParam]);

  const isAvista = modoParam === "avista" || remote?.formaPagamento === "avista";
  const effectiveStatus = remote?.mpStatus || statusParam || (isAvista ? "isento_avista" : "pending");
  const isFailure = !isAvista && (effectiveStatus === "rejected" || effectiveStatus === "failure" || effectiveStatus === "cancelled");
  const isExemptCoupon = !isAvista && effectiveStatus === "isento_cupom";
  const isApproved = !isAvista && (effectiveStatus === "approved" || isExemptCoupon);

  const firstName =
    remote?.primeiroNome ||
    (navState?.nome ? navState.nome.split(" ")[0] : "") ||
    "Estudante";
  const cursoNome = remote?.cursoNome || navState?.curso || "sua Graduação Unicive";
  const protocolo = remote?.protocolo || refParam;
  const valorAvista = remote?.valorTotal ?? navState?.valorAvista ?? null;
  const prazoAvistaBr = formatDatePtBr(remote?.prazoPagamentoAvista || navState?.prazoPagamentoAvista);
  const polo = remote?.poloSemipresencial || navState?.poloSemipresencial || null;

  const whatsappMessage = isAvista
    ? `Olá! Meu nome é ${firstName} e acabei de enviar minha matrícula à vista no curso ${cursoNome}${protocolo ? ` (Protocolo: ${protocolo})` : ""}. Gostaria de acompanhar a geração da minha matrícula e receber o link de pagamento à vista!`
    : isFailure
    ? `Olá! Meu nome é ${firstName} e tive um problema no pagamento da taxa de matrícula do curso ${cursoNome}${protocolo ? ` (Protocolo: ${protocolo})` : ""}. Pode me ajudar a concluir?`
    : `Olá! Meu nome é ${firstName} e acabei de finalizar minha matrícula no curso ${cursoNome}${protocolo ? ` (Protocolo: ${protocolo})` : ""}. Gostaria de acompanhar os próximos passos com o polo!`;

  const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 overflow-x-hidden">
      <Helmet>
        <title>Confirmação de Matrícula | Unicive Polo Flores</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <main className="w-full max-w-3xl my-auto py-4 sm:py-6">
        {isLoading ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-10 text-center space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400 mx-auto" />
            <p className="text-sm text-slate-300">Verificando status da sua matrícula...</p>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-10 shadow-2xl shadow-emerald-950/40 text-center">
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-56 w-56 rounded-full bg-emerald-500/20 blur-3xl" />

            <div className="relative z-10 flex flex-col items-center">
              {/* Badge de Status */}
              <div
                className={`inline-flex items-center justify-center flex-wrap gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider mb-5 border ${
                  isFailure
                    ? "bg-amber-500/15 border-amber-400/40 text-amber-300"
                    : isAvista
                    ? "bg-sky-500/15 border-sky-400/40 text-sky-300"
                    : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isAvista
                    ? "Solicitação À Vista Recebida • Em Processamento"
                    : isFailure
                    ? "Taxa de Matrícula Pendente"
                    : isApproved
                    ? "Taxa de Matrícula Confirmada • Matrícula em Processo"
                    : "Matrícula Recebida • Em Processamento"}
                </span>
              </div>

              {/* Ícone central */}
              <div className="relative mb-5">
                <div
                  className={`h-20 w-20 sm:h-24 sm:w-24 rounded-full p-1 shadow-xl ${
                    isFailure
                      ? "bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-500/20"
                      : "bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-500 shadow-emerald-500/30"
                  }`}
                >
                  <div className="h-full w-full rounded-full bg-slate-950 flex items-center justify-center">
                    {isFailure ? (
                      <AlertTriangle className="h-10 w-10 text-amber-400" />
                    ) : (
                      <Trophy className="h-10 w-10 text-amber-400" />
                    )}
                  </div>
                </div>
                {!isFailure && (
                  <span className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-lg border-2 border-slate-950">
                    <Check className="h-5 w-5 stroke-[3]" />
                  </span>
                )}
              </div>

              {protocolo && (
                <Badge variant="outline" className="mb-3 border-slate-700 bg-slate-950/80 text-slate-200 font-mono text-xs px-3 py-1">
                  Protocolo: {protocolo}
                </Badge>
              )}

              {/* Título e Mensagem Principal */}
              {isAvista ? (
                <>
                  <h1 className="text-2xl sm:text-4xl font-black text-white mb-3 leading-tight">
                    Parabéns, {firstName}! <br className="hidden sm:block" />
                    <span className="bg-gradient-to-r from-emerald-400 to-sky-300 bg-clip-text text-transparent">
                      Estamos gerando a sua matrícula!
                    </span>
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed mb-6">
                    Recebemos seus dados e documentos para o curso <strong className="text-white">{cursoNome}</strong>.{" "}
                    <strong className="text-emerald-300">
                      Estamos gerando a sua matrícula e em breve o link de pagamento à vista será enviado pelo nosso WhatsApp oficial e e-mail.
                    </strong>
                  </p>
                </>
              ) : isFailure ? (
                <>
                  <h1 className="text-2xl sm:text-4xl font-black text-white mb-3 leading-tight">
                    {firstName}, sua ficha foi salva!
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed mb-6">
                    Seus dados e documentos para <strong className="text-white">{cursoNome}</strong> já estão conosco, mas o pagamento da taxa de matrícula não foi concluído no Mercado Pago. Fale agora com nosso polo no WhatsApp para finalizar sua matrícula com tranquilidade.
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-2xl sm:text-4xl font-black text-white mb-3 leading-tight">
                    Parabéns, {firstName}! <br className="hidden sm:block" />
                    <span className="bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                      Sua Matrícula Está em Processo!
                    </span>
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed mb-6">
                    {isApproved ? (
                      <>
                        {isExemptCoupon ? (
                          <>
                            Sua inscrição para <strong className="text-white">{cursoNome}</strong> com{" "}
                            <strong className="text-emerald-300">isenção de taxa por cupom</strong> foi confirmada com sucesso!
                          </>
                        ) : (
                          <>
                            O pagamento da taxa de matrícula para <strong className="text-white">{cursoNome}</strong> foi{" "}
                            <strong className="text-emerald-300">aprovado com sucesso</strong>!
                          </>
                        )}{" "}
                        Nossa equipe do <strong>Polo Manaus Flores</strong> já está processando sua documentação e em breve enviará seu acesso ao portal acadêmico pelo WhatsApp e e-mail.
                      </>
                    ) : (
                      <>
                        Recebemos sua solicitação de matrícula e documentação para{" "}
                        <strong className="text-white">{cursoNome}</strong>. Assim que o Mercado Pago confirmar a compensação da taxa de matrícula, nossa equipe concluirá a ativação do seu acesso e falará com você no WhatsApp.
                      </>
                    )}
                  </p>
                </>
              )}

              {/* Resumo Rápido (À Vista ou Polo) */}
              {(valorAvista || polo) && (
                <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-950/90 p-4 mb-6 text-left text-xs sm:text-sm space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Curso:</span>
                    <span className="font-bold text-white text-right">{cursoNome}</span>
                  </div>
                  {isAvista && valorAvista !== null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Valor À Vista (+5% OFF):</span>
                      <span className="font-extrabold text-emerald-400 text-right">{formatBRL(valorAvista)}</span>
                    </div>
                  )}
                  {isAvista && prazoAvistaBr && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Prazo de pagamento (7 dias):</span>
                      <span className="font-bold text-sky-300 text-right">Até {prazoAvistaBr}</span>
                    </div>
                  )}
                  {polo && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Polo Semipresencial:</span>
                      <span className="font-bold text-amber-300 text-right">{polo}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Jornada / Próximos Passos */}
              <div className="w-full max-w-xl bg-slate-950/90 border border-slate-800 rounded-2xl p-4 sm:p-5 text-left mb-7">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold mb-3">
                  <span className="text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" />
                    Próximos Passos da Sua Matrícula
                  </span>
                  <span className="text-amber-300">
                    {isApproved ? "Etapa 2/3 • 66%" : "Etapa 1/3 • Em andamento"}
                  </span>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden mb-4">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-400 ${
                      isApproved ? "w-2/3" : "w-1/3"
                    }`}
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                    <div className="h-7 w-7 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs sm:text-sm font-extrabold text-white block">
                        1. Ficha e Documentação Recebidas
                      </span>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Seus dados e documentos foram enviados com segurança para a secretaria do polo.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-sky-500/10 border border-sky-500/35">
                    <div className="h-7 w-7 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0 mt-0.5 animate-pulse">
                      {isAvista ? <Mail className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs sm:text-sm font-extrabold text-sky-200 block">
                        {isAvista
                          ? "2. Geração Interna e Envio do Link À Vista"
                          : "2. Conferência da Documentação & Registro Acadêmico"}
                      </span>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {isAvista
                          ? "Nossa equipe está gerando sua matrícula internamente e enviará o link de pagamento à vista (prazo de 7 dias) pelo nosso WhatsApp oficial e e-mail."
                          : "Nossa secretaria confere sua documentação e efetiva seu registro no sistema oficial da Unicive."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 opacity-80">
                    <div className="h-7 w-7 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      {isAvista ? <Lock className="h-3.5 w-3.5" /> : <Award className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-200 block">
                        3. Liberação do Acesso ao Portal do Aluno (AVA)
                      </span>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Você receberá login, senha e orientações completas de boas-vindas para começar seus estudos!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Botões finais */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xl">
                <Button
                  size="lg"
                  asChild
                  className="w-full sm:flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm sm:text-base h-13 py-4 rounded-xl shadow-lg shadow-emerald-950/50"
                  onClick={() => trackWhatsAppClick("confirmacao_matricula_graduacao_wa")}
                >
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-5 w-5 mr-2" />
                    FALAR COM O POLO NO WHATSAPP
                  </a>
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-sm sm:text-base h-13 py-4 px-6 rounded-xl"
                >
                  <Link to="/">
                    <Home className="h-5 w-5 mr-2" />
                    Voltar ao Início
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
