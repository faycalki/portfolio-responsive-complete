// Identity and links used on the math pages.
export const site = {
  url: 'https://www.faycalkilali.com/',
  name: 'Faycal Kilali',
  // Faycal's own choice of title.
  role: 'Computer Scientist and Mathematician',
  email: 'root@faycalkilali.com',
  github: 'https://github.com/faycalki',
  linkedin: 'https://www.linkedin.com/in/faycalkilali/',
  // The résumé repository builds these PDFs itself whenever its LaTeX changes.
  resume: 'https://github.com/faycalki/resume/blob/main/faycal_kilali_resume_2pager.pdf',
  softwareResume: 'https://github.com/faycalki/resume/blob/main/faycal_kilali_resume_2pager_software.pdf',
};

const GH = 'https://github.com/faycalki';

// The code that some proofs belong to.
export const projects = {
  'rsa-encryption': { title: 'RSA Encryption and Decryption', href: `${GH}/RSA_Encryption_and_decryption` },
};

// Every code link points at one commit, so line numbers stay correct.
export const pinned = {
  rsa: `${GH}/RSA_Encryption_and_decryption/blob/22c3c763db84639f1e4f9251215194f2c724e9ff/src`,
  puzzleRepo: `${GH}/sliding_puzzle_checker`,
  puzzle: `${GH}/sliding_puzzle_checker/blob/88400e35ebda7424b60b80a29011675917cdc5f4/src`,
};
