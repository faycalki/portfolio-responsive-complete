// Editorial notes on the public repositories. The list itself comes from GitHub
// (data/repos.json, written by refresh-repos.mjs). A repository with no note here still
// appears, with the description it has on GitHub.
//
// about:  one plain line, shown instead of the description on GitHub
// labels: 'coursework', 'team', 'exercise' (a guided GitHub course). Forks and archived
//         repositories are labelled from GitHub's own data.
// project: the project page that covers this repository
// proof:   the proof page that covers it
// hide:   names listed here never appear on the site
export const hide = [];

export const notes = {
  'IFT-6758': { about: 'NHL shot data, features, goal models and the service that runs them.', labels: ['coursework', 'team'], project: 'nhl-expected-goals' },
  'room-scanner-rpi': { about: 'Raspberry Pi device that detects objects and says where they are.', labels: ['team'], project: 'room-scanner' },
  'VariableEliminationAlgorithm': { about: 'Variable elimination for Bayesian networks in NumPy.', project: 'bayesian-inference' },
  'MultivariateRegression': { about: 'Regression experiments with gradient descent, ridge and closed-form solutions.', project: 'regression-experiments' },
  'Document-Search-and-Management-System': { about: 'Command-line document storage with search by name and by content.', labels: ['coursework', 'team'], project: 'document-search' },
  'object-detection-educator': { about: 'Object detection tool with a translated vocabulary game.', project: 'object-detection-educator' },
  'ai-vs-words': { about: 'Word puzzle solver that picks guesses by information gain.', project: 'wordle-solver' },
  'conways-game-of-life': { about: 'Conway’s Game of Life with sparse matrices written from scratch.', project: 'game-of-life' },
  'vscode-docs-view': { about: 'VS Code extension that shows Python documentation beside the code.', project: 'python-syntax-shelf' },
  'RSA_Encryption_and_decryption': { about: 'RSA key generation, encryption and decryption for text and files.', project: 'rsa-encryption' },
  'primality_test_using_millers_test': { about: 'Primality checker built on Miller’s test, used by the RSA program.', project: 'rsa-encryption' },
  'Euclidean_Algorithm_for_two_or_more_numbers': { about: 'Highest common factor, lowest common multiple and Bézout coefficients for any number of integers.', project: 'rsa-encryption' },
  'sliding_puzzle_checker': { about: 'Decides from its parity whether a square sliding puzzle can be solved. Published on 15 June 2021.', proof: 'sliding-puzzle' },
  'Dreamy-Pastures': { about: 'Local multiplayer board game in Java.', labels: ['team'], project: 'dreamy-pastures' },
  'OOP-Design-Patterns': { about: 'UML diagrams and Java implementations of design patterns.', project: 'design-patterns' },
  'medieval-conquests': { about: 'Source of the Medieval Conquests overhaul for Mount & Blade: Warband.', labels: ['team'], project: 'medieval-conquests' },
  'tainted-paths': { about: 'Source of the Tainted Paths overhaul for Mount & Blade: Warband.', labels: ['team'], project: 'tainted-paths' },
  'master-server-warband': { about: 'Server that sends live announcements to players of Warband mods.', project: 'master-server' },
  'EAHI': { about: 'Hand interactions for avatars in virtual reality software.', project: 'eahi' },
  'JavaOOP-ZombieEscape': { about: 'Text-based escape game in Java.', labels: ['coursework'] },
  'seti-research-station': { about: 'Text-based research station game in Java.', labels: ['coursework'] },
  'robots-facility': { about: 'Text-based robot facility game in Java.', labels: ['coursework'] },
  'java-fractals-generator': { about: 'Interactive fractal drawing in JavaFX.', labels: ['coursework'] },
  'combo-programming': { about: 'Combo-based game built on linked lists in Java.' },
  'Java-Priority-Based-Scheduler': { about: 'Task scheduler built on priority queues in Java.' },
  'PriorityQueue': { about: 'Priority queue implementations in Java.' },
  'Collections': { about: 'Abstract data types and data structures in Java.' },
  'note-taking-assistant': { about: 'Project outline for a note-taking assistant, AI & Robotics Society, Mount Allison University.', labels: ['team'] },
  'robotics-framework': { about: 'Project outline for a general robotics framework, AI & Robotics Society, Mount Allison University.', labels: ['team'] },
  'Multiple_temperature_scales_converter': { about: 'Converter between eight temperature scales.' },
  'Mosaic-Pattern-Word-Generator': { about: 'Draws words as mosaic patterns in Python.' },
  'Mosaic-Pattern-Generator-by-Shape': { about: 'Draws mosaic patterns from shapes in Python.' },
  'List-prioritization': { about: 'Python script for ordering a list by priority.', labels: ['coursework'] },
  'CPUs': { about: 'Python script with CPU data and plots.' },
  'daily-music': { about: 'Plays a folder of music on a daily schedule on Linux.' },
  'portfolio-responsive-complete': { about: 'The source of this website.' },
  'faycalki': { about: 'GitHub profile page.' },
  'skills-copilot-codespaces-vscode': { about: 'Guided GitHub course on Copilot in Codespaces.', labels: ['exercise'] },
  'skills-code-with-codespaces': { about: 'Guided GitHub course on Codespaces.', labels: ['exercise'] },
  'portfolio-gamma': { about: 'Fork of another developer’s personal website. No commits by Faycal.' },
  'resume': { about: 'My two résumés, in LaTeX and as PDFs.' },
  'airbreak': { about: 'Fork of an open-source firmware project.' },
};
