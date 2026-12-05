/**
 * FICHIER GÉNÉRÉ AUTOMATIQUEMENT — NE PAS MODIFIER À LA MAIN
 * Source : docs/nomenclatures/*.xlsx
 * Script : node scripts/generate-nomenclatures.mjs
 */

export type SerieBacType = "Marocain" | "Etranger";

export interface SerieBacMinistere {
  code: string;
  labelFr: string;
  labelAr: string;
  type: SerieBacType;
}

export type AccessDiplomaCategory =
  | "BAC"
  | "BAC_2"
  | "BAC_3"
  | "MASTER"
  | "INGENIEUR"
  | "DOCTORAT"
  | "AUTRE";

export interface DiplomeMinistere {
  code: string;
  label: string;
  accessCategory: AccessDiplomaCategory;
}

export interface FiliereAccrediteeMinistere {
  etablissement: string;
  diplome: string;
  codeFiliere: string;
  filiere: string;
  dureeAnnees: number;
  anneeAccreditation: number;
}

export interface CodeLabelOption<TCode extends string = string> {
  code: TCode;
  label: string;
}

/** Codes officiels Ministère — Sexe */
export const SEXE_MINISTERE: ReadonlyArray<CodeLabelOption<"F" | "M">> = [
  { code: "F", label: "Féminin" },
  { code: "M", label: "Masculin" },
];

/** Codes officiels Ministère — Mention du diplôme d'accès */
export const MENTIONS_DIPLOME_MINISTERE: ReadonlyArray<
  CodeLabelOption<"p" | "ab" | "b" | "tb" | "e" | "ns">
> = [
  { code: "p", label: "Passable" },
  { code: "ab", label: "Assez bien" },
  { code: "b", label: "Bien" },
  { code: "tb", label: "Très bien" },
  { code: "e", label: "Excellent" },
  { code: "ns", label: "Non spécifié" },
];

/** Codes officiels Ministère — Situation de handicap */
export const HANDICAPS_MINISTERE: ReadonlyArray<
  CodeLabelOption<"N" | "A" | "M" | "V" | "AM" | "AV" | "MV" | "T" | "XX">
> = [
  { code: "N", label: "Aucun handicap" },
  { code: "A", label: "Handicap Auditif" },
  { code: "M", label: "Handicap Moteur" },
  { code: "V", label: "Handicap Visuel" },
  { code: "AM", label: "Handicap Auditif et Moteur" },
  { code: "AV", label: "Handicap Auditif et Visuel" },
  { code: "MV", label: "Handicap Moteur et Visuel" },
  { code: "T", label: "Handicap Auditif, Moteur et Visuel" },
  { code: "XX", label: "Autres handicaps" },
];

/** Codes officiels Ministère — Oui / Non (Fonctionnaire, Résident, Mobilité) */
export const OUI_NON_MINISTERE: ReadonlyArray<CodeLabelOption<"O" | "N">> = [
  { code: "N", label: "Non" },
  { code: "O", label: "Oui" },
];

/** Codes officiels Ministère — Situation académique de l'étudiant (géré par l'ERP) */
export const SITUATIONS_ETUDIANT_MINISTERE: ReadonlyArray<CodeLabelOption<"N" | "R" | "P">> = [
  { code: "N", label: "Nouveau inscrit" },
  { code: "R", label: "Redoublant" },
  { code: "P", label: "Promu" },
];

/** Valeur spéciale CNE/Massar exigée par le Ministère hors système éducatif marocain */
export const CNE_HORS_SYSTEME_MAROCAIN = "be";

/** Valeur spéciale Lieu d'obtention du diplôme d'accès pour un diplôme étranger */
export const PROVINCE_ETRANGERE_MINISTERE = "Province étrangère";

/** Nomenclature officielle des Pays d'origine (249 pays) */
export const PAYS_MINISTERE: ReadonlyArray<string> = [
  "Maroc",
  "Afghanistan",
  "Albanie",
  "Algérie",
  "Samoa orientales (téritoire USA)",
  "Andorre",
  "Angola",
  "Anguilla",
  "Antarctique",
  "Antigua-et-Barbuda",
  "Argentine",
  "Arménie",
  "Aruba",
  "Australie",
  "Autriche",
  "Azerbaïdjan",
  "Bahamas",
  "Bahreïn",
  "Bangladesh",
  "Barbade",
  "Bélarus",
  "Belgique",
  "Bélize",
  "Bénin",
  "Bermudes",
  "Bhoutan",
  "Bolivie",
  "Bosnie-Herzégovine",
  "Botswana",
  "Bouvet (Île) (téritoire norvégien)",
  "Brésil",
  "Territoire britannique de l'Océan Indien",
  "Brunéi Darussalam",
  "Bulgarie",
  "Burkina Faso",
  "Burundi",
  "Cambodge",
  "Cameroun",
  "Canada",
  "Cap Vert",
  "Caïmans (Îles)",
  "République Centrafricaine",
  "Tchad",
  "Chili",
  "Chine",
  "Christmas (Île) (téritoire australie)",
  "Cocos / Keeling (Îles) téritoire australien",
  "Colombie",
  "Comores",
  "Congo",
  "République Démocratique du Congo",
  "Cook (Îles)",
  "Costa Rica",
  "Côte D'Ivoire",
  "Croatie",
  "Cuba",
  "Chypre",
  "République Tchèque",
  "Danemark",
  "Djibouti",
  "Dominique",
  "République Dominicaine",
  "Timor-Oriental",
  "Equateur",
  "Egypte",
  "El Salvador",
  "Guinée Equatoriale",
  "Erythrée",
  "Estonie",
  "Ethiopie",
  "Falkland / Malouines (Îles) téritoire royaum uni",
  "Féroé (Îles) Danoise",
  "Fidji",
  "Finlande",
  "France",
  "France métropolitaine",
  "Guyane française",
  "Polynésie française",
  "Territoires Antarctiques français",
  "Gabon",
  "Gambie",
  "Géorgie",
  "Allemagne",
  "Ghana",
  "Gibraltar",
  "Grèce",
  "Groënland (téritoire danois)",
  "Grenade",
  "Guadeloupe (téritoire Français)",
  "Guam (USA)",
  "Guatemala",
  "Guinée",
  "Guinée-Bissau",
  "Guyana",
  "Haïti",
  "Territoire des Îles Heard et McDonald (Australie)",
  "Vatican",
  "Honduras",
  "Hong Kong",
  "Hongrie",
  "Islande",
  "Inde",
  "Indonésie",
  "Iran (République islamique d'Iran)",
  "Iraq",
  "Irlande",
  "Italie",
  "Jamaïque",
  "Japon",
  "Jordanie",
  "Kazakstan",
  "Kenya",
  "Kiribati",
  "Corée (République populaire démocratique du)",
  "Corée (République démocratique du)",
  "Koweït",
  "Kyrgyzstan",
  "Lao (République populaire démocratique du)",
  "Lettonie",
  "Liban",
  "Lesotho",
  "Libéria",
  "Libye",
  "Liechtenstein",
  "Lithuanie",
  "Luxembourg",
  "Chine, région administrative spéciale de Macao",
  "Macédoine (ancienne République yougoslave de)",
  "Madagascar",
  "Malawi",
  "Malaisie",
  "Maldives",
  "Mali",
  "Malte",
  "Marshall (Îles)",
  "Martinique (téritoire Français)",
  "Mauritanie",
  "Maurice",
  "Mayotte (téritoire Français)",
  "Mexique",
  "Micronésie (Etats fédérés de)",
  "Moldavie",
  "Monaco",
  "Mongolie",
  "Montserrat",
  "Mozambique",
  "Myanmar",
  "Namibie",
  "Nauru",
  "Népal",
  "Pays-Bas",
  "Antilles néerlandaises",
  "Nouvelle-Calédonie",
  "Nouvelle-Zélande",
  "Nicaragua",
  "Niger",
  "Nigéria",
  "Niue",
  "Norfolk (Île) (téritoire australie)",
  "Mariannes (Îles)",
  "Norvège",
  "Oman",
  "Pakistan",
  "Palaos",
  "Panama",
  "Papouasie Nouvelle-Guinée",
  "Paraguay",
  "Pérou",
  "Philippines",
  "Pitcaïrn ( territoire britannique)",
  "Pologne",
  "Portugal",
  "Porto Rico",
  "Qatar",
  "Réunion (téritoire Français)",
  "Roumanie",
  "Russie (Fédération de)",
  "Ruwanda",
  "Saint Kitts et Nevis",
  "Sainte Lucie",
  "Saint Vincent et Grenadines",
  "Samoa",
  "Saint-Marin",
  "Sao Tomé et Principe",
  "Arabie Séoudite",
  "Sénégal",
  "Seychelles",
  "Sierra Léone",
  "Singapour",
  "Slovaquie",
  "Slovénie",
  "Salomon (Îles)",
  "Somalie",
  "Afrique du Sud",
  "Géorgie du Sud et îles Sandwich du Sud ( territoire britannique)",
  "Espagne",
  "Sri Lanka",
  "Ste Hélène ( territoire britannique)",
  "St. Pierre et Miquelon (téritoire Français)",
  "Soudan",
  "Surinam",
  "Svalbard et Jan Mayen (Îles) territoire de la Norvège",
  "Swaziland",
  "Suède",
  "Suisse",
  "Syrie (République arabe syrienne)",
  "Taïwan (officiellement la république de Chine)",
  "Tadjikistan",
  "Tanzanie",
  "Thaïlande",
  "Togo",
  "Tokélaou",
  "Tonga",
  "Trinidad et Tobago",
  "Tunisie",
  "Turquie",
  "Turkménistan",
  "Îles Turques et Caïques",
  "Tuvalu",
  "Ouganda",
  "Ukraine",
  "Emirats Arabes Unis",
  "Royaume-Uni",
  "Etats-Unis d'Amérique",
  "Territoires non incorporés des États-Unis",
  "Uruguay",
  "Ouzbékistan",
  "Vanuatu",
  "Vénézuela",
  "Viet Nam",
  "Vierges (Îles) - RU",
  "Vierges (Îles) - EU (USA)",
  "Wallis et Futuna (Îles) ( territoire français )",
  "Yemen",
  "Yougoslavie",
  "Zambie",
  "Zimbabwe",
  "Haut volta",
  "Sud-Soudan",
  "Curaçao",
  "Îles Vierges britanniques",
  "Israël",
  "Monténégro",
  "Saint-Martin (partie néerlandaise)",
  "Saint-Siège",
  "Serbie",
  "Palestine",
  "Pays non spécifié (afrique)",
  "Pays non spécifié"
];

