import type { Course } from "@/types/course";
import { slugify } from "@/utils/slugify";

export type SemipresencialPolo = {
  id: string;
  name: string;
  address: string;
  fullLabel: string;
};

export const SEMIPRESENCIAL_POLOS: SemipresencialPolo[] = [
  {
    id: "manaus-centro",
    name: "POLO - MANAUS/AM - CENTRO",
    address: "Rua Silva Ramos, 241, Centro",
    fullLabel: "POLO - MANAUS/AM - CENTRO — Rua Silva Ramos, 241, Centro",
  },
  {
    id: "manaus-japiim",
    name: "POLO - MANAUS/AM - JAPIIM",
    address: "Avenida Tefé, 4265, Japiim",
    fullLabel: "POLO - MANAUS/AM - JAPIIM — Avenida Tefé, 4265, Japiim",
  },
  {
    id: "manaus-novo-aleixo",
    name: "POLO - MANAUS/AM - NOVO ALEIXO",
    address: "Avenida Coronel Sávio Belota, 218, Novo Aleixo",
    fullLabel: "POLO - MANAUS/AM - NOVO ALEIXO — Avenida Coronel Sávio Belota, 218, Novo Aleixo",
  },
  {
    id: "manaus-parque-dez",
    name: "POLO - MANAUS/AM - PARQUE DEZ DE NOVEMBRO",
    address: "Avenida Djalma Batista, 98, Parque Dez de Novembro",
    fullLabel: "POLO - MANAUS/AM - PARQUE DEZ DE NOVEMBRO — Avenida Djalma Batista, 98, Parque Dez de Novembro",
  },
];

export function formatBRL(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "Consulte";
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function hasGraduationPricing(
  course: Pick<Course, "boletoMonthlyPrice" | "boletoInstallments" | "cashPrice">
): boolean {
  return (
    typeof course.boletoMonthlyPrice === "number" &&
    course.boletoMonthlyPrice > 0 &&
    typeof course.boletoInstallments === "number" &&
    course.boletoInstallments > 0
  );
}

export function getBoletoTotal(
  course: Pick<Course, "boletoMonthlyPrice" | "boletoInstallments">
): number | null {
  if (!course.boletoMonthlyPrice || !course.boletoInstallments) return null;
  return roundCurrency(course.boletoMonthlyPrice * course.boletoInstallments);
}

export function getCashPrice(
  course: Pick<Course, "cashPrice" | "boletoMonthlyPrice" | "boletoInstallments">
): number | null {
  if (typeof course.cashPrice === "number" && course.cashPrice > 0) {
    return roundCurrency(course.cashPrice);
  }
  const boletoTotal = getBoletoTotal(course);
  if (boletoTotal === null) return null;
  return roundCurrency(boletoTotal * 0.95);
}

export function getCashSavings(
  course: Pick<Course, "cashPrice" | "boletoMonthlyPrice" | "boletoInstallments">
): number | null {
  const boletoTotal = getBoletoTotal(course);
  const cashPrice = getCashPrice(course);
  if (boletoTotal === null || cashPrice === null) return null;
  const diff = roundCurrency(boletoTotal - cashPrice);
  return diff > 0 ? diff : null;
}

export function getEffectiveDiscountPercent(
  course: Pick<Course, "discountPercent" | "fullPrice" | "boletoMonthlyPrice">
): number | null {
  if (typeof course.discountPercent === "number" && course.discountPercent > 0) {
    return Math.round(course.discountPercent);
  }
  if (
    typeof course.fullPrice === "number" &&
    course.fullPrice > 0 &&
    typeof course.boletoMonthlyPrice === "number" &&
    course.boletoMonthlyPrice > 0 &&
    course.fullPrice > course.boletoMonthlyPrice
  ) {
    return Math.round(((course.fullPrice - course.boletoMonthlyPrice) / course.fullPrice) * 100);
  }
  return null;
}

export type BoletoInstallmentOption = {
  count: number;
  installmentValue: number;
  totalValue: number;
  isDefault: boolean;
  label: string;
};

export function getBoletoInstallmentOptions(
  course: Pick<Course, "boletoMonthlyPrice" | "boletoInstallments">
): BoletoInstallmentOption[] {
  const maxMonths = Math.floor(course.boletoInstallments || 0);
  const monthly = course.boletoMonthlyPrice || 0;
  if (maxMonths <= 0 || monthly <= 0) return [];

  const totalValue = roundCurrency(monthly * maxMonths);
  const minMonths = maxMonths >= 2 ? 2 : 1;
  const counts: number[] = [];
  for (let n = maxMonths; n >= minMonths; n -= 1) {
    counts.push(n);
  }

  return counts.map((count) => {
    const isDefault = count === maxMonths;
    const installmentValue = isDefault ? roundCurrency(monthly) : roundCurrency(totalValue / count);
    return {
      count,
      installmentValue,
      totalValue,
      isDefault,
      label: `${count}x de ${formatBRL(installmentValue)}`,
    };
  });
}

export function buildGraduationEnrollmentPath(
  course: Pick<Course, "modality" | "slug" | "name">
): string {
  const safeSlug = slugify((course.slug || "").trim() || course.name);
  return `/graduacao/matricula?curso=${encodeURIComponent(safeSlug)}&modalidade=${encodeURIComponent(course.modality)}`;
}
