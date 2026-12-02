export interface Filiere {
  nom: string;
  code: string;
  type: 'LICENCE' | 'MASTER' | 'CYCLE_INGENIEUR' | 'CLASSE_PREPA';
  chef: string;
  campuses: string[];
  description: string;
  prerequis: string[];
  debouches: string[];
  frais: string;
  documents: string[];
  modules: Record<string, string[]>;
  image: string;
}

// Les données ont été migrées vers Payload CMS
