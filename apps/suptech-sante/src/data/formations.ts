/* ════════════════════════════════════════════════════════════════
   SUPTECH SANTÉ FORMATIONS DATA
   ════════════════════════════════════════════════════════════════ */

export type FormationType = 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR' | 'CLASSE_PREPA';

export interface Formation {
  code: string;
  nom: string;
  type: FormationType;
  duree: number;
  capacite: number;
  departement: string;
  description: string;
}

export interface Ecole {
  slug: string;
  nom: string;
  shortName: string;
  accentColor: string;
  bgColor: string;
  borderColor: string;
  campus: 'Mohammedia' | 'Essaouira';
  description: string;
  formations: Formation[];
}

export const ecoles: Ecole[] = [
  {
    slug: 'sante-mohammedia',
    nom: 'Ecole santé mohammedia',
    shortName: 'Santé Mohammedia',
    accentColor: 'text-primary-600',
    bgColor: 'bg-primary-50',
    borderColor: 'border-primary-200',
    campus: 'Mohammedia',
    description:
      "Pôle d'excellence en génie biomédical, sciences infirmières et biotechnologie à Mohammedia.",
    formations: [
      {
        code: 'LIC-MM',
        nom: 'Licence Maintenance Médicale',
        type: 'LICENCE',
        duree: 3,
        capacite: 60,
        departement: 'Génie Biomédical',
        description: 'Formation technique en maintenance des équipements médicaux et biomédicaux.',
      },
      {
        code: 'LIC-IP',
        nom: 'Licence Infirmier Polyvalent',
        type: 'LICENCE',
        duree: 3,
        capacite: 80,
        departement: 'Sciences Infirmières',
        description: 'Formation aux soins infirmiers polyvalents, ancrée dans les pratiques cliniques modernes.',
      },
      {
        code: 'ING-GBM',
        nom: 'Cycle Ingénieur Génie Biomédical',
        type: 'CYCLE_INGENIEUR',
        duree: 3,
        capacite: 40,
        departement: 'Génie Biomédical',
        description: 'Ingénierie appliquée aux technologies de santé, dispositifs et systèmes médicaux.',
      },
    ],
  },
  {
    slug: 'info-mohammedia',
    nom: 'Suptech Informatique Mohammedia',
    shortName: 'Informatique Mohammedia',
    accentColor: 'text-primary-500',
    bgColor: 'bg-primary-50',
    borderColor: 'border-primary-200',
    campus: 'Mohammedia',
    description:
      "Ingénierie digitale, intelligence artificielle et e-Santé. Forme les ingénieurs et analystes du numérique.",
    formations: [
      {
        code: 'LIC-IDES',
        nom: "Licence en Informatique Décisionnelle et e-Santé",
        type: 'LICENCE',
        duree: 3,
        capacite: 60,
        departement: 'Informatique et IA',
        description: "Analyse de données, systèmes d'information de santé et tableaux de bord décisionnels.",
      },
      {
        code: 'ING-DIAS',
        nom: "Cycle Ingénieur Génie Digital et IA en Santé",
        type: 'CYCLE_INGENIEUR',
        duree: 3,
        capacite: 40,
        departement: 'Informatique et IA',
        description: "IA appliquée aux systèmes de santé, machine learning médical et architecture cloud.",
      },
    ],
  },
];
