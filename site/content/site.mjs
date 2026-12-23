// Identity, links and navigation shared by every page.
export const site = {
  url: 'https://www.faycalkilali.com/',
  name: 'Faycal Kilali',
  // Faycal's own choice of title. The roles sought stand under the degrees on the home page.
  role: 'Computer Scientist and Mathematician',
  seeking: 'Seeking AI/ML and data science roles',
  degree: 'M.Sc. student in Computer Science, Université de Montréal',
  // Shown first on the home page, with the names used on the résumés.
  degrees: [
    { name: 'M.Sc. Computer Science', school: 'Université de Montréal', years: '2026 – 2028' },
    { name: 'B.Sc. (Hons) Computer Science and Mathematics', school: 'Mount Allison University', years: '2022 – 2026' },
  ],
  place: 'Montréal, Canada',
  email: 'root@faycalkilali.com',
  github: 'https://github.com/faycalki',
  linkedin: 'https://www.linkedin.com/in/faycalkilali/',
  // The résumé repository builds these PDFs itself whenever its LaTeX changes.
  resumes: [
    {
      id: 'ml',
      label: 'AI/ML résumé',
      note: 'For machine learning and data science roles',
      url: 'https://github.com/faycalki/resume/blob/main/faycal_kilali_resume_2pager.pdf',
    },
    {
      id: 'software',
      label: 'Software résumé',
      note: 'For software engineering roles',
      url: 'https://github.com/faycalki/resume/blob/main/faycal_kilali_resume_2pager_software.pdf',
    },
  ],
  nav: [
    { id: 'projects', label: 'Projects', href: 'projects/' },
    { id: 'math', label: 'Math proofs', href: 'math/' },
    { id: 'resume', label: 'Résumé', href: 'resume/' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ],
};

export const GH = 'https://github.com/faycalki';

// Every code link points at one commit, so line numbers stay correct.
export const pinned = {
  scanner: `${GH}/room-scanner-rpi/blob/51a64e2eb11bd7684d90d8184da71356b162f0e3/src/main.py`,
  detector: `${GH}/room-scanner-rpi/blob/51a64e2eb11bd7684d90d8184da71356b162f0e3/src/detector.py`,
  bayes: `${GH}/VariableEliminationAlgorithm/blob/3836e3df810ca1264bdab182e776b933db747682/src/BayesNetBackend.py`,
  docsearch: `${GH}/Document-Search-and-Management-System/blob/8db8c7c065b700d5c86ef0e2002c6c698d540cf6/src/main/java/com/github/comp4721f25/teamprojectgroup3`,
  regression: `${GH}/MultivariateRegression/blob/2a772d755d45285861db8dfd3e4048b4717d4e4f`,
  rsa: `${GH}/RSA_Encryption_and_decryption/blob/22c3c763db84639f1e4f9251215194f2c724e9ff/src`,
  words: `${GH}/ai-vs-words/blob/077d4244fbd239b1350ebafc8ee6f3b92d879310/src`,
  puzzleRepo: `${GH}/sliding_puzzle_checker`,
  puzzle: `${GH}/sliding_puzzle_checker/blob/88400e35ebda7424b60b80a29011675917cdc5f4/src`,
};