/** Nomenclature officielle des Provinces d'obtention du diplôme (83 entrées) */
export const PROVINCES_MINISTERE: ReadonlyArray<string> = [
  "Préfecture d’Arrond. Aïn Chock",
  "Préfecture d’Arrond. Aïn Sebaa",
  "Préfecture d’Arrond. Al Fida Mers",
  "Préfecture d’Arrond. Ben M’sik",
  "Préfecture d’Arrond. Casa Anfa",
  "Préfecture d’Arrond. Hay Hassani",
  "Préfecture d’Arrond. Moulay R'chid",
  "Préfecture d’Arrond. Sidi Bernoussi",
  "Préfecture: Agadir-Ida -Ou-Tanane",
  "Préfecture: Fès",
  "Préfecture: Inezgane- Ait Melloul",
  "Préfecture: Marrakech",
  "Préfecture: M'Diq-Fnideq",
  "Préfecture: Meknès",
  "Préfecture: Mohammadia",
  "Préfecture: Oujda-Angad",
  "Préfecture: Rabat",
  "Préfecture: Salé",
  "Préfecture: Skhirate- Témara",
  "Préfecture: Tanger-Assilah",
  "Province étrangère",
  "Province: Al Haouz",
  "Province: Al Hoceima",
  "Province: Aousserd",
  "Province: Assa-Zag",
  "Province: Azilal",
  "Province: Béni Mellal",
  "Province: Benslimane",
  "Province: Berkane",
  "Province: Berrechid",
  "Province: Boujdour",
  "Province: Boulemane",
  "Province: Chefchaouen",
  "Province: Chichaoua",
  "Province: Chtouka- Ait Baha",
  "Province: Driouch",
  "Province: El Hajeb",
  "Province: El Jadida",
  "Province: El Kelâa des Sraghna",
  "Province: Errachidia",
  "Province: Essaouira",
  "Province: Es-Semara",
  "Province: Fahs-Anjra",
  "Province: Figuig",
  "Province: Fquih Ben Salah",
  "Province: Guelmim",
  "Province: Guercif",
  "Province: Ifrane",
  "Province: Jerada",
  "Province: Kénitra",
  "Province: Khémisset",
  "Province: Khénifra",
  "Province: Khouribga",
  "Province: Laâyoune",
  "Province: Larache",
  "Province: Médiouna",
  "Province: Midelt",
  "Province: Moulay Yacoub",
  "Province: Nador",
  "Province: Nouaceur",
  "Province: Ouarzazate",
  "Province: Oued Ed-Dahab",
  "Province: Ouezzane",
  "Province: Rehamna",
  "Province: Safi",
  "Province: Sefrou",
  "Province: Settat",
  "Province: Sidi Bennour",
  "Province: Sidi Ifni",
  "Province: Sidi Kacem",
  "Province: Sidi Slimane",
  "Province: Tan-Tan",
  "Province: Taounate",
  "Province: Taourirt",
  "Province: Tarfaya",
  "Province: Taroudannt",
  "Province: Tata",
  "Province: Taza",
  "Province: Tétouan",
  "Province: Tinghir",
  "Province: Tiznit",
  "Province: Youssoufia",
  "Province: Zagora"
];

