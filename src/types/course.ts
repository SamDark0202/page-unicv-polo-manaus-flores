export type CourseModality = "bacharelado" | "licenciatura" | "tecnologo";

export type CourseDeliveryMode = "ead" | "semipresencial";

export type CourseBase = {
  modality: CourseModality;
  deliveryMode: CourseDeliveryMode;
  slug: string;
  imageUrl: string;
  name: string;
  duration: string;
  preview: string;
  about: string;
  jobMarket: string;
  curriculum: string[];
  requirements: string;
  active: boolean;
  fullPrice: number | null;
  boletoMonthlyPrice: number | null;
  boletoInstallments: number | null;
  cashPrice: number | null;
  discountPercent: number | null;
  enrollmentFee: number;
  requiresFunctionalId: boolean;
  enrollmentNote: string;
};

export type CourseInput = CourseBase & {
  id?: string;
};

export type Course = CourseBase & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export type CourseFilters = {
  modality?: CourseModality;
  activeOnly?: boolean;
};
