// Shows the résumés exactly as they are in faycalki/resume now. GitHub's own link to a file makes
// browsers download it, so this reads the file from there and sends it on as a PDF.
const names = ['faycal_kilali_resume_2pager.pdf', 'faycal_kilali_resume_2pager_software.pdf'];

export async function onRequest({ params, next }) {
  if (!names.includes(params.file)) return next();
  const pdf = await fetch(`https://raw.githubusercontent.com/faycalki/resume/main/${params.file}`).catch(() => null);
  // Should GitHub not answer, its own page for the PDF may still open for the visitor
  const [status, headers] = pdf?.ok
    ? [200, { 'Content-Type': 'application/pdf' }]
    : [302, { Location: `https://github.com/faycalki/resume/blob/main/${params.file}` }];
  return new Response(pdf?.ok ? pdf.body : null, { status, headers: { ...headers, 'Cache-Control': 'no-store' } });
}
