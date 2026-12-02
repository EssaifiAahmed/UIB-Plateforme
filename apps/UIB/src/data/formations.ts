export type FormationType = 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR' | 'CLASSE_PREPA';

export interface Formation {
  code: string;
  nom: string;
  type: FormationType;
  duree: number;
  capacite: number;
  departement: string;
  description: string;
  modalite?: 'initiale' | 'continue';
}

export interface Ecole {
  slug: string;
  nom: string;
  shortName: string;
  accentColor: string;
  bgColor: string;
  borderColor: string;
  campus: 'Mohammedia' | 'Essaouira' | 'Sidi Bennour';
  description: string;
  formations: Formation[];
}

export const ecoles: Ecole[] = [
  {
    slug: 'sante-mohammedia',
    nom: 'Ecole santé mohammedia',
    shortName: 'Santé Mohammedia',
    accentColor: 'text-[#00599C]',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    campus: 'Mohammedia',
    description: "Pôle d'excellence en génie biomédical, sciences infirmières et biotechnologie à Mohammedia.",
    formations: [
      { code: 'LIC-MM', nom: 'Licence Maintenance Médicale', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Génie Biomédical', description: 'Formation technique en maintenance des équipements médicaux et biomédicaux.' },
      { code: 'LIC-IP', nom: 'Licence Infirmier Polyvalent', type: 'LICENCE', duree: 3, capacite: 80, departement: 'Sciences Infirmières', description: 'Formation aux soins infirmiers polyvalents, ancrée dans les pratiques cliniques modernes.' },
      { code: 'MST-DM', nom: 'Master en Dispositifs Médicaux', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Conception, réglementation et mise sur le marché des dispositifs médicaux.' },
      { code: 'MST-GBM', nom: 'Master en Maintenance et Génie Biomédical', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Expertise avancée en gestion et maintenance des systèmes biomédicaux hospitaliers.' },
      { code: 'MST-EMT', nom: 'Master Entrepreneuriat et Management Technologique', type: 'MASTER', duree: 2, capacite: 25, departement: 'Management', description: "Créer et piloter des entreprises innovantes à fort potentiel technologique." },
      { code: 'ING-GBM', nom: 'Cycle Ingénieur Génie Biomédical', type: 'CYCLE_INGENIEUR', duree: 3, capacite: 40, departement: 'Génie Biomédical', description: 'Ingénierie appliquée aux technologies de santé, dispositifs et systèmes médicaux.' },
      { code: 'ING-BIO', nom: 'Cycle Ingénieur Ingénierie Biotechnologie', type: 'CYCLE_INGENIEUR', duree: 3, capacite: 35, departement: 'Biotechnologie', description: "Ingénierie du vivant appliquée à la santé, l'agroalimentaire et l'environnement." },
      // Formations Initiales - Licences supplémentaires
      { code: 'LIC-GILH', nom: 'Licence en Génie Industriel et Logistique Hospitalière (LGILH)', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Génie Industriel', description: 'Gestion efficace des ressources, chaîne d\'approvisionnement et logistique dans le secteur de la santé.' },
      { code: 'LIC-LIAR', nom: 'Licence Infirmier en Anesthésie et Réanimation (LIAR)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Sciences Infirmières', description: 'Compétences avancées en anesthésie et réanimation pour les interventions chirurgicales et urgences médicales.' },
      { code: 'LIC-LIIBO', nom: 'Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Sciences Infirmières', description: 'Formation spécialisée en instrumentalisation et gestion du bloc opératoire.' },
      { code: 'LIC-LMMDSS', nom: 'Licence en Management et Marketing Digital du Sport et Santé', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Management', description: 'Marketing digital appliqué aux secteurs du sport, du bien-être et de la santé.' },
      { code: 'LIC-LIFDM', nom: 'Licence en Ingénierie et Fabrication des Dispositifs Médicaux', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Génie Biomédical', description: 'Conception, fabrication et contrôle qualité des dispositifs médicaux.' },
      { code: 'LIC-LBM', nom: 'Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Biologie Médicale', description: 'Formation aux techniques d\'analyses biologiques et gestion de laboratoire médical.' },
      // Formation Continue - Licences (Bac+3)
      { code: 'FC-LIC-L2M', nom: 'Licence en Maintenance Médicale (L2M)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en maintenance des équipements médicaux.', modalite: 'continue' },
      { code: 'FC-LIC-LGILH', nom: 'Licence en Génie Industriel et Logistique Hospitalière (LGILH)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en logistique hospitalière.', modalite: 'continue' },
      { code: 'FC-LIC-LIDES', nom: 'Licence en Informatique Décisionnelle et e-Santé (LIDe-S)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en e-Santé.', modalite: 'continue' },
      { code: 'FC-LIC-LSG', nom: 'Licence en Sciences de Gestion (LSG)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en sciences de gestion.', modalite: 'continue' },
      { code: 'FC-LIC-LTECH', nom: 'Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en techniques de laboratoires.', modalite: 'continue' },
      { code: 'FC-LIC-LIP', nom: 'Licence Infirmier Polyvalent (LIP)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue infirmier polyvalent.', modalite: 'continue' },
      { code: 'FC-LIC-LIAR', nom: 'Licence Infirmier en Anesthésie et Réanimation (LIAR)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en anesthésie et réanimation.', modalite: 'continue' },
      { code: 'FC-LIC-L2IBO', nom: 'Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en instrumentalisation de bloc opératoire.', modalite: 'continue' },
      { code: 'FC-LIC-MMDSS', nom: 'Licence en Management et Marketing Digital du Sport et Santé', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en marketing digital sport et santé.', modalite: 'continue' },
      { code: 'FC-LIC-LIFDM', nom: 'Licence en Ingénierie et fabrication des dispositifs médicaux', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Formation Continue', description: 'Formation continue en fabrication des dispositifs médicaux.', modalite: 'continue' },
      // Formation Continue - Masters (Bac+5)
      { code: 'FC-MST-MDMAR', nom: 'Master en dispositifs médicaux et affaires réglementaires', type: 'MASTER', duree: 2, capacite: 30, departement: 'Formation Continue', description: 'Formation continue en affaires réglementaires des dispositifs médicaux.', modalite: 'continue' },
      { code: 'FC-MST-MGBM', nom: 'Master en Maintenance et Génie biomédical', type: 'MASTER', duree: 2, capacite: 30, departement: 'Formation Continue', description: 'Formation continue en maintenance et génie biomédical.', modalite: 'continue' },
      { code: 'FC-MST-MEMT', nom: 'Master en entreprenariat et Management Technologique', type: 'MASTER', duree: 2, capacite: 30, departement: 'Formation Continue', description: 'Formation continue en entreprenariat et management technologique.', modalite: 'continue' },
      // Classes Préparatoires Intégrées
      { code: 'CPGE-1A', nom: 'Classes Préparatoires Intégrées - 1ère Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Première année préparatoire aux cycles ingénieurs en sciences de la santé.' },
      { code: 'CPGE-2A', nom: 'Classes Préparatoires Intégrées - 2ème Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Deuxième année préparatoire aux cycles ingénieurs en sciences de la santé.' },
    ],
  },
  {
    slug: 'sante-essaouira',
    nom: 'Suptech Santé Essaouira',
    shortName: 'Santé Essaouira',
    accentColor: 'text-[#00599C]',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    campus: 'Essaouira',
    description: "Pôle d'excellence en génie biomédical, sciences infirmières et biotechnologie au campus d'Essaouira.",
    formations: [
      { code: 'LIC-MM', nom: 'Licence Maintenance Médicale', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Génie Biomédical', description: 'Formation technique en maintenance des équipements médicaux et biomédicaux.' },
      { code: 'LIC-IP', nom: 'Licence Infirmier Polyvalent', type: 'LICENCE', duree: 3, capacite: 80, departement: 'Sciences Infirmières', description: 'Formation aux soins infirmiers polyvalents, ancrée dans les pratiques cliniques modernes.' },
      { code: 'LIC-GILH', nom: 'Licence en Génie Industriel et Logistique Hospitalière (LGILH)', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Génie Industriel', description: 'Gestion efficace des ressources et logistique dans le secteur de la santé.' },
      { code: 'LIC-LIAR', nom: 'Licence Infirmier en Anesthésie et Réanimation (LIAR)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Sciences Infirmières', description: 'Compétences avancées en anesthésie et réanimation.' },
      { code: 'LIC-LIIBO', nom: 'Licence Infirmier en Instrumentalisation de Bloc Opératoire (L2IBO)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Sciences Infirmières', description: 'Formation spécialisée en instrumentalisation et gestion du bloc opératoire.' },
      { code: 'LIC-LMMDSS', nom: 'Licence en Management et Marketing Digital du Sport et Santé', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Management', description: 'Marketing digital appliqué aux secteurs du sport, du bien-être et de la santé.' },
      { code: 'LIC-LIFDM', nom: 'Licence en Ingénierie et Fabrication des Dispositifs Médicaux', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Génie Biomédical', description: 'Conception, fabrication et contrôle qualité des dispositifs médicaux.' },
      { code: 'LIC-LBM', nom: 'Licence en Techniques de Laboratoires de Biologie Médicale (LTech-Labo)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Biologie Médicale', description: 'Formation aux techniques d\'analyses biologiques et gestion de laboratoire médical.' },
      { code: 'MST-DM', nom: 'Master en Dispositifs Médicaux et Affaires Réglementaires', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Compétences en affaires réglementaires et gestion des dispositifs médicaux.' },
      { code: 'MST-GBM', nom: 'Master en Maintenance et Génie Biomédical', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Formation avancée en maintenance des systèmes biomédicaux hospitaliers.' },
      { code: 'MST-EMT', nom: 'Master Entrepreneuriat et Management Technologique', type: 'MASTER', duree: 2, capacite: 25, departement: 'Management', description: "Créer et piloter des entreprises innovantes à fort potentiel technologique." },
      // Classes Préparatoires Intégrées
      { code: 'CPGE-1A', nom: 'Classes Préparatoires Intégrées - 1ère Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Première année préparatoire aux cycles ingénieurs en sciences de la santé.' },
      { code: 'CPGE-2A', nom: 'Classes Préparatoires Intégrées - 2ème Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Deuxième année préparatoire aux cycles ingénieurs en sciences de la santé.' },
    ],
  },
  {
    slug: 'envi-essaouira',
    nom: 'Ecole Environnement Essaouira',
    shortName: 'Envi Essaouira',
    accentColor: 'text-[#009B4D]',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    campus: 'Essaouira',
    description: "Spécialisée en génie industriel, management durable et sciences de gestion, située au campus d'Essaouira.",
    formations: [
      { code: 'LIC-GI', nom: 'Licence en Génie Industriel', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Sciences Industrielles', description: "Optimisation des systèmes de production industrielle et gestion de la qualité." },
      { code: 'LIC-SG', nom: 'Licence en Sciences de Gestion', type: 'LICENCE', duree: 3, capacite: 70, departement: 'Management et Gestion', description: 'Fondamentaux du management, comptabilité, finance et organisation des entreprises.' },
      { code: 'LIC-MMDS', nom: 'Licence en Management Marketing Digital du Sport et Santé', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Management et Gestion', description: "Marketing digital appliqué aux secteurs du sport, du bien-être et de la santé." },
      { code: 'MST-EMT', nom: 'Master Entrepreneuriat et Management Technologique', type: 'MASTER', duree: 2, capacite: 25, departement: 'Management et Gestion', description: "Créer et piloter des entreprises innovantes à fort potentiel technologique." },
      { code: 'MST-DM', nom: 'Master en Dispositifs Médicaux et Affaires Réglementaires', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Compétences en affaires réglementaires et gestion des dispositifs médicaux.' },
      { code: 'MST-GBM', nom: 'Master en Maintenance et Génie Biomédical', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Formation avancée en maintenance des systèmes biomédicaux hospitaliers.' },
      // Classes Préparatoires Intégrées
      { code: 'CPGE-1A', nom: 'Classes Préparatoires Intégrées - 1ère Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Première année préparatoire aux cycles ingénieurs en sciences de la santé.' },
      { code: 'CPGE-2A', nom: 'Classes Préparatoires Intégrées - 2ème Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Deuxième année préparatoire aux cycles ingénieurs en sciences de la santé.' },
    ],
  },
  {
    slug: 'envi-mohammedia',
    nom: 'Ecole Environnement Mohammedia',
    shortName: 'Envi Mohammedia',
    accentColor: 'text-[#009B4D]',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    campus: 'Mohammedia',
    description: "Spécialisée en génie industriel, management durable et sciences de gestion au campus de Mohammedia.",
    formations: [
      { code: 'LIC-GI', nom: 'Licence en Génie Industriel', type: 'LICENCE', duree: 3, capacite: 60, departement: 'Sciences Industrielles', description: "Optimisation des systèmes de production industrielle et gestion de la qualité." },
      { code: 'LIC-SG', nom: 'Licence en Sciences de Gestion', type: 'LICENCE', duree: 3, capacite: 70, departement: 'Management et Gestion', description: 'Fondamentaux du management, comptabilité, finance et organisation des entreprises.' },
      { code: 'LIC-MMDS', nom: 'Licence en Management Marketing Digital du Sport et Santé', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Management et Gestion', description: "Marketing digital appliqué aux secteurs du sport, du bien-être et de la santé." },
      { code: 'MST-EMT', nom: 'Master Entrepreneuriat et Management Technologique', type: 'MASTER', duree: 2, capacite: 25, departement: 'Management et Gestion', description: "Créer et piloter des entreprises innovantes à fort potentiel technologique." },
      { code: 'MST-DM', nom: 'Master en Dispositifs Médicaux et Affaires Réglementaires', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Compétences en affaires réglementaires et gestion des dispositifs médicaux.' },
      { code: 'MST-GBM', nom: 'Master en Maintenance et Génie Biomédical', type: 'MASTER', duree: 2, capacite: 30, departement: 'Génie Biomédical', description: 'Formation avancée en maintenance des systèmes biomédicaux hospitaliers.' },
      // Classes Préparatoires Intégrées
      { code: 'CPGE-1A', nom: 'Classes Préparatoires Intégrées - 1ère Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Première année préparatoire aux cycles ingénieurs en sciences de la santé.' },
      { code: 'CPGE-2A', nom: 'Classes Préparatoires Intégrées - 2ème Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Deuxième année préparatoire aux cycles ingénieurs en sciences de la santé.' },
    ],
  },
  {
    slug: 'sciences-metier-essaouira',
    nom: 'Facultés de sciences de metier essaouira',
    shortName: 'Sciences Métier Essaouira',
    accentColor: 'text-[#00599C]',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    campus: 'Essaouira',
    description: "Faculté dédiée aux sciences appliquées et aux métiers de demain, basée à Essaouira.",
    formations: [
      { code: 'LIC-SA', nom: 'Licence en Sciences Appliquées', type: 'LICENCE', duree: 3, capacite: 100, departement: 'Sciences Fondamentales', description: "Formation de base solide en mathématiques, physique et chimie appliquées." },
      { code: 'MST-INNOV', nom: 'Master Innovation et Métiers d\'Avenir', type: 'MASTER', duree: 2, capacite: 40, departement: 'Innovation', description: "Préparation aux métiers émergents dans les sciences technologiques." }
    ],
  },
  {
    slug: 'info-mohammedia',
    nom: 'Suptech Informatique Mohammedia',
    shortName: 'Informatique Mohammedia',
    accentColor: 'text-[#00599C]',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    campus: 'Mohammedia',
    description: "Ingénierie digitale, intelligence artificielle et e-Santé. Forme les ingénieurs et analystes du numérique.",
    formations: [
      { code: 'LIC-IDES', nom: "Licence en Informatique Décisionnelle et e-Santé", type: 'LICENCE', duree: 3, capacite: 60, departement: 'Informatique et IA', description: "Analyse de données, systèmes d'information de santé et tableaux de bord décisionnels." },
      { code: 'ING-DIAS', nom: "Cycle Ingénieur Génie Digital et IA en Santé", type: 'CYCLE_INGENIEUR', duree: 3, capacite: 40, departement: 'Informatique et IA', description: "IA appliquée aux systèmes de santé, machine learning médical et architecture cloud." },
      // Classes Préparatoires Intégrées
      { code: 'CPGE-1A', nom: 'Classes Préparatoires Intégrées - 1ère Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Première année préparatoire aux cycles ingénieurs en sciences de la santé.' },
      { code: 'CPGE-2A', nom: 'Classes Préparatoires Intégrées - 2ème Année', type: 'CLASSE_PREPA', duree: 1, capacite: 60, departement: 'Classes Préparatoires', description: 'Deuxième année préparatoire aux cycles ingénieurs en sciences de la santé.' },
    ],
  },
  {
    slug: 'sante-sidi-bennour',
    nom: 'Suptech Santé Sidi Bennour',
    shortName: 'Santé Sidi Bennour',
    accentColor: 'text-[#00599C]',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    campus: 'Sidi Bennour',
    description: "Nouvel établissement de santé d'excellence situé au campus de Sidi Bennour.",
    formations: [
      { code: 'LIC-LIDES', nom: 'Licence en informatique décisionnelle (LIDe-S)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Informatique', description: 'Formation en systèmes d\'information et analyse de données.' },
      { code: 'LIC-LGILH', nom: 'Licence en Génie Industriel et Logistique (LGILH)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Industriel', description: 'Optimisation des flux et de la production industrielle.' },
      { code: 'LIC-LSG', nom: 'Licence Sciences de Gestion (LSG)', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Gestion', description: 'Fondamentaux du management et de la gestion d\'entreprise.' },
      { code: 'LIC-QHSE', nom: 'Licence (QHSE) Qualité, Hygiène, Securité, Environnement', type: 'LICENCE', duree: 3, capacite: 50, departement: 'Environnement', description: 'Management de la qualité, de la sécurité et de l\'environnement.' }
    ]
  }
];

export function getEcoleBySlug(slug: string): Ecole | undefined {
  return ecoles.find((e) => e.slug === slug);
}

export const typeLabels: Record<FormationType, string> = {
  CLASSE_PREPA: 'Classe Préparatoire',
  CYCLE_INGENIEUR: 'Cycle Ingénieur',
  LICENCE: 'Licence',
  MASTER: 'Master',
};

export const typeOrder: FormationType[] = ['CLASSE_PREPA', 'CYCLE_INGENIEUR', 'LICENCE', 'MASTER'];

export const dummyDetails = {
  objectifs: "Former des professionnels capables d'appréhender les enjeux complexes du domaine, d'apporter des solutions innovantes et de piloter des projets de transformation à fort impact.",
  debouches: ["Chef de projet", "Consultant expert", "Directeur technique", "Chercheur R&D", "Cadre dirigeant"],
  competences: ["Analyse de données complexes", "Management d'équipe", "Conception de systèmes", "Veille technologique"],
  modules: ["Semestre 1: Fondamentaux & Méthodologie", "Semestre 2: Spécialisation et approfondissement", "Semestre 3: Projets pratiques encadrés", "Semestre 4: Stage de fin d'études et mémoire"]
};

export function getFormationByCode(code: string): { ecole: Ecole; formation: Formation } | undefined {
  for (const ecole of ecoles) {
    const formation = ecole.formations.find((f) => f.code === code);
    if (formation) {
      return { ecole, formation };
    }
  }
  return undefined;
}