/** Nomenclature officielle des Diplômes (102 diplômes uniques) */
export const DIPLOMES_MINISTERE: ReadonlyArray<DiplomeMinistere> = [
  {
    "code": "Diplôme d’Etudes Universitaire en Sciences et Techniques",
    "label": "Diplôme d’Etudes Universitaire en Sciences et Techniques",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Brevet de Technicien Supérieur",
    "label": "Brevet de Technicien Supérieur",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Baccalauréat",
    "label": "Baccalauréat",
    "accessCategory": "BAC"
  },
  {
    "code": "Doctorat",
    "label": "Doctorat",
    "accessCategory": "DOCTORAT"
  },
  {
    "code": "Ancien Master",
    "label": "Ancien Master",
    "accessCategory": "MASTER"
  },
  {
    "code": "Master spécialisé",
    "label": "Master spécialisé",
    "accessCategory": "MASTER"
  },
  {
    "code": "Master en Sciences et Techniques",
    "label": "Master en Sciences et Techniques",
    "accessCategory": "MASTER"
  },
  {
    "code": "Licence des études fondamentales",
    "label": "Licence des études fondamentales",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Diplôme des études universitaires générales",
    "label": "Diplôme des études universitaires générales",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Ancien Diplôme de docteur en médecine",
    "label": "Ancien Diplôme de docteur en médecine",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Diplôme de docteur en médecine dentaire",
    "label": "Ancien Diplôme de docteur en médecine dentaire",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme des études générales dans les sciences et techniques",
    "label": "Diplôme des études générales dans les sciences et techniques",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Ancien Diplôme traducteur",
    "label": "Ancien Diplôme traducteur",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Diplôme de docteur en pharmacie",
    "label": "Ancien Diplôme de docteur en pharmacie",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Licence en sciences et techniques",
    "label": "Ancien Licence en sciences et techniques",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Licence professionnelle",
    "label": "Licence professionnelle",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Ancien Diplôme universitaire de technologie",
    "label": "Ancien Diplôme universitaire de technologie",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Ancien Diplôme des écoles nationales de commerce et gestion",
    "label": "Ancien Diplôme des écoles nationales de commerce et gestion",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Diplôme d'ingénieur d'état",
    "label": "Ancien Diplôme d'ingénieur d'état",
    "accessCategory": "INGENIEUR"
  },
  {
    "code": "Diplôme d'études supérieures approfondies",
    "label": "Diplôme d'études supérieures approfondies",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Doctorat d'Etat",
    "label": "Doctorat d'Etat",
    "accessCategory": "DOCTORAT"
  },
  {
    "code": "Diplôme d'études supérieures spécialisées",
    "label": "Diplôme d'études supérieures spécialisées",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme National de Spécialité d’Odontologie",
    "label": "Diplôme National de Spécialité d’Odontologie",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Spécialité Médicale",
    "label": "Diplôme de Spécialité Médicale",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme des études universitaires professionnelles",
    "label": "Diplôme des études universitaires professionnelles",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Licence en éducation",
    "label": "Licence en éducation",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Ancien Diplôme d'interprète",
    "label": "Ancien Diplôme d'interprète",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme en traduction audio visuelle",
    "label": "Diplôme en traduction audio visuelle",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme INAU",
    "label": "Diplôme INAU",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Cycle Supérieur de l'Institut Supérieur International de Tourisme",
    "label": "Diplôme de Cycle Supérieur de l'Institut Supérieur International de Tourisme",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme du Cycle Normal de l’Institut Supérieur International de Tourisme",
    "label": "Diplôme du Cycle Normal de l’Institut Supérieur International de Tourisme",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Capitaine au Long Cours",
    "label": "Diplôme de Capitaine au Long Cours",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Cycle fondamental INSAP",
    "label": "Cycle fondamental INSAP",
    "accessCategory": "AUTRE"
  },
  {
    "code": "ISCAE-Diplôme du Groupe Institut Supérieur de Commerce et d'Administration des Entreprises",
    "label": "ISCAE-Diplôme du Groupe Institut Supérieur de Commerce et d'Administration des Entreprises",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme d'informatiste",
    "label": "Diplôme d'informatiste",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme d'informatiste spécialisé",
    "label": "Diplôme d'informatiste spécialisé",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Diplôme des Métiers d’Art et de Design",
    "label": "Ancien Diplôme des Métiers d’Art et de Design",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Ancien Diplôme de l’Ecole Nationale Supérieure d’Art et de Design",
    "label": "Ancien Diplôme de l’Ecole Nationale Supérieure d’Art et de Design",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Brevet de technicien spécialisé",
    "label": "Brevet de technicien spécialisé",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Bachelor",
    "label": "Bachelor",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Attestation d'admissibilité au CNC",
    "label": "Attestation d'admissibilité au CNC",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme de technicien spécialisé",
    "label": "Diplôme de technicien spécialisé",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme de Spécialité Pharmaceutique et Biologique",
    "label": "Diplôme de Spécialité Pharmaceutique et Biologique",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Architecte",
    "label": "Architecte",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme d'Administrateur des Affaires Maritimes",
    "label": "Diplôme d'Administrateur des Affaires Maritimes",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Capitaine Mécanicien de 1ère classe de la Marine Marchande",
    "label": "Diplôme de Capitaine Mécanicien de 1ère classe de la Marine Marchande",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Cycle Normal en Information et Communication",
    "label": "Diplôme de Cycle Normal en Information et Communication",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Cycle Supérieur",
    "label": "Diplôme de Cycle Supérieur",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Lieutenant au Long Cours",
    "label": "Diplôme de Lieutenant au Long Cours",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Lieutenant Mécanicien de 1ère classe de la Marine Marchande",
    "label": "Diplôme de Lieutenant Mécanicien de 1ère classe de la Marine Marchande",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de l'Institut National des Beaux Arts",
    "label": "Diplôme de l'Institut National des Beaux Arts",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme du Cycle Normal",
    "label": "Diplôme du Cycle Normal",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme National d'Expert Comptable",
    "label": "Diplôme National d'Expert Comptable",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme Officier Ingénieur d'Etat",
    "label": "Diplôme Officier Ingénieur d'Etat",
    "accessCategory": "INGENIEUR"
  },
  {
    "code": "Diplôme Supérieur de Traduction",
    "label": "Diplôme Supérieur de Traduction",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Docteur Vétérinaire",
    "label": "Docteur Vétérinaire",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Docteur Vétérinaire Spécialisé",
    "label": "Docteur Vétérinaire Spécialisé",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Certificat d’aptitude à l’enseignement secondaire",
    "label": "Certificat d’aptitude à l’enseignement secondaire",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Certificat du deuxième cycle des écoles normales supérieures",
    "label": "Certificat du deuxième cycle des écoles normales supérieures",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Certificat du cycle supérieur délivré par les écoles normales supérieures",
    "label": "Certificat du cycle supérieur délivré par les écoles normales supérieures",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Classes Préparatoires aux Grandes Ecoles",
    "label": "Classes Préparatoires aux Grandes Ecoles",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme du Cycle Normal de l'Institut Supérieur des Etudes Maritimes",
    "label": "Diplôme du Cycle Normal de l'Institut Supérieur des Etudes Maritimes",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme du Cycle supérieur de l'Institut Supérieur des Etudes Maritimes",
    "label": "Diplôme du Cycle supérieur de l'Institut Supérieur des Etudes Maritimes",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Licence",
    "label": "Licence",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Bac + 3 ans",
    "label": "Bac + 3 ans",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Bac + 3 ans (S5/S6)",
    "label": "Bac + 3 ans (S5/S6)",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Master",
    "label": "Master",
    "accessCategory": "MASTER"
  },
  {
    "code": "2 ans après un diplôme \"Bac+3ans\"",
    "label": "2 ans après un diplôme \"Bac+3ans\"",
    "accessCategory": "MASTER"
  },
  {
    "code": "Diplôme des Etudes Préparatoires en Commerce et Gestion",
    "label": "Diplôme des Etudes Préparatoires en Commerce et Gestion",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme des écoles nationales de commerce et de gestion",
    "label": "Diplôme des écoles nationales de commerce et de gestion",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme universitaire de technologie",
    "label": "Diplôme universitaire de technologie",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme des études Préparatoires en sciences de l'ingénieur",
    "label": "Diplôme des études Préparatoires en sciences de l'ingénieur",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Diplôme d'ingénieur d'état",
    "label": "Diplôme d'ingénieur d'état",
    "accessCategory": "INGENIEUR"
  },
  {
    "code": "Diplôme de Docteur en Médecine",
    "label": "Diplôme de Docteur en Médecine",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Docteur en Médecine Dentaire",
    "label": "Diplôme de Docteur en Médecine Dentaire",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Diplôme de Docteur en Pharmacie",
    "label": "Diplôme de Docteur en Pharmacie",
    "accessCategory": "AUTRE"
  },
  {
    "code": "5 ans après Baccalauréat en Ingénierie",
    "label": "5 ans après Baccalauréat en Ingénierie",
    "accessCategory": "AUTRE"
  },
  {
    "code": "2 années Préparatoires en Ingénierie",
    "label": "2 années Préparatoires en Ingénierie",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Ancien Années Préparatoires",
    "label": "Ancien Années Préparatoires",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Licence professionnelle (S5/S6)",
    "label": "Licence professionnelle (S5/S6)",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Diplôme de Spécialité Médicale (médiacale)",
    "label": "Diplôme de Spécialité Médicale (médiacale)",
    "accessCategory": "AUTRE"
  },
  {
    "code": "3 ans après Bac",
    "label": "3 ans après Bac",
    "accessCategory": "BAC_3"
  },
  {
    "code": "2 ans après \"Bac+3ans\"",
    "label": "2 ans après \"Bac+3ans\"",
    "accessCategory": "MASTER"
  },
  {
    "code": "2 Années Préparatoires au Cycle Ingénieur",
    "label": "2 Années Préparatoires au Cycle Ingénieur",
    "accessCategory": "BAC_2"
  },
  {
    "code": "3 ans après \"2ans\"",
    "label": "3 ans après \"2ans\"",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Bac + 5 ans",
    "label": "Bac + 5 ans",
    "accessCategory": "AUTRE"
  },
  {
    "code": "5ans après bac réparties en cycle prépa intégré (2ans) et cycle de spécialisation (3ans)",
    "label": "5ans après bac réparties en cycle prépa intégré (2ans) et cycle de spécialisation (3ans)",
    "accessCategory": "AUTRE"
  },
  {
    "code": "Bac + 6 ans",
    "label": "Bac + 6 ans",
    "accessCategory": "AUTRE"
  },
  {
    "code": "3 ans après \"2 Années Préparatoires\"",
    "label": "3 ans après \"2 Années Préparatoires\"",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Bac + 7 ans",
    "label": "Bac + 7 ans",
    "accessCategory": "AUTRE"
  },
  {
    "code": "5 ans après bac ( 2 années préparatoires et 3 ans cycle de spécialisation)",
    "label": "5 ans après bac ( 2 années préparatoires et 3 ans cycle de spécialisation)",
    "accessCategory": "BAC_2"
  },
  {
    "code": "Bac + 4 ans",
    "label": "Bac + 4 ans",
    "accessCategory": "AUTRE"
  },
  {
    "code": "3 ans après Bac(fondamental)",
    "label": "3 ans après Bac(fondamental)",
    "accessCategory": "BAC_3"
  },
  {
    "code": "3 ans après Bac (professionnel)",
    "label": "3 ans après Bac (professionnel)",
    "accessCategory": "BAC_3"
  },
  {
    "code": "2 ans après un diplôme \"Bac+3ans\" (fondamental)",
    "label": "2 ans après un diplôme \"Bac+3ans\" (fondamental)",
    "accessCategory": "MASTER"
  },
  {
    "code": "2 ans après un diplôme \"Bac+3ans\" (professionnel)",
    "label": "2 ans après un diplôme \"Bac+3ans\" (professionnel)",
    "accessCategory": "MASTER"
  },
  {
    "code": "INGENIEUR D'APPLICATION OU EQUIVALENT",
    "label": "INGENIEUR D'APPLICATION OU EQUIVALENT",
    "accessCategory": "INGENIEUR"
  },
  {
    "code": "DIPLOME D'AGREGATION DES ECOLES NATIONALES",
    "label": "DIPLOME D'AGREGATION DES ECOLES NATIONALES",
    "accessCategory": "AUTRE"
  },
  {
    "code": "D.E.S.S (DIPLOM D'ETUDES SUPER. SPECIALISEES)",
    "label": "D.E.S.S (DIPLOM D'ETUDES SUPER. SPECIALISEES)",
    "accessCategory": "MASTER"
  },
  {
    "code": "D.E.A OU EQUIVALENT",
    "label": "D.E.A OU EQUIVALENT",
    "accessCategory": "MASTER"
  },
  {
    "code": "Licence CNPN 2023",
    "label": "Licence CNPN 2023",
    "accessCategory": "BAC_3"
  },
  {
    "code": "Master CNPN 2024",
    "label": "Master CNPN 2024",
    "accessCategory": "MASTER"
  }
];

