// Données détaillées des formations extraites de suptech-sante.ma
// Chaque clé correspond au code de la formation dans formations.ts

export interface FormationDetails {
  objectifs: string;
  prerequis: string[];
  debouches: string[];
  programme: {
    semestres: {
      nom: string;
      modules: string[];
    }[];
  };
  frais: {
    inscription: string;
    scolarite: string;
  };
}

export const formationDetailsMap: Record<string, FormationDetails> = {

  // ===== CYCLE INGÉNIEUR : GÉNIE BIOMÉDICAL =====
  'ING-GBM': {
    objectifs: "Vous êtes attirés par les innovations technologiques et médicales ? Explorez une carrière captivante au carrefour de l'ingénierie, de la santé et de la technologie biomédicale ! Une formation polyvalente qui combine des compétences en ingénierie, en biologie et en technologie médicale, ouvrant la porte à de nombreuses opportunités professionnelles dans les secteurs hospitaliers, de recherche et industriels.",
    prerequis: [
      "Bac + 2 scientifiques dans l'une des spécialités suivantes : Physique, Mathématiques, Electronique, Informatique, Mécanique, Electrique, SVT.",
      "Être admis au Concours National Commun (CNC).",
      "Accès parallèle : Être titulaire d'un DUT ou d'un Diplôme d'Etudes Universitaires générales (DEUG) en Sciences."
    ],
    debouches: [
      "Ingénieur biomédical hospitalier, en établissement de soins public ou privé",
      "Ingénieur technico-commercial",
      "Ingénieur études, recherche et développement dans le domaine des dispositifs médicaux",
      "Ingénieur qualité, affaires technico-réglementaires du dispositif médical",
      "Ingénieur maintenance appareillage médical",
      "Ingénieur dans le domaine de l'électronique et de l'instrumentation",
      "Ingénieur conseil"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Langue et communication 1", "Biologie pour l'ingénieur", "Mathématique et langage C", "Anatomie fonctionnelle pour l'ingénieur", "Mécanique fondamentale - Mécanique des fluides", "Electronique analogique – numérique", "Réseaux - Génie Logiciel"]
        },
        {
          nom: "Semestre 2",
          modules: ["Statistique et recherche opérationnelle", "Droit Gestion de l'entreprise et Marché Public", "Langue et communication 2", "Physiologie humaine et physiopathologie", "Traitement de signal - Radioactivité", "Programmation orientée Objet C++ / Bases de données", "Art Et Culture"]
        },
        {
          nom: "Semestre 3",
          modules: ["Traitement d'images médicales", "Gestion de la Maintenance", "Technique de l'Intelligence Artificielle", "Exploration fonctionnelle et endoscopie", "Stérilisation, Bloc, Réanimation Anesthésie, Hygiène", "Développement web", "Langues et communication 3"]
        },
        {
          nom: "Semestre 4",
          modules: ["Métrologie, Capteurs et instrumentation", "Langues et communication 4", "Gestions des projets et des entreprises", "Projet de filière", "Médecine Nucléaire et oncologie", "Electrotechnique", "Système de Management des risques, risques radioactifs et radioprotection"]
        },
        {
          nom: "Semestre 5",
          modules: ["Biomatériaux, prothèses et biocompatibilités", "Architectures hospitalière et contraintes d'installation", "Laboratoire d'analyse médicale Suppléance fonctionnelle et thérapie", "Ethique en ingénierie biomédicale et veille technologique", "Langue et communication 5", "Compétences Personnelles et de vie", "Robotique médicale"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "42 000 DHS / an"
    }
  },

  // ===== CYCLE INGÉNIEUR : GÉNIE DIGITAL ET IA EN SANTÉ =====
  'ING-DIAS': {
    objectifs: "Explorez une carrière captivante au carrefour de l'ingénierie, de la santé et de l'intelligence artificielle ! Une formation polyvalente qui combine des compétences en ingénierie, en biologie et en technologie médicale, ouvrant la porte à de nombreuses opportunités professionnelles dans les secteurs hospitaliers, de recherche et industriels.",
    prerequis: [
      "Bac + 2 scientifiques dans l'une des spécialités suivantes : Physique, Mathématiques, Electronique, Informatique, Mécanique, Electrique, SVT.",
      "Être admis au Concours National Commun (CNC).",
      "Accès parallèle : Être titulaire d'un DUT ou d'un Diplôme d'Etudes Universitaires générales (DEUG) en Sciences."
    ],
    debouches: [
      "Services des systèmes d'informations hospitalières ou cliniques",
      "Départements biomédicaux et pôles de télémédecine",
      "Industrie pharmaceutique, cosmétique, agro-alimentaire",
      "Services de réseaux, de data management et des systèmes d'information",
      "Poursuite d'études au cycle doctoral",
      "Recrutement au ministère de la Santé à travers les concours de l'État"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Biologie Cellulaire pour l'ingénieur", "Mathématique et langage C", "Anatomie pour l'ingénieur", "Mécanique fondamentale et mécanique des fluides", "Electronique Analogique / Numérique", "Réseaux / Génie Logiciel", "Langue et communication 1"]
        },
        {
          nom: "Semestre 2",
          modules: ["Langue et communication 2", "Art et culture", "Physiologie humaine et physiopathologie", "Informatique 2 : POO C++ et Bases de données", "Statistique et recherche opérationnelle", "Traitement de signal / Radiologie Médicale", "Droit / Gestion de l'entreprise et Marché Public"]
        },
        {
          nom: "Semestre 3",
          modules: ["Traitement d'Images médicales", "Data Mining, Techniques et applications médicales", "Techniques de l'Intelligence Artificielle", "Bases de Données Avancée", "Machine Learning", "Développement WEB", "Langue et communication 3"]
        },
        {
          nom: "Semestre 4",
          modules: ["BioInformatique", "Gestions des projets et des entreprises", "PFA et Innovation Digital", "Médecine Nucléaire et Oncologie", "Cloud Computing", "Langue et communication 4", "IoT et santé Digital"]
        },
        {
          nom: "Semestre 5",
          modules: ["Data Warehouse et BI / Big Data", "Langue et communication 5", "Compétences Personnelles et de vie", "Robotique médicale", "Deep Learning pour la santé / Cryptographie pour la protection de l'information Médicale", "Ethique en ingénierie biomédicale et veille technologique", "Virtualisation Informatique"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "42 000 DHS / an"
    }
  },

  // ===== CYCLE INGÉNIEUR : INGÉNIERIE BIOTECHNOLOGIE =====
  'ING-BIO': {
    objectifs: "Formation d'ingénieurs en biotechnologie appliquée à la santé, l'industrie pharmaceutique et l'agroalimentaire. Une approche pluridisciplinaire combinant biologie moléculaire, génie des procédés et management de l'innovation pour répondre aux défis du secteur biotechnologique.",
    prerequis: [
      "Bac + 2 scientifiques dans l'une des spécialités suivantes : Physique, Mathématiques, SVT, Chimie.",
      "Être admis au Concours National Commun (CNC).",
      "Accès parallèle : Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Ingénieur en biotechnologie dans l'industrie pharmaceutique",
      "Ingénieur procédés en agroalimentaire",
      "Chercheur en biologie moléculaire",
      "Responsable qualité en industrie cosmétique",
      "Chef de projet R&D en biotechnologie",
      "Consultant en technologies du vivant"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Biochimie structurale", "Microbiologie générale", "Chimie organique et analytique", "Mathématiques pour ingénieur", "Langue et communication 1", "Biologie cellulaire et moléculaire", "Physique pour biotechnologie"]
        },
        {
          nom: "Semestre 2",
          modules: ["Génie des procédés", "Enzymologie et cinétique enzymatique", "Statistiques et bio-informatique", "Biologie moléculaire avancée", "Langue et communication 2", "Droit et gestion d'entreprise", "Culture et art"]
        },
        {
          nom: "Semestre 3",
          modules: ["Génie génétique", "Fermentation et bioréacteurs", "Immunologie appliquée", "Pharmacologie et toxicologie", "Technologies de séparation et purification", "Développement durable", "Langue et communication 3"]
        },
        {
          nom: "Semestre 4",
          modules: ["Biotechnologie pharmaceutique", "Contrôle qualité et assurance qualité", "Bioproduction industrielle", "Projet de filière", "Management de l'innovation", "Langue et communication 4", "Réglementation et brevets"]
        },
        {
          nom: "Semestre 5",
          modules: ["Biotechnologie médicale avancée", "Thérapie génique et cellulaire", "Nanotechnologies en santé", "Éthique et bioéthique", "Langue et communication 5", "Compétences personnelles et de vie", "Projet de fin d'études"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "42 000 DHS / an"
    }
  },

  // ===== LICENCE : MAINTENANCE MÉDICALE =====
  'LIC-MM': {
    objectifs: "Vous êtes intéressé par la gestion et la maintenance des équipements biomédicaux utilisés dans les établissements de santé ? Rejoignez notre programme de Licence Maintenance et Génie Biomédical pour acquérir les compétences nécessaires pour exceller dans ce domaine en constante évolution.",
    prerequis: [
      "Bac scientifique dans l'une des spécialités suivantes : Physique, Mathématiques, Electronique, Informatique, Mécanique, Electrique, SVT.",
      "Accès parallèle : Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Technicien biomédical : maintenance et réparation des équipements biomédicaux",
      "Ingénieur biomédical : conception, développement et test des équipements",
      "Responsable de la maintenance des équipements biomédicaux",
      "Technico-commercial en équipements biomédicaux",
      "Chef de projet en maintenance des équipements biomédicaux",
      "Chargé de recherche et développement",
      "Consultant en biomédical",
      "Gestionnaire des équipements médicaux",
      "Responsable de la sécurité des dispositifs médicaux"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Introduction à la maintenance biomédicale et réglementation", "Gestion de production", "Électronique et instrumentation biomédicale", "Biologie et physiologie humaine", "Informatique I", "Méthodologie de travail universitaire", "Langues Etrangères (Anglais/Français)", "Gestion Hospitalière et marchés publics"]
        },
        {
          nom: "Semestre 2",
          modules: ["Gestion de la maintenance", "Imagerie médicale", "Gestion des équipements biomédicaux", "Statistiques appliquées à la maintenance biomédicale", "Langues Etrangères (Anglais/Français)", "Culture digitale", "Informatique II"]
        },
        {
          nom: "Semestre 3",
          modules: ["L'ingénierie de Projet", "Langues Etrangères (Anglais/Français)", "Technologie médicale et biomatériaux", "Gestion de la qualité en milieu biomédical", "Laboratoire d'analyse Médicale", "Automatique et régulation biomédicale", "Culture and art skills", "CAO-DAO", "EPS", "Algorithmique et Programmation"]
        },
        {
          nom: "Semestre 4",
          modules: ["Langues Etrangères (Anglais/Français)", "Maintenance et gestion des équipements lourds", "Équipements Médicaux I", "Développement personnel", "Technologie Biomédicale", "Exigences Réglementaires en Génie Biomédical", "Radiologie Médical (IRM, ULS, RX)"]
        },
        {
          nom: "Semestre 5",
          modules: ["Maintenance des équipements de diagnostic et de laboratoire", "Équipements médicaux II", "Digital Skills II : Excel avancé", "Gestion des risques en milieu biomédical", "Langues Etrangères (Anglais/Français)", "Informatique II", "Robotique Médicale"]
        },
        {
          nom: "Semestre 6",
          modules: ["Maintenance des équipements de radiothérapie", "Droit, Civisme et Citoyenneté", "Biomécanique et modélisation en milieu biomédical", "Gestion de projet en milieu biomédical", "Langues Etrangères (Anglais/Français)", "Exploration fonctionnelle et endoscopie"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : INFIRMIER POLYVALENT =====
  'LIC-IP': {
    objectifs: "Formation aux soins infirmiers polyvalents, ancrée dans les pratiques cliniques modernes. Préparez-vous à exercer dans différents contextes de soins : hospitalier, ambulatoire, communautaire. Un programme alliant théorie et stages pratiques pour des professionnels de santé compétents et humains.",
    prerequis: [
      "Bac scientifique ou technique dans l'une des spécialités suivantes : SVT, Physique, Chimie.",
      "Concours d'admission : épreuve écrite et entretien de motivation."
    ],
    debouches: [
      "Infirmier polyvalent en établissement de santé public ou privé",
      "Infirmier en soins intensifs et réanimation",
      "Infirmier en bloc opératoire",
      "Infirmier libéral",
      "Cadre de santé",
      "Coordinateur de soins",
      "Infirmier en santé communautaire"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Anatomie et physiologie humaine", "Fondamentaux des soins infirmiers", "Pharmacologie générale", "Hygiène et prévention des infections", "Communication et relation d'aide", "Langues étrangères", "Méthodologie de travail"]
        },
        {
          nom: "Semestre 2",
          modules: ["Soins infirmiers en médecine", "Pathologie médicale", "Nutrition et diététique", "Psychologie de la santé", "Langues étrangères", "Informatique médicale", "Stage clinique I"]
        },
        {
          nom: "Semestre 3",
          modules: ["Soins infirmiers en chirurgie", "Pathologie chirurgicale", "Urgences et premiers secours", "Éducation thérapeutique du patient", "Langues étrangères", "Éthique et déontologie", "Stage clinique II"]
        },
        {
          nom: "Semestre 4",
          modules: ["Soins infirmiers en pédiatrie", "Soins infirmiers en gynécologie-obstétrique", "Santé mentale et psychiatrie", "Gestion des services de santé", "Langues étrangères", "Développement personnel", "Stage clinique III"]
        },
        {
          nom: "Semestre 5",
          modules: ["Soins palliatifs", "Réanimation et soins intensifs", "Recherche en sciences infirmières", "Management et leadership en santé", "Langues étrangères", "Droit de la santé", "Stage clinique IV"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Séminaire professionnel"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== MASTER : DISPOSITIFS MÉDICAUX ET AFFAIRES RÉGLEMENTAIRES =====
  'MST-DM': {
    objectifs: "Vous avez un BAC+3 et vous êtes intéressé par le secteur hospitalier ? Rejoignez notre programme de Master en Dispositifs Médicaux et Affaires Réglementaires pour acquérir les compétences nécessaires pour exceller dans un domaine en pleine croissance de l'industrie de la santé.",
    prerequis: [
      "Licence professionnelle.",
      "Licence des études fondamentales.",
      "Tout diplôme équivalent (Bac+3 ou Bac+4).",
      "Licence en profession infirmière et techniques de santé.",
      "Ancien Licence en sciences et techniques.",
      "Licence (parcours d'excellence)."
    ],
    debouches: [
      "Spécialiste biomédical hospitalier, en établissement de soins public ou privé",
      "Technico-commercial en dispositifs médicaux",
      "Spécialiste qualité, affaires technico-réglementaires du dispositif médical",
      "Spécialiste maintenance appareillage médical",
      "Spécialiste dans le domaine de l'électronique et de l'instrumentation",
      "Consultant en affaires réglementaires",
      "Accès au concours ministériel",
      "Accès au cycle doctoral pour une carrière de recherche"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Contrôle Qualité et Méthodologie de résolution de problème", "Système National de Santé", "Management des risques dans le domaine Biomédicale", "Informatique 1", "Langues étrangères", "Sciences Biologiques", "Soft Skills"]
        },
        {
          nom: "Semestre 2",
          modules: ["Technologie Biomédicale du bloc opératoire", "Langues étrangères", "Culture digitale", "Imagerie Médicale et Radiothérapie", "L'Ingénierie de Projet", "Démarche Qualité en domaine biomédicale", "Gestion Hospitalière et Marché Public"]
        },
        {
          nom: "Semestre 3",
          modules: ["Cycle de Vie d'un dispositif médical", "Langues Étrangères (Français/Anglais)", "Matériovigilance et traçabilité", "Environnement Réglementaire International", "Exigences Réglementaires Nationales", "Culture and Art skills", "Mise sur le marché des dispositifs médicaux et Moyens de contrôle"]
        },
        {
          nom: "Semestre 4",
          modules: ["Compétences professionnelles", "Projet de fin d'études (Equivalent à 6 modules disciplinaires)"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "32 000 DHS / an"
    }
  },

  // ===== MASTER : MAINTENANCE ET GÉNIE BIOMÉDICAL =====
  'MST-GBM': {
    objectifs: "Vous avez un BAC+3 et vous êtes intéressé par le secteur de la santé ? Notre Master en Maintenance et Génie Biomédical a pour objectif de former des ingénieurs spécialistes des matériels et équipements de haute technologie destinés au secteur hospitalier, aux établissements de soins et aux professionnels de la santé.",
    prerequis: [
      "Licence des études fondamentales.",
      "Tout diplôme équivalent (Bac+3 professionnel ou fondamental, Bac+4).",
      "Licence professionnelle.",
      "Licence en profession infirmière et techniques de santé.",
      "Diplôme du Cycle Normal de l'Institut Supérieur des Etudes Maritimes.",
      "Ancien Licence en sciences et techniques.",
      "Licence (parcours d'excellence)."
    ],
    debouches: [
      "Spécialiste biomédical hospitalier, en établissement de soins public ou privé",
      "Technicien en maintenance biomédicale dans les hôpitaux et cliniques",
      "Ingénieur biomédical dans les entreprises de maintenance biomédicale",
      "Gestionnaire des technologies de l'information en santé",
      "Consultant en gestion de la maintenance biomédicale",
      "Spécialiste qualité, affaires technico-réglementaires du dispositif médical",
      "Spécialiste maintenance appareillage médical",
      "Technico-commercial dans le secteur de la santé",
      "Accès au concours ministériel",
      "Accès au cycle doctoral"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Soft Skills", "Langues étrangères", "Sciences Biologiques", "Statistiques et Recherche Opérationnelle", "Electronique Analogique", "Radiologie Médical (IRM, ULS, RX)", "Informatique 1"]
        },
        {
          nom: "Semestre 2",
          modules: ["Langues étrangères", "Culture digitale", "Acquisition et traitement des signaux biomédicaux", "Technologie Biomédicale", "Gestion de la maintenance / Qualité", "Gestion Hospitalière et Marchés Publics", "Informatique 2"]
        },
        {
          nom: "Semestre 3",
          modules: ["Laboratoire d'analyse Médicale et Traitement d'images", "Exploration fonctionnelle et endoscopie", "Exigences Réglementaires en Génie Biomédical", "Robotique Médicale", "L'ingénierie de Projet", "Culture and Art skills", "Langues Étrangères (Français/Anglais)"]
        },
        {
          nom: "Semestre 4",
          modules: ["Employment Skills", "Projet de fin d'études (Equivalent à 6 modules disciplinaires)"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "32 000 DHS / an"
    }
  },

  // ===== MASTER : ENTREPRENEURIAT ET MANAGEMENT TECHNOLOGIQUE =====
  'MST-EMT': {
    objectifs: "Vous avez un BAC+3 et vous êtes intéressé par l'Entrepreneuriat ? Notre Master en Entrepreneuriat et Management Technologique offre une opportunité unique aux étudiants passionnés par l'entrepreneuriat et l'innovation technologique de développer les compétences nécessaires pour devenir un manager ouvert, opérationnel, conscient des évolutions sociétales et environnementales.",
    prerequis: [
      "Licence professionnelle.",
      "Licence des études fondamentales.",
      "Tout diplôme équivalent (Bac+3 ou Bac+4).",
      "Licence en profession infirmière et techniques de santé.",
      "Ancien Licence en sciences et techniques.",
      "Licence (parcours d'excellence).",
      "Licence ISCAE.",
      "Licence en éducation."
    ],
    debouches: [
      "Fondateur ou co-fondateur de start-up",
      "Chef de produit ou chef de projet dans une entreprise technologique",
      "Intrapreneur au sein d'une grande entreprise",
      "Chef de projet transversal",
      "Business Developer dans une start-up, une PME ou une TPE",
      "Gestionnaire de l'innovation",
      "Responsable de développement"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Management des organisations : écosystème entrepreneurial dans la santé", "Fiscalité Entrepreneuriale", "Finance entrepreneuriale et création de valeur en santé", "Stratégie marketing", "Statistiques et Recherche Opérationnelle", "Langues étrangères (Français/Anglais)", "Soft Skills"]
        },
        {
          nom: "Semestre 2",
          modules: ["Gestion Hospitalière et Marchés Publics de Santé au Maroc", "Comptabilité et contrôle de gestion", "Développement organisationnel", "Stratégie entrepreneuriale et Management de la qualité", "L'Ingénierie de Projet", "Langues étrangères (Français/Anglais)", "Culture digitale"]
        },
        {
          nom: "Semestre 3",
          modules: ["Digitalisation et Corporate stratégique", "Management logistique et gestion de la supply chain", "Stratégie d'achat et techniques de ventes", "Projet de conception", "Système d'information entrepreneurial", "Langues étrangères (Français/Anglais)", "Culture and Art skills"]
        },
        {
          nom: "Semestre 4",
          modules: ["Employment Skills", "Projet de fin d'études (Equivalent à 6 modules disciplinaires)"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "32 000 DHS / an"
    }
  },

  // ===== LICENCE : INFORMATIQUE DÉCISIONNELLE ET E-SANTÉ =====
  'LIC-IDES': {
    objectifs: "Analyse de données, systèmes d'information de santé et tableaux de bord décisionnels. Cette formation vous prépare à devenir un expert en transformation numérique du secteur de la santé, capable de concevoir des solutions e-Santé innovantes.",
    prerequis: [
      "Bac scientifique ou technique dans l'une des spécialités suivantes : Mathématiques, Physique, Informatique.",
      "Accès parallèle : Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Analyste de données de santé",
      "Développeur d'applications e-Santé",
      "Administrateur de systèmes d'information hospitaliers",
      "Chef de projet en transformation digitale de la santé",
      "Consultant en informatique décisionnelle",
      "Data analyst en établissement de santé"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Algorithmique et programmation", "Mathématiques pour l'informatique", "Introduction aux systèmes d'information", "Biologie et anatomie pour l'informaticien", "Langues étrangères", "Méthodologie de travail", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Bases de données relationnelles", "Développement web", "Statistiques et probabilités", "Systèmes d'exploitation", "Langues étrangères", "Réseaux informatiques", "Introduction à la e-Santé"]
        },
        {
          nom: "Semestre 3",
          modules: ["Bases de données avancées", "Programmation orientée objet", "Systèmes d'information hospitaliers", "Sécurité informatique", "Langues étrangères", "Gestion de projet", "Intelligence artificielle"]
        },
        {
          nom: "Semestre 4",
          modules: ["Business Intelligence", "Data Mining et analyse de données", "Applications mobiles en santé", "Dossier médical informatisé", "Langues étrangères", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Big Data en santé", "Tableaux de bord décisionnels", "Interopérabilité des systèmes de santé", "Télémédecine et objets connectés", "Langues étrangères", "Management et leadership", "Projet d'application"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Séminaire professionnel"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : GÉNIE INDUSTRIEL ET LOGISTIQUE HOSPITALIÈRE =====
  'LIC-GILH': {
    objectifs: "Vous avez un BAC+2 et vous êtes intéressé par la gestion efficace des ressources dans le secteur de la santé ? Rejoignez notre programme de Licence en Génie Industriel et Logistique Hospitalière pour acquérir les compétences nécessaires pour exceller dans ce domaine en constante évolution.",
    prerequis: [
      "Baccalauréat scientifique.",
      "Être titulaire d'un DUT.",
      "Être titulaire d'un Diplôme d'Etudes Universitaires générales (DEUG) en Sciences."
    ],
    debouches: [
      "Responsable logistique hospitalier",
      "Responsable de la production pharmaceutique",
      "Responsable de la qualité",
      "Consultant en gestion de la chaîne d'approvisionnement",
      "Responsable en logistique hospitalière"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Mathématiques appliquées", "Capteurs et Instrumentations", "Matériaux et procédés de fabrication", "Automatisme et automatique industrielle", "Systèmes et réseaux", "Méthodologie de Travail Universitaire", "Langues Etrangères 1"]
        },
        {
          nom: "Semestre 2",
          modules: ["Statistiques et Probabilités", "CAO / DAO", "Gestion de production", "Gestion de la maintenance", "Gestion d'achat et d'approvisionnement", "Culture Digitale", "Langues Etrangères 2"]
        },
        {
          nom: "Semestre 3",
          modules: ["Ordonnancement", "Recherche Opérationnelle", "Systèmes automatisés de production", "Logistique de distribution", "Systèmes à évènements discrets", "Compétences culturelles et artistiques", "Langues Etrangères 3", "EPS", "FABLAB"]
        },
        {
          nom: "Semestre 4",
          modules: ["Optimisation en théorie des graphes et logistique", "Simulation des systèmes industriels", "Economie et comptabilité de l'entreprise", "Qualité et sécurité de l'environnement", "Transport des patients", "Développement personnel", "Langues Etrangères 4"]
        },
        {
          nom: "Semestre 5",
          modules: ["Optimisation multicritères", "Environnement juridique et économie du transport et logistique", "ERP et systèmes de supervision", "Indicateurs clés de performance (KPI) des systèmes industriels et logistiques", "Systèmes d'information hospitaliers", "Digital Skills II : Excel avancé", "Langues Etrangères 5"]
        },
        {
          nom: "Semestre 6",
          modules: ["Sensibilité et Décision Multicritères", "Gestion des déchets", "Prototypage des systèmes mécatroniques et robotiques médicaux", "Droit Civisme et Citoyenneté", "Langues Etrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : INFIRMIER EN ANESTHÉSIE ET RÉANIMATION =====
  'LIC-LIAR': {
    objectifs: "Maîtrisez les compétences avancées nécessaires pour travailler en anesthésie et en réanimation. Vous apprendrez à administrer en toute sécurité l'anesthésie aux patients avant, pendant et après les procédures chirurgicales, ainsi qu'à gérer les urgences médicales et les situations de réanimation.",
    prerequis: [
      "Baccalauréat Sciences de la Vie et de la Terre.",
      "Baccalauréat Sciences Physiques.",
      "Baccalauréat Sciences Mathématiques A ou B."
    ],
    debouches: [
      "Infirmier anesthésiste",
      "Infirmier en salle de réveil",
      "Infirmier en réanimation",
      "Infirmier de bloc opératoire",
      "Infirmier en soins d'urgence"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Sémiologie et terminologie médicale", "Biologie cellulaire et moléculaire", "Anatomie et Physiologie", "Système national de santé et économie de santé", "Pharmacologie et Soins infirmiers de base 1", "Langues étrangères 1", "Méthodologie de travail universitaire"]
        },
        {
          nom: "Semestre 2",
          modules: ["Microbiologie, parasitologie et examens de laboratoire", "Chimie et biochimie", "Psycho sociologie de la santé et communication", "Droit et déontologie professionnelle", "Soins infirmiers de Base 2 : hygiène, soins de nursing et surveillance", "Langues étrangères 2", "Compétences de culture et d'art"]
        },
        {
          nom: "Semestre 3",
          modules: ["Planification et Ordonnancement des soins infirmiers", "Gestion des équipements biomédicaux", "Nutrition et Régimes alimentaires", "Statistiques et Probabilités", "Déroulement d'anesthésie et anesthésie ambulatoire", "Langues étrangères 3", "Culture digitale"]
        },
        {
          nom: "Semestre 4",
          modules: ["Pathologies chirurgicales", "Pharmacologie anesthésique", "Matériel et appareillage d'anesthésie et de réanimation", "Techniques anesthésiques selon la pathologie", "Soins Infirmiers de Base 3 : Administration de la thérapeutique et stérilisation", "Langues étrangères 4", "Développement personnel"]
        },
        {
          nom: "Semestre 5",
          modules: ["Pathologies médicales", "Techniques anesthésiques selon la chirurgie", "Techniques anesthésiques selon le terrain", "Santé au travail, risques professionnels, gestion de la qualité et management des soins", "Réanimation et soins intensifs", "Langues étrangères 5", "Algorithmique et programmation en Python"]
        },
        {
          nom: "Semestre 6",
          modules: ["Secourisme et gestion des catastrophes", "Anesthésie en Chirurgie spécialisée", "Langues étrangères 6", "Droit, civisme et citoyenneté"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : INFIRMIER EN INSTRUMENTALISATION DE BLOC OPÉRATOIRE =====
  'LIC-LIIBO': {
    objectifs: "Développez les compétences spécialisées nécessaires pour exercer le rôle essentiel d'instrumentiste au sein du bloc opératoire. Vous apprendrez la gestion du matériel chirurgical, la préparation des interventions et l'assistance directe aux chirurgiens dans un environnement stérile et exigeant.",
    prerequis: [
      "Baccalauréat Sciences de la Vie et de la Terre.",
      "Baccalauréat Sciences Physiques.",
      "Baccalauréat Sciences Mathématiques A ou B."
    ],
    debouches: [
      "Infirmier instrumentiste en bloc opératoire",
      "Infirmier circulant en bloc opératoire",
      "Responsable de la stérilisation",
      "Cadre de santé en bloc opératoire",
      "Infirmier en chirurgie ambulatoire",
      "Formateur en instrumentalisation chirurgicale"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Sémiologie et terminologie médicale", "Biologie cellulaire et moléculaire", "Anatomie et Physiologie", "Système national de santé et économie de santé", "Pharmacologie et Soins infirmiers de base 1", "Langues étrangères 1", "Méthodologie de travail universitaire"]
        },
        {
          nom: "Semestre 2",
          modules: ["Microbiologie, parasitologie et examens de laboratoire", "Chimie et biochimie", "Psycho sociologie de la santé et communication", "Droit et déontologie professionnelle", "Soins infirmiers de Base 2", "Langues étrangères 2", "Compétences de culture et d'art"]
        },
        {
          nom: "Semestre 3",
          modules: ["Planification et Ordonnancement des soins infirmiers", "Gestion des équipements biomédicaux", "Nutrition et Régimes alimentaires", "Statistiques et Probabilités", "Techniques d'instrumentalisation de base", "Langues étrangères 3", "Culture digitale"]
        },
        {
          nom: "Semestre 4",
          modules: ["Pathologies chirurgicales", "Techniques opératoires spécialisées", "Hygiène et stérilisation du bloc opératoire", "Anesthésie et réanimation au bloc", "Soins Infirmiers de Base 3", "Langues étrangères 4", "Développement personnel"]
        },
        {
          nom: "Semestre 5",
          modules: ["Chirurgie spécialisée : orthopédie et traumatologie", "Chirurgie spécialisée : viscérale et urologie", "Chirurgie spécialisée : ORL et ophtalmologie", "Gestion de la qualité et management des soins", "Langues étrangères 5", "Algorithmique et programmation", "Robotique chirurgicale"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage en bloc opératoire", "Chirurgie cardiovasculaire et thoracique", "Langues étrangères 6", "Droit, civisme et citoyenneté"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : MANAGEMENT ET MARKETING DIGITAL DU SPORT ET SANTÉ =====
  'LIC-LMMDSS': {
    objectifs: "Vous êtes passionné par le sport et la santé ? Découvrez notre Licence en Management et Marketing Digital du Sport et Santé. Cette formation vous prépare à devenir un expert en stratégie digitale appliquée aux secteurs du sport, du bien-être et de la santé.",
    prerequis: [
      "Baccalauréat toutes séries.",
      "Sélection sur étude de dossier et entretien de motivation."
    ],
    debouches: [
      "Chef de projet marketing digital en sport et santé",
      "Community manager dans le secteur sport et bien-être",
      "Responsable communication digitale en établissement de santé",
      "Consultant en stratégie digitale sport et santé",
      "Chargé de développement commercial en e-sport et wellness",
      "Responsable marketing dans l'industrie du sport"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Fondamentaux du marketing", "Introduction au management du sport", "Économie du sport et de la santé", "Communication digitale", "Langues étrangères 1", "Méthodologie de travail universitaire", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Marketing digital", "Gestion des organisations sportives", "Sociologie du sport et de la santé", "Outils numériques et réseaux sociaux", "Langues étrangères 2", "Statistiques appliquées", "Droit du sport"]
        },
        {
          nom: "Semestre 3",
          modules: ["Stratégie de communication digitale", "Management des événements sportifs", "E-commerce et vente en ligne", "Création de contenu multimédia", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Brand management et sponsoring sportif", "Analyse de données marketing", "Marketing d'influence", "Gestion de projet digital", "Langues étrangères 4", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Stratégie de marque sport et santé", "SEO / SEM et publicité en ligne", "Applications mobiles sport et santé", "Management de la qualité", "Langues étrangères 5", "Entrepreneuriat digital", "Digital Skills avancé"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : INGÉNIERIE ET FABRICATION DES DISPOSITIFS MÉDICAUX =====
  'LIC-LIFDM': {
    objectifs: "Vous êtes passionné par l'innovation technologique au service de la santé ? Rejoignez notre Licence en Ingénierie et Fabrication des Dispositifs Médicaux pour acquérir les compétences en conception, fabrication et contrôle qualité des dispositifs médicaux conformes aux normes internationales.",
    prerequis: [
      "Baccalauréat scientifique ou technique.",
      "Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Technicien en fabrication de dispositifs médicaux",
      "Responsable contrôle qualité en industrie médicale",
      "Ingénieur de production de dispositifs médicaux",
      "Chef de projet en développement de produits médicaux",
      "Technicien en maintenance des équipements de production",
      "Consultant en affaires réglementaires"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Mathématiques appliquées", "Physique des matériaux", "Dessin industriel et CAO", "Introduction aux dispositifs médicaux", "Biologie et anatomie", "Langues étrangères 1", "Méthodologie de travail universitaire"]
        },
        {
          nom: "Semestre 2",
          modules: ["Résistance des matériaux", "Procédés de fabrication", "Métrologie et mesures", "Biomatériaux", "Langues étrangères 2", "Culture digitale", "Informatique appliquée"]
        },
        {
          nom: "Semestre 3",
          modules: ["Fabrication assistée par ordinateur (FAO)", "Usinage et mise en forme", "Contrôle qualité", "Normes et réglementations des DM", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Conception des dispositifs médicaux", "Prototypage rapide et impression 3D", "Stérilisation et conditionnement", "Gestion de production", "Langues étrangères 4", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Fabrication additive avancée", "Assurance qualité (ISO 13485)", "Gestion des risques (ISO 14971)", "Biocompatibilité et essais", "Langues étrangères 5", "Digital Skills avancé", "Robotique médicale"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : TECHNIQUES DE LABORATOIRES DE BIOLOGIE MÉDICALE =====
  'LIC-LBM': {
    objectifs: "Formez-vous aux techniques d'analyses biologiques et de gestion de laboratoire médical. Cette licence vous prépare à réaliser des analyses biologiques, à interpréter les résultats et à contribuer au diagnostic médical dans les laboratoires hospitaliers et privés.",
    prerequis: [
      "Baccalauréat Sciences de la Vie et de la Terre.",
      "Baccalauréat Sciences Physiques.",
      "Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Technicien de laboratoire d'analyses médicales",
      "Technicien en microbiologie",
      "Technicien en hématologie",
      "Technicien en biochimie clinique",
      "Responsable qualité en laboratoire",
      "Technicien en anatomopathologie"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Biologie cellulaire", "Chimie générale et organique", "Anatomie et physiologie humaine", "Mathématiques et statistiques", "Langues étrangères 1", "Méthodologie de travail universitaire", "Hygiène et sécurité au laboratoire"]
        },
        {
          nom: "Semestre 2",
          modules: ["Biochimie structurale", "Microbiologie générale", "Histologie et techniques histologiques", "Hématologie générale", "Langues étrangères 2", "Culture digitale", "Informatique appliquée"]
        },
        {
          nom: "Semestre 3",
          modules: ["Biochimie clinique", "Bactériologie médicale", "Immunologie et sérologie", "Parasitologie et mycologie", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Hématologie spécialisée et hémostase", "Virologie médicale", "Techniques de biologie moléculaire", "Toxicologie", "Langues étrangères 4", "Développement personnel", "Gestion de la qualité au laboratoire"]
        },
        {
          nom: "Semestre 5",
          modules: ["Analyses hormonales et endocrinologie", "Génétique médicale", "Anatomo-pathologie", "Assurance qualité et accréditation", "Langues étrangères 5", "Digital Skills avancé", "Projet tutoré"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études en laboratoire", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : SCIENCES DE GESTION (ESSAOUIRA) =====
  'LIC-SG': {
    objectifs: "Formation en sciences de gestion appliquées au secteur de la santé et des organisations. Développez des compétences en comptabilité, finance, marketing et management pour piloter efficacement les structures de santé et les entreprises du secteur.",
    prerequis: [
      "Baccalauréat toutes séries.",
      "Sélection sur étude de dossier et entretien de motivation."
    ],
    debouches: [
      "Gestionnaire d'établissement de santé",
      "Comptable et contrôleur de gestion",
      "Responsable administratif et financier",
      "Chargé de projet en management hospitalier",
      "Consultant en organisation et gestion",
      "Assistant de direction"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Introduction à la gestion", "Comptabilité générale", "Économie générale", "Mathématiques pour la gestion", "Langues étrangères 1", "Méthodologie de travail universitaire", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Comptabilité analytique", "Microéconomie", "Droit des affaires", "Statistiques descriptives", "Langues étrangères 2", "Informatique de gestion", "Communication professionnelle"]
        },
        {
          nom: "Semestre 3",
          modules: ["Marketing fondamental", "Gestion des ressources humaines", "Finance d'entreprise", "Macroéconomie", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Contrôle de gestion", "Management stratégique", "Gestion hospitalière", "Fiscalité", "Langues étrangères 4", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Audit et contrôle interne", "Management de la qualité en santé", "Systèmes d'information de gestion", "Entrepreneuriat", "Langues étrangères 5", "Digital Skills avancé", "Gestion de projet"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== LICENCE : MANAGEMENT MARKETING DIGITAL DU SPORT ET SANTÉ (ESSAOUIRA) =====
  'LIC-MMDS': {
    objectifs: "Vous êtes passionné par le sport et la santé ? Découvrez notre Licence en Management et Marketing Digital du Sport et Santé. Cette formation vous prépare à devenir un expert en stratégie digitale appliquée aux secteurs du sport, du bien-être et de la santé.",
    prerequis: [
      "Baccalauréat toutes séries.",
      "Sélection sur étude de dossier et entretien de motivation."
    ],
    debouches: [
      "Chef de projet marketing digital en sport et santé",
      "Community manager dans le secteur sport et bien-être",
      "Responsable communication digitale en établissement de santé",
      "Consultant en stratégie digitale sport et santé",
      "Chargé de développement commercial en e-sport et wellness",
      "Responsable marketing dans l'industrie du sport"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Fondamentaux du marketing", "Introduction au management du sport", "Économie du sport et de la santé", "Communication digitale", "Langues étrangères 1", "Méthodologie de travail universitaire", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Marketing digital", "Gestion des organisations sportives", "Sociologie du sport et de la santé", "Outils numériques et réseaux sociaux", "Langues étrangères 2", "Statistiques appliquées", "Droit du sport"]
        },
        {
          nom: "Semestre 3",
          modules: ["Stratégie de communication digitale", "Management des événements sportifs", "E-commerce et vente en ligne", "Création de contenu multimédia", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Brand management et sponsoring sportif", "Analyse de données marketing", "Marketing d'influence", "Gestion de projet digital", "Langues étrangères 4", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Stratégie de marque sport et santé", "SEO / SEM et publicité en ligne", "Applications mobiles sport et santé", "Management de la qualité", "Langues étrangères 5", "Entrepreneuriat digital", "Digital Skills avancé"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== SIDI BENNOUR : INFORMATIQUE DÉCISIONNELLE =====
  'LIC-LIDES': {
    objectifs: "Analyse de données, systèmes d'information de santé et tableaux de bord décisionnels. Cette formation vous prépare à devenir un expert en transformation numérique du secteur de la santé, capable de concevoir des solutions e-Santé innovantes.",
    prerequis: [
      "Baccalauréat scientifique ou technique.",
      "Accès parallèle : Être titulaire d'un DUT ou d'un DEUG en Sciences."
    ],
    debouches: [
      "Analyste de données de santé",
      "Développeur d'applications e-Santé",
      "Administrateur de systèmes d'information hospitaliers",
      "Chef de projet en transformation digitale de la santé",
      "Consultant en informatique décisionnelle",
      "Data analyst en établissement de santé"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Algorithmique et programmation", "Mathématiques pour l'informatique", "Introduction aux systèmes d'information", "Biologie et anatomie pour l'informaticien", "Langues étrangères", "Méthodologie de travail", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Bases de données relationnelles", "Développement web", "Statistiques et probabilités", "Systèmes d'exploitation", "Langues étrangères", "Réseaux informatiques", "Introduction à la e-Santé"]
        },
        {
          nom: "Semestre 3",
          modules: ["Bases de données avancées", "Programmation orientée objet", "Systèmes d'information hospitaliers", "Sécurité informatique", "Langues étrangères", "Gestion de projet", "Intelligence artificielle"]
        },
        {
          nom: "Semestre 4",
          modules: ["Business Intelligence", "Data Mining et analyse de données", "Applications mobiles en santé", "Dossier médical informatisé", "Langues étrangères", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Big Data en santé", "Tableaux de bord décisionnels", "Interopérabilité des systèmes de santé", "Télémédecine et objets connectés", "Langues étrangères", "Management et leadership", "Projet d'application"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Séminaire professionnel"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== SIDI BENNOUR : GÉNIE INDUSTRIEL ET LOGISTIQUE =====
  'LIC-LGILH': {
    objectifs: "Rejoignez notre programme de Licence en Génie Industriel et Logistique Hospitalière pour acquérir les compétences nécessaires en gestion efficace des ressources dans le secteur de la santé.",
    prerequis: [
      "Baccalauréat scientifique.",
      "Être titulaire d'un DUT.",
      "Être titulaire d'un Diplôme d'Etudes Universitaires générales (DEUG) en Sciences."
    ],
    debouches: [
      "Responsable logistique hospitalier",
      "Responsable de la production pharmaceutique",
      "Responsable de la qualité",
      "Consultant en gestion de la chaîne d'approvisionnement",
      "Responsable en logistique hospitalière"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Mathématiques appliquées", "Capteurs et Instrumentations", "Matériaux et procédés de fabrication", "Automatisme et automatique industrielle", "Systèmes et réseaux", "Méthodologie de Travail Universitaire", "Langues Etrangères 1"]
        },
        {
          nom: "Semestre 2",
          modules: ["Statistiques et Probabilités", "CAO / DAO", "Gestion de production", "Gestion de la maintenance", "Gestion d'achat et d'approvisionnement", "Culture Digitale", "Langues Etrangères 2"]
        },
        {
          nom: "Semestre 3",
          modules: ["Ordonnancement", "Recherche Opérationnelle", "Systèmes automatisés de production", "Logistique de distribution", "Systèmes à évènements discrets", "Compétences culturelles et artistiques", "Langues Etrangères 3", "EPS", "FABLAB"]
        },
        {
          nom: "Semestre 4",
          modules: ["Optimisation en théorie des graphes et logistique", "Simulation des systèmes industriels", "Economie et comptabilité de l'entreprise", "Qualité et sécurité de l'environnement", "Transport des patients", "Développement personnel", "Langues Etrangères 4"]
        },
        {
          nom: "Semestre 5",
          modules: ["Optimisation multicritères", "Environnement juridique et économie du transport et logistique", "ERP et systèmes de supervision", "Indicateurs clés de performance (KPI)", "Systèmes d'information hospitaliers", "Digital Skills II : Excel avancé", "Langues Etrangères 5"]
        },
        {
          nom: "Semestre 6",
          modules: ["Sensibilité et Décision Multicritères", "Gestion des déchets", "Prototypage des systèmes mécatroniques et robotiques médicaux", "Droit Civisme et Citoyenneté", "Langues Etrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== SIDI BENNOUR : SCIENCES DE GESTION =====
  'LIC-LSG': {
    objectifs: "Formation en sciences de gestion appliquées au secteur de la santé et des organisations. Développez des compétences en comptabilité, finance, marketing et management pour piloter efficacement les structures de santé et les entreprises du secteur.",
    prerequis: [
      "Baccalauréat toutes séries.",
      "Sélection sur étude de dossier et entretien de motivation."
    ],
    debouches: [
      "Gestionnaire d'établissement de santé",
      "Comptable et contrôleur de gestion",
      "Responsable administratif et financier",
      "Chargé de projet en management hospitalier",
      "Consultant en organisation et gestion",
      "Assistant de direction"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Introduction à la gestion", "Comptabilité générale", "Économie générale", "Mathématiques pour la gestion", "Langues étrangères 1", "Méthodologie de travail universitaire", "Culture digitale"]
        },
        {
          nom: "Semestre 2",
          modules: ["Comptabilité analytique", "Microéconomie", "Droit des affaires", "Statistiques descriptives", "Langues étrangères 2", "Informatique de gestion", "Communication professionnelle"]
        },
        {
          nom: "Semestre 3",
          modules: ["Marketing fondamental", "Gestion des ressources humaines", "Finance d'entreprise", "Macroéconomie", "Langues étrangères 3", "Compétences culturelles et artistiques", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Contrôle de gestion", "Management stratégique", "Gestion hospitalière", "Fiscalité", "Langues étrangères 4", "Développement personnel", "Projet tutoré"]
        },
        {
          nom: "Semestre 5",
          modules: ["Audit et contrôle interne", "Management de la qualité en santé", "Systèmes d'information de gestion", "Entrepreneuriat", "Langues étrangères 5", "Digital Skills avancé", "Gestion de projet"]
        },
        {
          nom: "Semestre 6",
          modules: ["Stage de fin d'études", "Mémoire de fin d'études", "Droit, civisme et citoyenneté", "Langues étrangères 6"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "28 000 DHS / an"
    }
  },

  // ===== CLASSES PRÉPARATOIRES INTÉGRÉES : 1ÈRE ANNÉE =====
  'CPGE-1A': {
    objectifs: "Plongez dans l'univers captivant des classes préparatoires intégrées en SupTech Santé avec notre programme de formation innovant. Vous acquerrez des connaissances fondamentales en sciences de la santé, en passant par l'anatomie, la physiologie, la chimie, et la biologie cellulaire. En mettant l'accent sur la rigueur académique et la méthodologie scientifique, ce cursus vous préparera efficacement aux défis des études supérieures et aux carrières dans le domaine médical.",
    prerequis: [
      "Baccalauréat Sciences de la Vie et de la Terre.",
      "Baccalauréat Sciences Physiques.",
      "Baccalauréat Sciences Mathématiques A.",
      "Baccalauréat Sciences Mathématiques B."
    ],
    debouches: [
      "Accès direct au Cycle Ingénieur Génie Biomédical",
      "Accès direct au Cycle Ingénieur Génie Digital et IA en Santé",
      "Accès direct au Cycle Ingénieur Ingénierie Biotechnologie",
      "Poursuite d'études en écoles d'ingénieurs"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 1",
          modules: ["Algèbre de Base 1", "Analyse de base 1", "Electrostatique et Electrocinétique des courants continus", "Mécanique du point", "Chimie 1", "Langue 1"]
        },
        {
          nom: "Semestre 2",
          modules: ["Algèbre linéaire et Calcul Matriciel", "Analyse 2 et Probabilité", "Electromagnétisme et Electrocinétique des courants alternatifs", "Thermodynamique générale", "Etude des systèmes / Informatique 1", "Langue 2"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "38 000 DHS / an"
    }
  },

  // ===== CLASSES PRÉPARATOIRES INTÉGRÉES : 2ÈME ANNÉE =====
  'CPGE-2A': {
    objectifs: "Plongez dans l'univers captivant des classes préparatoires intégrées en SupTech Santé avec notre programme de formation innovant. Vous acquerrez des connaissances fondamentales en sciences de la santé, en passant par l'anatomie, la physiologie, la chimie, et la biologie cellulaire. En mettant l'accent sur la rigueur académique et la méthodologie scientifique, ce cursus vous préparera efficacement aux défis des études supérieures et aux carrières dans le domaine médical.",
    prerequis: [
      "Validation de la 1ère année des Classes Préparatoires Intégrées.",
      "Baccalauréat Sciences de la Vie et de la Terre.",
      "Baccalauréat Sciences Physiques.",
      "Baccalauréat Sciences Mathématiques A ou B."
    ],
    debouches: [
      "Accès direct au Cycle Ingénieur Génie Biomédical",
      "Accès direct au Cycle Ingénieur Génie Digital et IA en Santé",
      "Accès direct au Cycle Ingénieur Ingénierie Biotechnologie",
      "Poursuite d'études en écoles d'ingénieurs"
    ],
    programme: {
      semestres: [
        {
          nom: "Semestre 3",
          modules: ["Réduction et algèbre bilinéaire", "Analyse 3", "Mécanique du solide et systèmes", "Traitement de signal", "Chimie 2", "Langue III", "Culture et compétences artistiques", "CAO-DAO", "Algorithmique et Programmation", "EPS"]
        },
        {
          nom: "Semestre 4",
          modules: ["Topologie et Calcul différentiel", "Probabilité et statistique", "Electromagnétisme", "Optique géométrique, optique physique et laser", "Automatisme et Asservissement / Informatique 2", "Langue IV", "Automatique et Informatique 2", "FABLAB"]
        }
      ]
    },
    frais: {
      inscription: "3 550 DHS / an",
      scolarite: "38 000 DHS / an"
    }
  }
};

export const getFormationDetails = (code: string): FormationDetails | undefined => {
  return formationDetailsMap[code];
};
