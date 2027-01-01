export const MODELS = [
  ['openai', 'Mamrys Nova', 'Pour tout, tous les jours', 'sparkles-outline'],
  ['openai/gpt-6-luna', 'Mamrys Flash', 'Réponses rapides', 'flash-outline'],
  ['z-ai/glm-5.3-flash', 'Mamrys Éclair', 'Petites questions', 'bulb-outline'],
  ['tencent/hy4.1-flash', 'Mamrys Zéphyr', 'Léger et rapide', 'planet-outline'],
  ['meta/llama-4-maverick', 'Mamrys Atlas', 'Culture générale', 'school-outline'],
  ['deepseek/deepseek-v4.1-flash-1017', 'Mamrys Sage', 'Réflexion et analyse', 'analytics-outline'],
  ['minimax/minimax-m3', 'Mamrys Forge', 'Code et projets', 'hammer-outline'],
  ['mistralai/mistral-large-4', 'Mamrys Orion', 'Textes soignés', 'pencil-outline'],
  ['x-ai/grok-4.3', 'Mamrys Comète', 'Discussion et idées', 'rocket-outline'],
  ['moonshotai/kimi-k2.6', 'Mamrys Titan', 'Longs documents', 'diamond-outline'],
  ['z-ai/glm-5.3', 'Mamrys Génie', 'Problèmes difficiles', 'extension-puzzle-outline'],
  ['nvidia/nemotron-3-ultra', 'Mamrys Vega', 'Raisonnement avancé', 'star-outline'],
];
export const PLUGINS = [
  ['trad', 'Traducteur', 'Traduit avec précision', 'language-outline', 'Agis en traducteur : traduis fidèlement le message (vers le français, ou vers la langue demandée).'],
  ['prof', 'Professeur', 'Explique étape par étape', 'school-outline', 'Agis en professeur : explique étape par étape, avec des mots simples et un exemple.'],
  ['redac', 'Rédacteur', 'Messages et textes soignés', 'pencil-outline', 'Agis en rédacteur : produis un texte soigné, prêt à envoyer.'],
  ['dev', 'Expert code', 'Code complet et expliqué', 'code-slash-outline', 'Agis en développeur expert : donne du code complet et correct, puis explique brièvement.'],
];
export const DEF = { theme: 'dark', name: '', model: 'openai', plugins: [], instructions: '', tone: 'Normal', accent: '', calm: false, voice: 'fr-FR', rate: 1 };
export const modelOf = (id) => MODELS.find((m) => m[0] === id) || MODELS[0];
export const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
