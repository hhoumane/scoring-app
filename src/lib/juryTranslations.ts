export type JuryLang = "en" | "fr";

export type JuryStrings = {
  invalidLink: string;
  loading: string;
  welcome: (name: string) => string;
  introCriteria: string;
  introSimple: string;
  outOf: (n: number) => string;
  notStarted: string;
  votingClosed: string;
  total: string;
  previousTotal: (n: number) => string;
  noTeams: string;
  save: string;
  saving: string;
  saved: string;
  genericError: string;
};

export const JURY_STRINGS: Record<JuryLang, JuryStrings> = {
  en: {
    invalidLink: "This link is invalid. Double-check the URL you were given.",
    loading: "Loading…",
    welcome: (name) => `Welcome, ${name}`,
    introCriteria:
      "Score each team on every criterion below (each criterion is scored out of its own percentage) — the total is calculated for you.",
    introSimple: "Give each team a score out of 100.",
    outOf: (n) => `out of ${n}`,
    notStarted: "Voting hasn't started yet.",
    votingClosed: "Voting is closed. Scores can no longer be changed.",
    total: "Total:",
    previousTotal: (n) =>
      `Previously submitted total: ${n}. Re-enter each criterion below to change it.`,
    noTeams: "No teams have been added yet.",
    save: "Save scores",
    saving: "Saving…",
    saved: "Scores saved.",
    genericError: "Something went wrong.",
  },
  fr: {
    invalidLink: "Ce lien est invalide. Vérifiez l'URL qui vous a été transmise.",
    loading: "Chargement…",
    welcome: (name) => `Bienvenue, ${name}`,
    introCriteria:
      "Notez chaque équipe sur chacun des critères ci-dessous (chaque critère est noté sur son propre barème) — le total est calculé automatiquement.",
    introSimple: "Attribuez à chaque équipe une note sur 100.",
    outOf: (n) => `sur ${n}`,
    notStarted: "Le vote n'a pas encore commencé.",
    votingClosed: "Le vote est clôturé. Les notes ne peuvent plus être modifiées.",
    total: "Total :",
    previousTotal: (n) =>
      `Total soumis précédemment : ${n}. Saisissez à nouveau chaque critère ci-dessous pour le modifier.`,
    noTeams: "Aucune équipe n'a encore été ajoutée.",
    save: "Enregistrer les notes",
    saving: "Enregistrement…",
    saved: "Notes enregistrées.",
    genericError: "Une erreur s'est produite.",
  },
};
