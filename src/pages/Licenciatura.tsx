import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LeadForm from "@/components/LeadForm";
import GraduationCourseCard from "@/components/courses/GraduationCourseCard";
import { useMemo, useState } from "react";
import { normalizeText } from "@/utils/normalize";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, BookOpen, Search } from "lucide-react";
import { useCoursesQuery } from "@/hooks/useCourses";

const Licenciatura = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: courses = [], isLoading, error } = useCoursesQuery({ modality: "licenciatura", activeOnly: true });
  const fetchError = error instanceof Error ? error.message : null;

  const cursosFiltrados = useMemo(() => {
    const termo = normalizeText(searchTerm.trim());
    if (!termo) return courses;
    return courses.filter(
      (curso) =>
        normalizeText(curso.name).includes(termo) ||
        normalizeText(curso.preview).includes(termo)
    );
  }, [courses, searchTerm]);

  const totalCursos = courses.length;

  const beneficios = [
    "Carreira na educação",
    "Estabilidade profissional",
    "Impacto social positivo",
    "Múltiplas oportunidades de ensino",
    "Formação humanística sólida",
    "Possibilidade de concurso público"
  ];

  const areasAtuacao = [
    "Educação Infantil",
    "Ensino Fundamental",
    "Ensino Médio",
    "Educação de Jovens e Adultos (EJA)",
    "Educação Especial",
    "Coordenação Pedagógica"
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section */}
      <section className="bg-gradient-hero text-white py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-4xl mx-auto">
            <Badge variant="secondary" className="mb-4 bg-accent text-accent-foreground">
              Modalidade SEMIPRESENCIAL
            </Badge>
            <h1 className="text-4xl lg:text-6xl font-bold mb-6">Graduação Licenciatura</h1>
            <p className="text-xl lg:text-2xl text-blue-100 mb-8">
              Forme-se professor e transforme vidas através da educação.{" "}
              <strong>
                {isLoading ? "Cursos disponíveis" : `${totalCursos} cursos disponíveis`}
              </strong>{" "}
              com duração de 3 a 4 anos.
            </p>
            <Button variant="hero" size="lg" asChild>
              <a href="#contato">Quero ser Professor</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-6">
              Por que escolher Licenciatura?
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              A licenciatura prepara você para ser um educador qualificado,
              com conhecimentos pedagógicos e didáticos para ensinar.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h3 className="text-2xl font-bold mb-6">Benefícios da Licenciatura</h3>
              <div className="space-y-4">
                {beneficios.map((beneficio, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-5 w-5 text-accent flex-shrink-0" />
                    <span>{beneficio}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-bold mb-6">Áreas de Atuação</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {areasAtuacao.map((area, index) => (
                  <Card key={index} className="text-center shadow-soft">
                    <CardContent className="p-4">
                      <BookOpen className="h-6 w-6 text-primary mx-auto mb-2" />
                      <p className="font-medium text-sm">{area}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lista de cursos com filtro */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Cursos de Licenciatura Disponíveis</h2>
            <p className="text-xl text-muted-foreground mb-6">
              Escolha entre nossos {isLoading ? "--" : totalCursos} cursos de licenciatura reconhecidos pelo MEC
            </p>

            <div className="flex justify-center mb-8">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar curso..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full rounded-lg border border-muted shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {isLoading && (
              <div className="col-span-full text-center text-muted-foreground">Carregando cursos...</div>
            )}

            {!isLoading && fetchError && (
              <div className="col-span-full text-center text-red-600">Erro ao carregar cursos.</div>
            )}

            {!isLoading && !fetchError && cursosFiltrados.map((curso) => (
              <GraduationCourseCard key={curso.id} course={curso} useOptimizedImage />
            ))}
          </div>
          {!isLoading && !fetchError && cursosFiltrados.length === 0 && (
            <p className="text-center text-muted-foreground py-4">Não possuímos o curso no momento.</p>
          )}
        </div>

        
      </section>

      {/* Contato */}
      <section id="contato" className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-6">Solicite Mais Informações</h2>
            <p className="text-xl text-muted-foreground">
              Nossa equipe está pronta para esclarecer suas dúvidas sobre os cursos de licenciatura
            </p>
          </div>
          <div className="max-w-2xl mx-auto">
            <LeadForm
              title="Quero saber mais sobre Licenciatura"
              description="Preencha o formulário e receba informações detalhadas sobre nossos cursos de licenciatura e condições especiais."
            />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Licenciatura;
