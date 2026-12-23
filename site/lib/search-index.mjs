// The data the proof search loads. Everything in it is already on a public page.
const plain = (tex) => tex.replace(/\\\(|\\\)/g, ' ').replace(/\s+/g, ' ').trim();

export function buildIndex({ proofs, figures }) {
  const docs = [];
  for (const e of proofs) {
    docs.push({
      id: e.id,
      kind: 'proof',
      url: `math/${e.id}/`,
      title: e.question,
      summary: plain(e.answer),
      fields: {
        title: e.title,
        question: e.question,
        summary: `${plain(e.answer)} ${plain(e.statement)}`,
        exercise: `${e.exercise} ${e.source || 'Liebeck'}`,
        topics: e.topics.join(', '),
        techniques: e.techniques.join(', '),
        keywords: `${e.keywords.join(', ')}, ${e.kind}`,
      },
      parts: e.steps.map((s) => ({
        id: `step-${s.n}`,
        title: s.title,
        text: plain([...s.shown, s.note, ...s.defs.map((d) => `${d.term} ${d.text}`)].join(' ')),
      })),
    });
  }
  const seen = new Set();
  for (const f of figures) {
    if (seen.has(f.caption)) continue;
    seen.add(f.caption);
    docs.push({
      id: `${f.page}#${f.id}`,
      kind: 'figure',
      url: `${f.page}#${f.id}`,
      title: f.caption.split(/(?<=[.?])\s/)[0].replace(/\.$/, ''),
      summary: f.caption,
      fields: { caption: `${f.caption} ${f.alt}` },
    });
  }
  return { docs };
}
