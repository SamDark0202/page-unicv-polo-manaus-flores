import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, BookOpen, Calendar, CheckCircle2, Clock, Radio, ShieldAlert } from "lucide-react";

type Props = {
  compact?: boolean;
};

export default function SemipresencialInfoCard({ compact = false }: Props) {
  return (
    <Card className="border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/[0.08] via-card to-emerald-500/[0.05] shadow-soft overflow-hidden">
      <CardContent className={compact ? "p-5 sm:p-6 space-y-4" : "p-6 sm:p-8 space-y-5"}>
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge className="bg-amber-500 text-slate-950 hover:bg-amber-500 font-black uppercase tracking-wide px-3 py-1 text-xs flex items-center gap-1.5 border-0">
            <AlertTriangle className="h-3.5 w-3.5" />
            GRAD SEMIPRESENCIAIS
          </Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            Informações importantes sobre o modelo de aulas e frequência
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {/* Bloco 1: Aulas ao vivo e material */}
          <div className="rounded-xl border bg-background/80 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Radio className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-foreground leading-relaxed">
                <strong>Aulas ao vivo (assíncronas)</strong> serão oferecidas desde o início da disciplina.
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <BookOpen className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-foreground leading-relaxed">
                O <strong>material didático permanece o mesmo do modelo EAD</strong>, com o acréscimo das aulas ao vivo e presenciais.
              </p>
            </div>

            <div className="flex items-start gap-2.5 pt-1 border-t">
              <Clock className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <p className="text-foreground font-medium">
                  As aulas ao vivo ocorrerão durante a semana, sendo:
                </p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Turma 1: das 19h30 às 21h00
                  </span>
                  <span className="inline-flex items-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Turma 2: das 21h00 às 22h30
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bloco 2: Encontros presenciais, frequência e carga horária */}
          <div className="rounded-xl border bg-background/80 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-foreground leading-relaxed">
                As aulas presenciais serão realizadas uma vez por semana nos finais de semana{" "}
                <strong>sábado/domingo</strong> (em caso de disciplinas presenciais).
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 p-3">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-foreground leading-relaxed">
                É <strong>obrigatório o mínimo de 75% de presença nas atividades presenciais</strong> — frequência inferior a esse percentual resultará em reprovação por falta.
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-foreground leading-relaxed">
                As disciplinas presenciais terão carga horária total de <strong>80 horas</strong>, incluindo as provas, que ocorrerão no último dia de aula.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
