export type AvisType = "Urgent" | "Information" | "Santé" | "Académie";

export interface Avis {
  id: string;
  title: string;
  date: string;
  type: AvisType;
  shortContent: string;
  fullContent: string;
  image?: string;
  author: string;
}

export const avisList: Avis[] = [
  {
    id: "inscription-master-2026",
    title: "Date limite des inscriptions en Master",
    date: "30 Septembre 2026",
    type: "Urgent",
    shortContent: "N'oubliez pas de finaliser vos dossiers d'inscription sur la plateforme avant minuit.",
    fullContent: "Nous rappelons à l'ensemble des étudiants admis aux programmes de Master pour l'année universitaire 2026/2027 que la date limite absolue pour la finalisation des dossiers administratifs et le paiement des frais d'inscription est fixée au 30 Septembre 2026 à minuit. \n\nTout dossier incomplet après cette date entraînera l'annulation de l'admission et la place sera réattribuée aux candidats sur liste d'attente. \n\nDocuments requis à uploader sur le portail étudiant :\n- Relevés de notes originaux certifiés.\n- Attestation de réussite au Baccalauréat et à la Licence.\n- Copie de la CIN ou du passeport.\n- Photo d'identité récente.\n\nEn cas de problème technique avec la plateforme, veuillez contacter le support IT immédiatement à l'adresse contact@uib.ma.",
    image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=1000",
    author: "Direction de la Scolarité"
  },
  {
    id: "fermeture-campus-maintenance",
    title: "Fermeture du campus pour maintenance",
    date: "12 Août 2026",
    type: "Information",
    shortContent: "Le campus de Mohammédia sera exceptionnellement fermé ce weekend pour des travaux de rénovation énergétique.",
    fullContent: "Dans le cadre de notre démarche d'amélioration continue et de transition écologique, le Campus de Mohammédia fermera exceptionnellement ses portes du Samedi 15 Août à 06h00 au Lundi 17 Août à 06h00.\n\nCette fermeture est nécessaire pour permettre l'intervention en toute sécurité des équipes techniques qui procéderont à :\n- La mise à niveau des serveurs centraux du département informatique.\n- Le remplacement des systèmes de climatisation des amphithéâtres principaux par des modèles éco-énergétiques.\n- L'installation de nouveaux panneaux solaires sur le toit du bâtiment B.\n\nConséquences :\n- L'accès physique au campus sera strictement interdit (sauf pour le personnel de sécurité et technique).\n- La bibliothèque physique sera fermée, mais les ressources numériques resteront accessibles.\n- Les services en ligne (portail étudiant, messagerie, intranet) pourraient subir de brèves interruptions dans la nuit de samedi à dimanche.\n\nNous vous remercions de votre compréhension et de votre coopération.",
    image: "https://images.unsplash.com/photo-1541888081-309e44bc6908?auto=format&fit=crop&q=80&w=1000",
    author: "Service Logistique et Maintenance"
  },
  {
    id: "campagne-vaccination",
    title: "Campagne de vaccination",
    date: "05 Juillet 2026",
    type: "Santé",
    shortContent: "Une campagne de vaccination est organisée au sein de l'infirmerie du campus. Ouvert à tous les étudiants inscrits.",
    fullContent: "La santé et le bien-être de nos étudiants sont une priorité absolue. À l'approche de la saison hivernale, le centre de santé universitaire de l'UIB organise une grande campagne de vaccination gratuite contre la grippe saisonnière.\n\nDates et horaires :\nDu Lundi 12 Juillet au Vendredi 16 Juillet 2026, de 09h00 à 16h00, sans interruption.\n\nLieu :\nInfirmerie Centrale, Campus de Casablanca (Rez-de-chaussée, Bâtiment Administratif).\n\nQui peut en bénéficier ?\n- Tous les étudiants actuellement inscrits à l'UIB (sur présentation de la carte d'étudiant valide).\n- Le personnel enseignant et administratif.\n\nPour une meilleure organisation, nous vous prions de bien vouloir prendre rendez-vous via le portail santé de l'étudiant. Les étudiants présentant des conditions médicales particulières sont invités à en informer le médecin lors de la consultation préalable à la vaccination.",
    image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000",
    author: "Centre de Santé Universitaire"
  },
  {
    id: "calendrier-examens-printemps",
    title: "Calendrier des examens de fin d'année",
    date: "15 Mai 2026",
    type: "Académie",
    shortContent: "Le calendrier détaillé des examens pour le semestre de printemps est désormais disponible sur votre portail.",
    fullContent: "Le Vice-Rectorat aux Affaires Académiques porte à la connaissance de l'ensemble des étudiants que le calendrier officiel et définitif des examens de la session de printemps (Année Universitaire 2025-2026) est désormais disponible.\n\nLe calendrier peut être consulté ou téléchargé au format PDF depuis votre Portail Étudiant, rubrique 'Mes Examens'.\n\nDirectives importantes :\n- Les étudiants doivent se présenter en salle d'examen au moins 15 minutes avant l'heure prévue.\n- La carte d'étudiant (ou une pièce d'identité officielle avec photo) est obligatoirement exigée pour accéder aux salles d'examen.\n- Tout appareil électronique (téléphone portable, montre connectée, etc.) doit être éteint et rangé. Son utilisation ou sa simple possession sur table est strictement interdite et considérée comme une tentative de fraude.\n\nNous vous souhaitons d'excellentes révisions et beaucoup de succès dans vos épreuves.",
    image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=1000",
    author: "Affaires Académiques"
  }
];

export const getAvisById = (id: string): Avis | undefined => {
  return avisList.find(avis => avis.id === id);
};
