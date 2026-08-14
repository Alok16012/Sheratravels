const SCRIPTS = [
  ['ar', /[\u0600-\u06ff]/u],
  ['hi', /[\u0900-\u097f]/u],
  ['bn', /[\u0980-\u09ff]/u],
  ['ur', /[\u0750-\u077f\u08a0-\u08ff]/u],
];

const WORDS = {
  hi: /\b(?:namaste|kaise|mujhe|chahiye|yatra|safar|dhanyavad)\b/iu,
  es: /\b(?:hola|gracias|viaje|quiero|precio|reserva)\b/iu,
  fr: /\b(?:bonjour|merci|voyage|prix|réserver|voudrais)\b/iu,
};

export function detectLanguage(text = '', fallback = 'en') {
  for (const [code, pattern] of SCRIPTS) if (pattern.test(text)) return code;
  for (const [code, pattern] of Object.entries(WORDS)) if (pattern.test(text)) return code;
  return fallback;
}

export function localize(key, language = 'en', vars = {}) {
  const copy = {
    itinerary_ready: {
      en: 'Hi {name}, your personalised itinerary is ready. Reply STOP to opt out.',
      hi: 'नमस्ते {name}, आपकी व्यक्तिगत यात्रा योजना तैयार है। संदेश बंद करने के लिए STOP लिखें।',
      ar: 'مرحباً {name}، خط سير رحلتك المخصص جاهز. أرسل STOP لإيقاف الرسائل.',
      es: 'Hola {name}, tu itinerario personalizado está listo. Responde STOP para salir.',
      fr: 'Bonjour {name}, votre itinéraire personnalisé est prêt. Répondez STOP pour vous désinscrire.',
    },
  };
  const template = copy[key]?.[language] ?? copy[key]?.en ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}
