export interface CampusDocument {
  id: number;
  name: string;
  city: string;
  description: string;
  image: number | { url?: string | null; alt: string };
  features?: { id?: string | null; item?: string | null }[] | null;
  mapLink?: string | null;
  locationCoords?: { top?: string | null; left?: string | null };
}

export interface School {
  id: number;
  nom: string;
  slug: string;
  campus: string;
  description?: string | null;
  externalUrl?: string | null;
}

export interface FormationSummary {
  id: number;
  code: string;
  nom: string;
  type: string;
  modalite?: "initiale" | "continue" | null;
  duree?: number | null;
  school: (number | School)[];
}

export interface Formation extends FormationSummary {
  description?: string | null;
  objectifs?: unknown;
  prerequis?: { item?: string | null }[] | null;
  debouches?: { item?: string | null }[] | null;
  programme?: {
    id?: string | null;
    nom?: string | null;
    modules?: { nom?: string | null }[] | null;
  }[] | null;
  frais?: {
    inscription?: string | null;
    scolarite?: string | null;
  };
}