/** Nomenclature officielle des Séries du Baccalauréat (143 séries) */
export const SERIES_BAC_MINISTERE: ReadonlyArray<SerieBacMinistere> = [
  {
    "code": "3F33000001",
    "labelFr": "Agriculture / science agronomique",
    "labelAr": "الفلاحة / العلوم الفلاحية",
    "type": "Marocain"
  },
  {
    "code": "3F33000028",
    "labelFr": "Architecture",
    "labelAr": "شعبة الهندسة المعمارية",
    "type": "Marocain"
  },
  {
    "code": "3A33358100",
    "labelFr": "Bac Arts Appliqués",
    "labelAr": "باكالوريا الفنون التطبيقية",
    "type": "Marocain"
  },
  {
    "code": "3A33222011",
    "labelFr": "Bac Langue Arabe",
    "labelAr": "باكالوريا اللغة العربية",
    "type": "Marocain"
  },
  {
    "code": "3A33122010",
    "labelFr": "Bac Lettres",
    "labelAr": "باكالوريا آداب",
    "type": "Marocain"
  },
  {
    "code": "3A33122210",
    "labelFr": "Bac Lettres - Option Anglais",
    "labelAr": "باكالوريا الآداب – خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33122310",
    "labelFr": "Bac Lettres - Option Espagnole",
    "labelAr": "باكالوريا الآداب – خ. إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33122110",
    "labelFr": "Bac Lettres - Option Français",
    "labelAr": "باكالوريا الآداب – خ.فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3F33000075",
    "labelFr": "Bac Lettres - Option Français",
    "labelAr": "الآداب - فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3A33192010",
    "labelFr": "Bac Lettres- Option Sport Etude",
    "labelAr": "باكالوريا آداب- خيار رياضة ودراسة",
    "type": "Marocain"
  },
  {
    "code": "O1",
    "labelFr": "Bac Originel",
    "labelAr": "باكالوريا التعليم العتيق",
    "type": "Marocain"
  },
  {
    "code": "3A33500400",
    "labelFr": "Bac Pro - Art et Techniques du Bois",
    "labelAr": "باكالوريا مهنية - فنون وتقنيات الخشب",
    "type": "Marocain"
  },
  {
    "code": "3A33500500",
    "labelFr": "Bac Pro - Construction Métallique",
    "labelAr": "باكالوريا مهنية - صناعة البنيات المعدنية",
    "type": "Marocain"
  },
  {
    "code": "3A33500200",
    "labelFr": "Bac Pro - Fabrication Mécanique",
    "labelAr": "باكالوريا مهنية - التصنيع الميكانيكي",
    "type": "Marocain"
  },
  {
    "code": "3A33700300",
    "labelFr": "Bac Pro -Arts Culinaires",
    "labelAr": "باكالوريا مهنية - فنون الطبخ",
    "type": "Marocain"
  },
  {
    "code": "3A33700100",
    "labelFr": "Bac Pro -Commerce",
    "labelAr": "باكالوريا مهنية - التجارة",
    "type": "Marocain"
  },
  {
    "code": "3A33700200",
    "labelFr": "Bac Pro -Comptabilité",
    "labelAr": "باكالوريا مهنية - المحاسبة",
    "type": "Marocain"
  },
  {
    "code": "3A33500600",
    "labelFr": "Bac Pro -Dessin de Bâtiment",
    "labelAr": "باكالوريا مهنية - رسم البناء",
    "type": "Marocain"
  },
  {
    "code": "3A33500700",
    "labelFr": "Bac Pro -Electrotechnique; Equipts. Com",
    "labelAr": "باكالوريا مهنية - الإلكترونيك ومعدات التواصل",
    "type": "Marocain"
  },
  {
    "code": "3A33500800",
    "labelFr": "Bac Pro -Froid et Conditionnement d’air",
    "labelAr": "باكالوريا مهنية - التبريد وتكييف الهواء",
    "type": "Marocain"
  },
  {
    "code": "3A33501300",
    "labelFr": "Bac pro -Froid industriel",
    "labelAr": "باكالوريا مهنية - التبريد الصناعي",
    "type": "Marocain"
  },
  {
    "code": "3A33700800",
    "labelFr": "Bac Pro -Gestion-Administration",
    "labelAr": "باكالوريا مهنية - التسيير و الإدارة",
    "type": "Marocain"
  },
  {
    "code": "3A33500900",
    "labelFr": "Bac Pro -Gros Œuvres du bâtiment",
    "labelAr": "باكالوريا مهنية - أوراش البناء",
    "type": "Marocain"
  },
  {
    "code": "3A33700600",
    "labelFr": "Bac Pro -logistique",
    "labelAr": "باكالوريا مهنية - للوجستيك",
    "type": "Marocain"
  },
  {
    "code": "3A33501000",
    "labelFr": "Bac Pro -Maintenance de Véhicules Auto(Voitures)",
    "labelAr": "باكالوريا مهنية - صيانة المركبات المتحركة،-السيارات",
    "type": "Marocain"
  },
  {
    "code": "3A33500100",
    "labelFr": "Bac Pro- Maintenance Industielle",
    "labelAr": "باكالوريا مهنية - الصيانة الصناعية",
    "type": "Marocain"
  },
  {
    "code": "3A33501100",
    "labelFr": "Bac Pro -Maintenance Informatique et Réseaux",
    "labelAr": "باكالوريا مهنية - الصيانة المعلومياتية والشبكات",
    "type": "Marocain"
  },
  {
    "code": "3A33700700",
    "labelFr": "Bac pro -Réception hôtel",
    "labelAr": "باكالوريا مهنية - الاستقبال الفندقي",
    "type": "Marocain"
  },
  {
    "code": "3A33700400",
    "labelFr": "Bac Pro -Services de Restauration",
    "labelAr": "باكالوريا مهنية - خدمات الطعامة",
    "type": "Marocain"
  },
  {
    "code": "3A33700500",
    "labelFr": "Bac Pro -Stylisme Modélisme",
    "labelAr": "باكالوريا مهنية - تصميم الأزياء",
    "type": "Marocain"
  },
  {
    "code": "3A33501200",
    "labelFr": "Bac Pro -Systèmes Electroniques Numériques",
    "labelAr": "باكالوريا مهنية - الأنظمة الإلكترونية الرقمية",
    "type": "Marocain"
  },
  {
    "code": "3A33501400",
    "labelFr": "Bac Pro.-Energies Renouvelables(Systèmes énergie Solaire)",
    "labelAr": "باكالوريا مهنية - الطاقات المتجددة- نظم الطاقة الشمسية",
    "type": "Marocain"
  },
  {
    "code": "3A33600100",
    "labelFr": "Bac Professionnel - Cond. exploitation agricole",
    "labelAr": "باكالوريا مهنية - تدبير ضيعة فلاحية",
    "type": "Marocain"
  },
  {
    "code": "3A33500300",
    "labelFr": "Bac Professionnel - Construction Aéronautique",
    "labelAr": "باكالوريا مهنية - صناعة الطائرات",
    "type": "Marocain"
  },
  {
    "code": "3A33142012",
    "labelFr": "Bac Sciences Agricoles",
    "labelAr": "باكالوريا العلوم الزراعية",
    "type": "Marocain"
  },
  {
    "code": "3A33222010",
    "labelFr": "Bac Sciences Chariaa",
    "labelAr": "باكالوريا العلوم الشرعية",
    "type": "Marocain"
  },
  {
    "code": "3A33334411",
    "labelFr": "Bac Sciences de la gestion Comptable",
    "labelAr": "باكالوريا علوم التدبير المحاسباتي",
    "type": "Marocain"
  },
  {
    "code": "3A33142010",
    "labelFr": "Bac Sciences de la Vie et de la Terre",
    "labelAr": "باكالوريا علوم الحياة و الأرض",
    "type": "Marocain"
  },
  {
    "code": "3A33142210",
    "labelFr": "Bac Sciences de la Vie et de la Terre - Option An",
    "labelAr": "باكالوريا علوم الحياة والأرض –خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33142310",
    "labelFr": "Bac Sciences de la Vie et de la Terre - Option Es",
    "labelAr": "باكالوريا علوم الحياة والأرض –خ. إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33142110",
    "labelFr": "Bac Sciences de la Vie et de la Terre - Option Fr",
    "labelAr": "باكالوريا علوم الحياة والأرض – خ. فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3A33190010",
    "labelFr": "Bac Sciences de la Vie et de la Terre- Option Sport Etude",
    "labelAr": "باكالوريا علوم الحياة و الأرض- خيار رياضة ودراسة",
    "type": "Marocain"
  },
  {
    "code": "3A33334010",
    "labelFr": "Bac Sciences Economiques",
    "labelAr": "باكالوريا علوم الإقتصاد",
    "type": "Marocain"
  },
  {
    "code": "3A33394010",
    "labelFr": "Bac Sciences Economiques- Option Sport Etude",
    "labelAr": "باكالوريا علوم الإقتصاد- خيار رياضة ودراسة",
    "type": "Marocain"
  },
  {
    "code": "3A33352200",
    "labelFr": "Bac Sciences et Technologies Electrique",
    "labelAr": "باكالوريا العلوم و التكنولوجيات الكهربائية",
    "type": "Marocain"
  },
  {
    "code": "3A33352100",
    "labelFr": "Bac Sciences et Technologies Mécanique",
    "labelAr": "باكالوريا العلوم و التكنولوجيات الميكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3A33122011",
    "labelFr": "Bac Sciences Humaines",
    "labelAr": "باكالوريا علوم إنسانية",
    "type": "Marocain"
  },
  {
    "code": "3A33122211",
    "labelFr": "Bac Sciences Humaines - Option Anglais",
    "labelAr": "باكالوريا العلوم الإنسانية – خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33122311",
    "labelFr": "Bac Sciences Humaines - Option Espagnole",
    "labelAr": "باكالوريا العلوم الإنسانية – خ. إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33122111",
    "labelFr": "Bac Sciences Humaines - Option Français",
    "labelAr": "باكالوريا العلوم الإنسانية – خ. فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3A33192011",
    "labelFr": "Bac Sciences Humaines- Option Sport Etude",
    "labelAr": "باكالوريا علوم إنسانية- خيار رياضة ودراسة",
    "type": "Marocain"
  },
  {
    "code": "3A33146010",
    "labelFr": "Bac Sciences Mathématiques A",
    "labelAr": "باكالوريا العلوم الرياضية أ",
    "type": "Marocain"
  },
  {
    "code": "3A33146210",
    "labelFr": "Bac Sciences Mathématiques A - Option Anglais",
    "labelAr": "باكالوريا علوم رياضية أ -خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33146310",
    "labelFr": "Bac Sciences Mathématiques A - Option Espagnole",
    "labelAr": "باكالوريا علوم رياضية أ –خ.إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33146110",
    "labelFr": "Bac Sciences Mathématiques A - Option Français",
    "labelAr": "باكالوريا العلوم الرياضية أ -خ. فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3A33146011",
    "labelFr": "Bac Sciences Mathématiques B",
    "labelAr": "باكالوريا العلوم الرياضية ب",
    "type": "Marocain"
  },
  {
    "code": "3A33146211",
    "labelFr": "Bac Sciences Mathématiques B - Option Anglais",
    "labelAr": "باكالوريا علوم رياضية ب -خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33146311",
    "labelFr": "Bac Sciences Mathématiques B - Option Espagnole",
    "labelAr": "باكالوريا علوم رياضية ب -خ. إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33146111",
    "labelFr": "Bac Sciences Mathématiques B - Option Français",
    "labelAr": "باكالوريا العلوم الرياضية ب - خ.فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3A33142011",
    "labelFr": "Bac Sciences Physiques",
    "labelAr": "باكالوريا العلوم الفزيائية",
    "type": "Marocain"
  },
  {
    "code": "3A33142211",
    "labelFr": "Bac Sciences Physiques - Option Anglais",
    "labelAr": "باكالوريا علوم فيزيائية – خ. إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3A33142311",
    "labelFr": "Bac Sciences Physiques - Option Espagnole",
    "labelAr": "باكالوريا علوم فيزيائية –خ. إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3A33142111",
    "labelFr": "Bac Sciences Physiques - Option Français",
    "labelAr": "باكالوريا العلوم الفيزيائية – خ. فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3F33000027",
    "labelFr": "Bâtiments Et Travaux Publique",
    "labelAr": "شعبة البناء والأشغال العامة",
    "type": "Marocain"
  },
  {
    "code": "3F33000011",
    "labelFr": "Capacité en Droit",
    "labelAr": "الكفاءة في القانون",
    "type": "Marocain"
  },
  {
    "code": "3F33000059",
    "labelFr": "Charia Originelle",
    "labelAr": "الشعبة الشرعية الأصيلة",
    "type": "Marocain"
  },
  {
    "code": "3F33000030",
    "labelFr": "Chimie",
    "labelAr": "الكيمياء",
    "type": "Marocain"
  },
  {
    "code": "3F33000061",
    "labelFr": "Chimie industrielle",
    "labelAr": "الكيمياء الصناعية",
    "type": "Marocain"
  },
  {
    "code": "3F33000032",
    "labelFr": "Comptabilité",
    "labelAr": "شعبة المحاسبة",
    "type": "Marocain"
  },
  {
    "code": "3F33000033",
    "labelFr": "Conception Et Bâtiment",
    "labelAr": "شعبة الابتكار والبناء",
    "type": "Marocain"
  },
  {
    "code": "3F33000019",
    "labelFr": "Construction Mécanique",
    "labelAr": "بناء ميكانيكي",
    "type": "Marocain"
  },
  {
    "code": "3F33000012",
    "labelFr": "Education physique",
    "labelAr": "التربية البدنية",
    "type": "Marocain"
  },
  {
    "code": "3F33000021",
    "labelFr": "Electrochimie",
    "labelAr": "إلكترو كيمياء",
    "type": "Marocain"
  },
  {
    "code": "3F33000024",
    "labelFr": "Electronique",
    "labelAr": "شعبة الاليكترونيك",
    "type": "Marocain"
  },
  {
    "code": "3F33000025",
    "labelFr": "Electrotechnique",
    "labelAr": "التقنكهربائية",
    "type": "Marocain"
  },
  {
    "code": "3F33000034",
    "labelFr": "Enseignement Atique",
    "labelAr": "التعليم العتيق",
    "type": "Marocain"
  },
  {
    "code": "3F33000071",
    "labelFr": "Enseignement originel",
    "labelAr": "التعليم الأصيل",
    "type": "Marocain"
  },
  {
    "code": "3F33000040",
    "labelFr": "Fabrication Mécanique",
    "labelAr": "الصناعة الميكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3F33000066",
    "labelFr": "Filière Physique Chimie",
    "labelAr": "مسلك العلـوم الفيزيائية",
    "type": "Marocain"
  },
  {
    "code": "3F33000067",
    "labelFr": "Filière Sciences Agronomiques",
    "labelAr": "مسلك العلوم الزراعية",
    "type": "Marocain"
  },
  {
    "code": "3F33000053",
    "labelFr": "Fonderie",
    "labelAr": "شعبة السباكة",
    "type": "Marocain"
  },
  {
    "code": "3F33000026",
    "labelFr": "Froid et Climatisation",
    "labelAr": "شعبة التبريد وتكييف الهواء",
    "type": "Marocain"
  },
  {
    "code": "3F33000057",
    "labelFr": "Génie Chimique",
    "labelAr": "فرع الهندسة الكيميائية",
    "type": "Marocain"
  },
  {
    "code": "3F33000013",
    "labelFr": "Génie Civil",
    "labelAr": "الهندسة المدنية",
    "type": "Marocain"
  },
  {
    "code": "3F33000045",
    "labelFr": "Génie Economique. Et Organique. T.C",
    "labelAr": "فرع هندسة الاقتصاد والتسيير",
    "type": "Marocain"
  },
  {
    "code": "3F33000020",
    "labelFr": "Génie Industriel",
    "labelAr": "الهندسة الصناعية",
    "type": "Marocain"
  },
  {
    "code": "3F33000014",
    "labelFr": "Génie Mécanique",
    "labelAr": "فرع الهندسة الميكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3F33000038",
    "labelFr": "Génie Mécanique T.C",
    "labelAr": "فرع الهندسة الميكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3F33000015",
    "labelFr": "Informatique",
    "labelAr": "الإعلاميات",
    "type": "Marocain"
  },
  {
    "code": "3F33000035",
    "labelFr": "Lettres Charia Originelle. T.C",
    "labelAr": "شعبة الآداب الشريعة الأصيلة",
    "type": "Marocain"
  },
  {
    "code": "3F33000060",
    "labelFr": "Lettres Modernes",
    "labelAr": "شعبة الآداب الحديثة",
    "type": "Marocain"
  },
  {
    "code": "3F33000003",
    "labelFr": "Lettres Modernes Arabisées",
    "labelAr": "الآداب العصرية معربة",
    "type": "Marocain"
  },
  {
    "code": "3F33000050",
    "labelFr": "Lettres Modernes Spécialité Allemand",
    "labelAr": "شعبة الآداب العصرية تخصص اللغة الألمانية",
    "type": "Marocain"
  },
  {
    "code": "3F33000048",
    "labelFr": "Lettres Modernes Spécialité Anglais",
    "labelAr": "شعبة الآداب العصرية تخصص اللغة الإنجليزبة",
    "type": "Marocain"
  },
  {
    "code": "3F33000049",
    "labelFr": "Lettres Modernes Spécialité Espagnole",
    "labelAr": "شعبة الآداب العصرية تخصص اللغة الإسبانية",
    "type": "Marocain"
  },
  {
    "code": "3F33000047",
    "labelFr": "Lettres Modernes Spécialité Français",
    "labelAr": "شعبة الآداب العصرية تخصص اللغة الفرنسية",
    "type": "Marocain"
  },
  {
    "code": "3F33000036",
    "labelFr": "Lettres Originelles",
    "labelAr": "شعبة الآداب الأصلية",
    "type": "Marocain"
  },
  {
    "code": "3F33000041",
    "labelFr": "Lettres Spécialité Langue",
    "labelAr": "شعبة الآداب تخصص لغات",
    "type": "Marocain"
  },
  {
    "code": "3F33000042",
    "labelFr": "Lettres T.C",
    "labelAr": "فرع الآداب",
    "type": "Marocain"
  },
  {
    "code": "3F33000073",
    "labelFr": "Logistique & transport",
    "labelAr": "اللجستيك والنقل",
    "type": "Marocain"
  },
  {
    "code": "3F33000076",
    "labelFr": "Mathématique-Technique",
    "labelAr": "شعبة الرياضيات والتقنية",
    "type": "Marocain"
  },
  {
    "code": "3F33000022",
    "labelFr": "Mécanique Automobile",
    "labelAr": "شعبة مكانيك السيارات",
    "type": "Marocain"
  },
  {
    "code": "3F33000070",
    "labelFr": "Mécanique ingénierie",
    "labelAr": "الهندسة المكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3F33000023",
    "labelFr": "Micromécanique",
    "labelAr": "شعبة الميكروميكانيك",
    "type": "Marocain"
  },
  {
    "code": "3F33000072",
    "labelFr": "PROF. Industrie Mécanique",
    "labelAr": "مهني - الصناعة المكانيكية",
    "type": "Marocain"
  },
  {
    "code": "3F33000074",
    "labelFr": "Sc.Physiques - Option Français",
    "labelAr": "علوم الفيزياء - فرنسي",
    "type": "Marocain"
  },
  {
    "code": "3F33000017",
    "labelFr": "Sciences de la Nature",
    "labelAr": "العلوم الطبيعية",
    "type": "Marocain"
  },
  {
    "code": "3F33000009",
    "labelFr": "Sciences Economiques Nouvelles",
    "labelAr": "شعبة العلوم الاقتصادية الجديدة",
    "type": "Marocain"
  },
  {
    "code": "3F33000039",
    "labelFr": "Sciences Et Techniques",
    "labelAr": "شعبة العلوم والتقنيات",
    "type": "Marocain"
  },
  {
    "code": "3F33000008",
    "labelFr": "Sciences Expérimentales Arabisées",
    "labelAr": "العلوم التجريبية معربة",
    "type": "Marocain"
  },
  {
    "code": "3F33000054",
    "labelFr": "Sciences Expérimentales Bilingues",
    "labelAr": "العلوم التجريبية مزدوجة",
    "type": "Marocain"
  },
  {
    "code": "3F33000037",
    "labelFr": "Sciences Expérimentales Originelles",
    "labelAr": "شعبة العلوم التجريبية الأصيلة",
    "type": "Marocain"
  },
  {
    "code": "3F33000055",
    "labelFr": "Sciences Expérimentales Spécialité Allemand",
    "labelAr": "العلوم التجريبية لغة ألمانية",
    "type": "Marocain"
  },
  {
    "code": "3F33000056",
    "labelFr": "Sciences Expérimentales Spécialité Anglais",
    "labelAr": "العلوم التجريبية لغة إنجليزية",
    "type": "Marocain"
  },
  {
    "code": "3F33000058",
    "labelFr": "Sciences Expérimentales Spécialité Espagnole",
    "labelAr": "العلوم التجريبية لغة إسبانية",
    "type": "Marocain"
  },
  {
    "code": "3F33000051",
    "labelFr": "Sciences Expérimentales Spécialité Français",
    "labelAr": "العلوم التجريبية لغة فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3F33000052",
    "labelFr": "Sciences Mathématiques Spécialité Français",
    "labelAr": "العلوم الرياضية لغة فرنسية",
    "type": "Marocain"
  },
  {
    "code": "3F33000046",
    "labelFr": "Sciences Mathématiques Technique",
    "labelAr": "فرع الرياضيات",
    "type": "Marocain"
  },
  {
    "code": "3F33000031",
    "labelFr": "Secrétariat",
    "labelAr": "شعبة السكرتارية",
    "type": "Marocain"
  },
  {
    "code": "3F33000062",
    "labelFr": "Série Lettres Et Sciences Humaines",
    "labelAr": "شعبة الآداب والعلوم الإنسانية",
    "type": "Marocain"
  },
  {
    "code": "3F33000065",
    "labelFr": "Série Sciences Economiques Et Gestion",
    "labelAr": "شعبة العلوم الاقتصادية و التدبير",
    "type": "Marocain"
  },
  {
    "code": "3F33000063",
    "labelFr": "Série Sciences Expérimentales",
    "labelAr": "شعبة العلوم التجريبية",
    "type": "Marocain"
  },
  {
    "code": "3F33000064",
    "labelFr": "Série Sciences Mathématiques",
    "labelAr": "شعبة العلوم الرياضية",
    "type": "Marocain"
  },
  {
    "code": "3F33000043",
    "labelFr": "Technique D'organisation Administrative",
    "labelAr": "شعبة تقنيات التسيير الإداري",
    "type": "Marocain"
  },
  {
    "code": "3F33000044",
    "labelFr": "Technique D'organisation Comptable",
    "labelAr": "شعبة تقنيات التسيير المحاسباتي",
    "type": "Marocain"
  },
  {
    "code": "3F33000068",
    "labelFr": "Techniques comerciales",
    "labelAr": "تقنيات التجارة",
    "type": "Marocain"
  },
  {
    "code": "3F33000069",
    "labelFr": "Techniques Industrielles",
    "labelAr": "تقنيات الصناعة",
    "type": "Marocain"
  },
  {
    "code": "3F33000016",
    "labelFr": "Techniques Quantitatives de Gestion",
    "labelAr": "تقنيات التذبير",
    "type": "Marocain"
  },
  {
    "code": "3A31650000",
    "labelFr": "Tronc commun Professionnel Agricole",
    "labelAr": "جدع مشترك مهني فلاحي",
    "type": "Marocain"
  },
  {
    "code": "3A31500000",
    "labelFr": "Tronc commun Professionnel Industiel",
    "labelAr": "جدع مشترك مهني صناعي",
    "type": "Marocain"
  },
  {
    "code": "E10",
    "labelFr": "Economie Bac Pro",
    "labelAr": "Economie Bac Pro",
    "type": "Etranger"
  },
  {
    "code": "E3",
    "labelFr": "Economique",
    "labelAr": "Economique",
    "type": "Etranger"
  },
  {
    "code": "E8",
    "labelFr": "Enseignement Originel",
    "labelAr": "Enseignement Originel",
    "type": "Etranger"
  },
  {
    "code": "E2",
    "labelFr": "Lettres",
    "labelAr": "Lettres",
    "type": "Etranger"
  },
  {
    "code": "E7",
    "labelFr": "Lettres Sciences Humaines",
    "labelAr": "Lettres Sciences Humaines",
    "type": "Etranger"
  },
  {
    "code": "E5",
    "labelFr": "Professionnel",
    "labelAr": "Professionnel",
    "type": "Etranger"
  },
  {
    "code": "E15",
    "labelFr": "Professionnel Secteur Secondaire",
    "labelAr": "Professionnel Secteur Secondaire",
    "type": "Etranger"
  },
  {
    "code": "E1",
    "labelFr": "Sciences",
    "labelAr": "Sciences",
    "type": "Etranger"
  },
  {
    "code": "E12",
    "labelFr": "Sciences Agricoles",
    "labelAr": "Sciences Agricoles",
    "type": "Etranger"
  },
  {
    "code": "E11",
    "labelFr": "Sciences de la Vie de la Terre",
    "labelAr": "Sciences de la Vie de la Terre",
    "type": "Etranger"
  },
  {
    "code": "E14",
    "labelFr": "Sciences Mathématiques",
    "labelAr": "Sciences Mathématiques",
    "type": "Etranger"
  },
  {
    "code": "E13",
    "labelFr": "Sciences Physiques",
    "labelAr": "Sciences Physiques",
    "type": "Etranger"
  },
  {
    "code": "E4",
    "labelFr": "Technique",
    "labelAr": "Technique",
    "type": "Etranger"
  }
];

