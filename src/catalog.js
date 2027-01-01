export const MODELS = [
  ['openai', 'Mamrys Nova', 'Pour tout, tous les jours', 'sparkles-outline'],
  ['openai-fast', 'Mamrys Flash', 'Réponses très rapides', 'flash-outline'],
  ['openai-large', 'Mamrys Titan', 'Questions difficiles', 'diamond-outline'],
  ['qwen-coder', 'Mamrys Forge', 'Code et programmation', 'hammer-outline'],
  ['deepseek', 'Mamrys Sage', 'Réflexion et analyse', 'bulb-outline'],
];
export const PLUGINS = [
  ['web', 'Recherche web', 'Cherche des informations récentes', 'globe-outline', ''],
  ['trad', 'Traducteur', 'Traduit avec précision', 'language-outline', 'Agis en traducteur : traduis fidèlement le message (vers le français, ou vers la langue demandée).'],
  ['prof', 'Professeur', 'Explique étape par étape', 'school-outline', 'Agis en professeur : explique étape par étape, avec des mots simples et un exemple.'],
  ['redac', 'Rédacteur', 'Messages et textes soignés', 'pencil-outline', 'Agis en rédacteur : produis un texte soigné, prêt à envoyer.'],
  ['dev', 'Expert code', 'Code complet et expliqué', 'code-slash-outline', 'Agis en développeur expert : donne du code complet et correct, puis explique brièvement.'],
];
export const DEF = { theme: 'dark', name: '', model: 'openai', plugins: [], instructions: '', tone: 'Normal', accent: '', calm: false, voice: 'fr-FR', rate: 1 };
export const modelOf = (id) => MODELS.find((m) => m[0] === id) || MODELS[0];
export const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
