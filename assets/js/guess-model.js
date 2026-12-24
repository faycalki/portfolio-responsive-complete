// The rules of the guessing game from educational_game.py, written again in JavaScript:
// three attempts for each object, and each wrong one reveals a letter.
// site/tests/demos.test.mjs compares the hints with the original Python.
export const ATTEMPTS = 3;

export const languages = {
  fr: 'French', es: 'Spanish', de: 'German', it: 'Italian',
};

// Written for this page. The original asks Google Translate. The first word is the one that the
// hint spells, and the others also count.
export const words = {
  bed: { fr: ['lit'], es: ['cama'], de: ['Bett'], it: ['letto'] },
  book: { fr: ['livre'], es: ['libro'], de: ['Buch'], it: ['libro'] },
  bottle: { fr: ['bouteille'], es: ['botella'], de: ['Flasche'], it: ['bottiglia'] },
  chair: { fr: ['chaise'], es: ['silla'], de: ['Stuhl'], it: ['sedia'] },
  couch: { fr: ['canapé', 'divan', 'sofa'], es: ['sofá'], de: ['Sofa', 'Couch'], it: ['divano', 'sofà'] },
  'dining table': { fr: ['table à manger', 'table de salle à manger', 'table'], es: ['mesa de comedor', 'mesa'], de: ['Esstisch', 'Tisch'], it: ['tavolo da pranzo', 'tavolo'] },
  dog: { fr: ['chien'], es: ['perro'], de: ['Hund'], it: ['cane'] },
  microwave: { fr: ['micro-ondes', 'four à micro-ondes'], es: ['microondas'], de: ['Mikrowelle'], it: ['microonde', 'forno a microonde'] },
  oven: { fr: ['four'], es: ['horno'], de: ['Ofen', 'Backofen'], it: ['forno'] },
  'potted plant': { fr: ['plante en pot', 'plante'], es: ['planta en maceta', 'planta', 'maceta'], de: ['Topfpflanze', 'Pflanze'], it: ['pianta in vaso', 'pianta'] },
  refrigerator: { fr: ['réfrigérateur', 'frigo', 'frigidaire'], es: ['refrigerador', 'frigorífico', 'nevera', 'heladera'], de: ['Kühlschrank'], it: ['frigorifero', 'frigo'] },
  sink: { fr: ['évier', 'lavabo'], es: ['fregadero', 'lavabo', 'lavaplatos'], de: ['Spüle', 'Spülbecken', 'Waschbecken'], it: ['lavello', 'lavandino', 'acquaio'] },
  tv: { fr: ['télévision', 'télé', 'téléviseur', 'tv'], es: ['televisión', 'televisor', 'tele', 'tv'], de: ['Fernseher', 'Fernsehgerät', 'TV'], it: ['televisione', 'televisore', 'tv', 'tivù'] },
  vase: { fr: ['vase'], es: ['jarrón', 'florero'], de: ['Vase'], it: ['vaso'] },
};

// Accents, capitals, hyphens and a leading article do not matter.
export const plain = (text) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[-’']/g, ' ').replace(/ß/g, 'ss')
  .replace(/^(le|la|les|l|un|une|el|los|las|una|der|die|das|ein|eine|il|lo|uno) /, '')
  .replace(/\s+/g, ' ');

export const right = (guess, answers) => answers.some((answer) => plain(answer) === plain(guess));

// The hint: letters that were revealed, and a line for each of the others.
export const hint = (answer, revealed) => [...answer].map((c, i) => (revealed.has(i) || /[ -]/.test(c) ? c : '_')).join(' ');

// Reveals one more letter, picked at random.
export function reveal(answer, revealed, random = Math.random) {
  const left = [...answer].flatMap((c, i) => (revealed.has(i) || /[ -]/.test(c) ? [] : [i]));
  return left.length ? new Set([...revealed, left[Math.floor(random() * left.length)]]) : revealed;
}