/** Filières UIB accréditées par le Ministère (69 accréditations) */
export const FILIERES_ACCREDITEES_MINISTERE: ReadonlyArray<FiliereAccrediteeMinistere> = [
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "303358P",
    "filiere": "Cybersécurité",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "304757C",
    "filiere": "Maintenance et Génie Biomédical",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "305021T",
    "filiere": "Informatique décisionnelle et e-santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "305327D",
    "filiere": "Entreprenariat et Management Technologique",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "305783O",
    "filiere": "Méthodes Informatiques Appliquées à la Gestion des Entreprises",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "307570D",
    "filiere": "Sciences de Gestion en Milieu Hospitalier et Industrie Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "307932T",
    "filiere": "Infirmier Polyvalent",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "310002W",
    "filiere": "Classes Préparatoires Intégrées",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "310525C",
    "filiere": "Génie Industriel et Logistique Hospitalière",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "311582W",
    "filiere": "Ingénierie et fabrication des dispositifs médicaux",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "314339T",
    "filiere": "Qualité, Hygiène, Sécurité, Environnement (QHSE)",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "314726B",
    "filiere": "Licence Professionnelle en Laboratoire de Biologie Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "315375Y",
    "filiere": "Classes Préparatoires",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Ancien Diplôme d'ingénieur d'état",
    "codeFiliere": "316653O",
    "filiere": "Génie Digital et Intélligence Artificielle en santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "317327I",
    "filiere": "Génie Digital et Intelligence Artificielle en santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Doctorat",
    "codeFiliere": "324451X",
    "filiere": "Sciences de la Santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "324669P",
    "filiere": "Ingénierie en Cybersécurité",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "325571Z",
    "filiere": "Sciences et Technologies Pharmaceutiques et Biomédicales",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "326870X",
    "filiere": "Génie Informatique: Systèmes d'Information",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "329239L",
    "filiere": "Génie Informatique: Cybersécurité et Cyberdéfense",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "333941A",
    "filiere": "Dispositifs Médicaux et Affaires Réglementaires",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "335698H",
    "filiere": "Management et Marketing Digital du Sport et Santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "337167C",
    "filiere": "Sécurité Sanitaire des Aliments, Qualité et Santé Globale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "337824X",
    "filiere": "Sciences et Ingénierie de l’eau, de l’Agriculture de Précision et de l’Environnement",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "338161L",
    "filiere": "Transformation digitale et intelligence artificielle",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "344684H",
    "filiere": "Infirmier Polyvalent",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "346322H",
    "filiere": "Maintenance Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "346468C",
    "filiere": "Gestion Digitale Intégrée Du Littoral Et Valorisation Halieutique",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "346873O",
    "filiere": "Dispositifs Médicaux et affaires Réglementaires",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "347616P",
    "filiere": "Intelligence Artificielle et Sciences de Données",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "350168U",
    "filiere": "Génie Biomédical",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Ancien Diplôme d'ingénieur d'état",
    "codeFiliere": "350572M",
    "filiere": "Génie Biomédical",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "351586I",
    "filiere": "Génie Digital et Intelligence Artificielle en santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "352326B",
    "filiere": "Infirmerie en Anesthésie et Réanimation",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "353964J",
    "filiere": "Infirmier Instrumentiste du Bloc Opératoire",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "355356O",
    "filiere": "SMART Energies Renouvelables",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "356348Y",
    "filiere": "Métiers subaquatique et plongée sous marine",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "356348Y_4769457",
    "filiere": "Métiers subaquatique et plongée sous marine : Plongeur inspecteur",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "356348Y_4769458",
    "filiere": "Métiers subaquatique et plongée sous marine : Travaux public, ouvrages",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Doctorat",
    "codeFiliere": "362270M",
    "filiere": "Sciences de l’Ingénieur",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "362755V",
    "filiere": "Maintenance et Génie Biomédical",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "362989E",
    "filiere": "Classes préparatoires",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "363879Y",
    "filiere": "Maintenance Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "366603Y",
    "filiere": "Génie de l'Eau, de l'Assainissement et des Aménagements Hydroagricoles",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "366902G",
    "filiere": "Classes Préparatoires intégré",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "368198B",
    "filiere": "Management et Business International du Sport",
    "dureeAnnees": 3,
    "anneeAccreditation": 2025
  },
  {
    "etablissement": "Faculté des Métiers de la Santé – Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "368322U",
    "filiere": "Infirmerie en Anesthésie et Réanimation",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "368558Q",
    "filiere": "Génie Digitale des Systèmes Energétiques",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Faculté des Métiers de la Santé – Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "370010A",
    "filiere": "Infirmier Polyvalent",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Doctorat",
    "codeFiliere": "370427H",
    "filiere": "Management Appliqué à la Santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "370485N",
    "filiere": "Sciences de Gestion en Milieu Hospitalier et Industrie Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "371362C",
    "filiere": "Infirmier du Bloc Opératoire",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "371655Z",
    "filiere": "Informatique décisionnelle et e-santé",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "372979C",
    "filiere": "Infirmerie en Anesthésie et Réanimation",
    "dureeAnnees": 3,
    "anneeAccreditation": 2023
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "374527D",
    "filiere": "Ingénierie et management des systèmes Industriels",
    "dureeAnnees": 2,
    "anneeAccreditation": 2025
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "374527D_8516570",
    "filiere": "Management de la Production, de la maintenance et des méthodes industrielles",
    "dureeAnnees": 2,
    "anneeAccreditation": 2025
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "374527D_8516571",
    "filiere": "Management de la qualite, sécurité et environnement",
    "dureeAnnees": 2,
    "anneeAccreditation": 2025
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "378489N",
    "filiere": "Entreprenariat et Management Technologique",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "381014H",
    "filiere": "Génie Industriel et Logistique Hospitalière",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "381924G",
    "filiere": "Génie Industriel des Industries Cosmétiques et Pharmaceutiques",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "382222N",
    "filiere": "Génie Biomédical",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Faculté des Métiers de la Santé – Essaouira",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "384474L",
    "filiere": "Techniques de Laboratoire de Biologie Médicale",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "2 ans après un diplôme \"Bac+3ans\"",
    "codeFiliere": "388653S",
    "filiere": "Systèmes d’information en Contrôle, Audit et Finance",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "389942Q",
    "filiere": "Génie de l’Eau et de l’Environnement",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure en Génie Biomédical et des Techniques de Santé Essaouira",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "390990N",
    "filiere": "Classes préparatoires au cycle d'ingénieur",
    "dureeAnnees": 2,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure de Génie Biomédical et des Techniques de Santé -SUPTECH SANTE",
    "diplome": "5 ans après Baccalauréat en Ingénierie",
    "codeFiliere": "392673I",
    "filiere": "Génie Biotechnologie",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  },
  {
    "etablissement": "Ecole Supérieure des Sciences Informatiques et des Technologies Digitales -Mohammedia",
    "diplome": "2 années Préparatoires en Ingénierie",
    "codeFiliere": "395084X",
    "filiere": "Classes Préparatoires Intégrées",
    "dureeAnnees": 2,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "395586A",
    "filiere": "Génie plasturgie : Revalorisation & recyclage",
    "dureeAnnees": 3,
    "anneeAccreditation": 2026
  },
  {
    "etablissement": "Ecole Supérieure des Technologies de l’Eau, de l’Energie et de développement Durable Privé",
    "diplome": "Bac + 3 ans",
    "codeFiliere": "398915Q",
    "filiere": "Génie de l'Assainissement et Des Systèmes Intelligents de Traitement des Eaux",
    "dureeAnnees": 3,
    "anneeAccreditation": 2024
  }
];
