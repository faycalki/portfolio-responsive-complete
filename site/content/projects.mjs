// Every project on the site. Order here is the order in the list.
//
// summary   two short sentences: what the problem was and what I did, then the result
// brief     one line for the front page's list, for projects without a summary
// existing  the description from the earlier site, kept word for word
// body      optional page content; `c` gives it helpers for links, code and figures
import { GH, pinned } from './site.mjs';
import { code, figure, note, table } from '../lib/parts.mjs';

export const areas = {
  ml: 'Machine learning',
  data: 'Data science',
  software: 'Software engineering',
  math: 'Mathematics in code',
  games: 'Games and communities',
};

const IFT = `${GH}/IFT-6758`;

const nhl = (c, id, file, alt, caption, lead, type = 'svg') => figure({ c, id, src: `assets/img/projects/nhl-${file}.${type}`, alt, caption, lead, open: true });

export const projects = [
  {
    id: 'nhl-expected-goals',
    title: 'NHL expected goals',
    headline: 'Estimating how likely a hockey shot is to become a goal',
    area: 'ml',
    year: '2026',
    role: 'Data, features, baselines and serving',
    team: 'Team of 4, graduate course at Université de Montréal. A teammate trained the gradient boosting model.',
    tools: ['Python', 'scikit-learn', 'pandas', 'Weights & Biases', 'Flask', 'Docker'],
    topics: ['logistic regression', 'feature engineering', 'model serving', 'calibration', 'sports data'],
    repo: 'IFT-6758',
    summary: 'Given where a shot was taken, how likely is a goal? I built the features and three logistic regression baselines on 519,000+ shots, and the API that serves the team’s models.',
    result: 'My best baseline reached 0.714 ROC AUC on a held-out regular season. The team’s tuned gradient boosting model reached 0.767.',
    action: { label: 'Compare the models', href: 'projects/nhl-expected-goals/#results' },
    image: { src: 'assets/img/projects/nhl-roc-curves.svg', alt: 'ROC curves of the three logistic regression models and a random baseline. Distance and angle together have the highest curve, with an AUC of 0.708.', caption: 'ROC curves of my baseline models on the validation set' },
    links: [
      { label: 'Repository', href: IFT },
      { label: 'Milestone 1: data and visualizations', href: `${IFT}/blob/main/Blog%20Post%20Template/_posts/2026-10-19-milestone-1.md` },
      { label: 'Milestone 2: features and models', href: `${IFT}/blob/main/Blog%20Post%20Template/_posts/2026-11-27-milestone-2.md` },
    ],
    keywords: ['simulation', 'probability', 'sigmoid', 'hockey', 'exploratory data analysis', 'data quality', 'error analysis', 'xG', 'AUC', 'shot distance', 'shot angle', 'empty net', 'gradient boosting', 'model registry'],
    existing: 'Team of 4. Engineered distance, angle, and empty-net features from 519,000+ NHL shots and trained logistic regression baselines, tracked and registered in Weights & Biases, reaching 0.71 ROC AUC on a held-out season (team’s best model: 0.77). Built the model-as-a-service: a Flask inference API and Python client with live model swapping from the W&B registry, used by the Streamlit app my team containerized with Docker and deployed to Google Cloud Run.',
    body: (c) => `
      ${c.shot({ full: true })}

      <h2 id="model">What the estimate is made of</h2>
      <p>My best baseline is a logistic regression with two inputs. Each foot away from the net and each degree away from straight on lowers the score by a fixed amount, and the logistic function turns the score into a chance. The other two work the same way with one input each: only the distance, or only the angle. This page uses the fitted numbers from our write-up. An automated test compares all three models with my original feature and prediction code for ${c.verified.shot.cases.length} shots.</p>
      ${table({
        caption: 'The fitted numbers of my three baselines. The score starts at the first number and changes by the others.',
        head: ['Model', 'Start', 'Per foot', 'Per degree'],
        numeric: [1, 2, 3],
        rows: [['angle', 'Angle only'], ['distance', 'Distance only'], ['both', 'Distance and angle']].map(([id, name]) => {
          const { bias, weights } = c.verified.shot.models[id];
          const [foot, degree] = id === 'angle' ? ['–', weights[0]] : [weights[0], weights[1] ?? '–'];
          return [name, bias, foot, degree].map((v) => String(v).replace('-', '−'));
        }),
      })}
      <p>The best one gives no shot more than about a 30% chance, so at the usual cut-off of 50% it always answers “no goal”. That answer is right 90.3% of the time, because 90.3% of the shots were not goals. Accuracy says nothing here, so the models are compared by how well they rank the shots.</p>

      <h2 id="results">How the models compare</h2>
      <p>ROC AUC is the chance that a goal gets a higher score than a shot that was saved. For my best baseline that is about 71 times in 100.</p>
      ${table({
        caption: 'ROC AUC on the held-out 2023-24 season. 0.5 is random guessing and 1 is perfect ranking.',
        head: ['Model', 'Who', 'Regular season', 'Playoffs'],
        rows: [
          ['Logistic regression on angle', 'Faycal', '0.561', '0.576'],
          ['Logistic regression on distance', 'Faycal', '0.689', '0.661'],
          ['Logistic regression on distance and angle', 'Faycal', '0.714', '0.689'],
          ['XGBoost', 'Teammate', '0.744', '0.733'],
          ['Tuned gradient boosting', 'Teammate', '0.767', '0.758'],
        ],
        numeric: [2, 3],
      })}
      <p>I compared my three baselines in four ways before the test season was touched. The figures use a random quarter of the shots from 2016-17 to 2022-23 that the models were not trained on. Each figure on this page opens larger.</p>
      <div class="pair">
        ${nhl(c, 'roc', 'roc-curves', 'ROC curves of the three logistic regression models and a random baseline. Distance and angle together have the highest curve, with an AUC of 0.708.', 'ROC curves of my baseline models on the validation set. Look at the gap between the angle curve and the distance curve: distance carries most of the signal.')}
        ${nhl(c, 'goal-rate-by-rank', 'goal-rate-by-rank', 'Goal rate of shots ordered from the highest to the lowest rated. For distance and angle it falls from 26% to about 2%, then rises to 7% at the very end. The random baseline stays near 9.7%.', 'Goal rate by rank, with the highest rated shots on the left. The shots my best baseline likes most went in 26% of the time. The rise at the far right is very long shots, many of them at an empty net.')}
        ${nhl(c, 'cumulative-goals', 'cumulative-goals', 'Share of all goals found when shots are taken from the highest to the lowest rated. The curve for distance and angle lies well above the diagonal of the random baseline.', 'Share of goals found, starting from the highest rated shots. The top fifth of the shots holds 43% of the goals, and the top half holds 79%.')}
        ${nhl(c, 'calibration', 'calibration', 'Reliability diagram. The points of the three logistic regressions lie on the diagonal between 0 and about 0.22. The random baseline is flat at 0.1.', 'Predicted chance against what happened. My three models stay close to the diagonal, so a predicted 15% does mean about 15 goals in 100 shots. Nine in ten predictions lie between 3% and 20%, so none of them can point to a near-certain goal.')}
      </div>

      <h2 id="shots">Looking at the shots first</h2>
      <p>Before any model, for our first write-up, I drew how often each kind of shot goes in.</p>
      ${nhl(c, 'shot-types', 'goals-by-shot-type', 'Bar chart of shots and goals by shot type in 2016-17. Wrist shots are by far the most common, with a goal rate of 8.85%. Tip-ins score 17.91% of the time and deflected shots 19.80%.', 'All shots of the 2016-17 season in blue, with the goals among them in orange. The most common shot, the wrist shot, goes in 8.85% of the time. Tip-ins reach 17.91% and deflected shots 19.80%.')}
      ${nhl(c, 'distance-2020-21', 'goal-rate-by-distance-2020-21', 'Goal rate against shot distance in 2020-21. A fitted curve falls from 22% next to the net towards 0. Dots follow it closely up to about 75 feet, and a few dots beyond that lie above it.', '2020-21 season. The curve is a logistic regression on distance, and each dot is the average of 500 shots. Far from the net the dots leave the curve, because long shots are often aimed at an empty net.')}
      <div class="pair">
        ${nhl(c, 'distance-2018-19', 'goal-rate-by-distance-2018-19', 'The same figure for 2018-19. The curve has the same shape. The orange dots are wrong: many of them average shots from different distances.', 'Shots with no recorded position broke the sorting in my code, so many dots average shots from different distances. The 2020-21 dots are not affected.', '2018-19 season. The curve is right, but the orange dots are not.')}
        ${nhl(c, 'distance-2019-20', 'goal-rate-by-distance-2019-20', 'The same figure for 2019-20. The orange dots are wrong: they crowd between 23 and 50 feet.', 'It is why none of them is closer than 23 feet, although many shots are. The curve is right.', '2019-20 season. The same mistake affects these dots.')}
      </div>
      ${nhl(c, 'type-and-distance', 'goal-rate-by-type-and-distance', 'Three-dimensional bar chart of goal percentage by distance and shot type in 2018-19. A few bars of rare shot types reach 100%.', 'Shot type and distance together, 2018-19 season. The bars that reach 100% come from rare types with only a few shots at that distance.', '', 'webp')}

      <h2 id="features">From coordinates to features</h2>
      <p>The league’s data gives a point on the ice. For the models I turned each of the 519,122 shots into a distance to the net under attack, an angle to it, and whether that net was empty. An angle of 0° is straight in front, and anything above 90° is behind the net.</p>
      <div class="pair">
        ${nhl(c, 'shots-by-distance', 'shots-by-distance', 'Number of goals and other shots by distance, on a log scale. Both are highest from 10 to 19 feet and drop sharply after 66 feet.', 'Goals fall off faster than shots: about 16,000 from 10 to 19 feet, but 1,100 from 57 to 66. Past the blue line every kind of shot is rare. Log scale.')}
        ${nhl(c, 'shots-by-angle', 'shots-by-angle', 'Number of goals and other shots by angle, on a log scale. Both fall steadily towards 90 degrees and are very small behind the net.', 'Goals are most common straight in front of the net. Shots that did not score peak at 27° to 36°. Log scale.')}
        ${nhl(c, 'shots-by-both', 'shots-by-distance-and-angle', 'Heat map of shot counts by distance and angle. The brightest cells are at 38 to 57 feet with 18 to 36 degrees, and right in front of the net.', 'Two busy areas: right in front of the net, and 38 to 57 feet out at 18° to 36°. The top right is empty because the rink is too narrow for long shots at sharp angles.')}
        ${nhl(c, 'goal-rate-by-angle', 'goal-rate-by-angle', 'Goal rate by angle. It falls from 13% straight in front to 5% near 85 degrees, then jumps up and down behind the net.', 'Goal rate by angle. It falls from about 13% straight in front to 5% near 85°. Behind the net the line jumps around, because there are fewer than 10 shots per bin past 150°.')}
      </div>

      <h2 id="impossible">Goals that could not have happened</h2>
      <p>The goal rate falls with distance, as it should, and then climbs again. An empty net explains most of that. So I split the goals by whether the goalie was in, and one line still made no sense.</p>
      <div class="pair">
        ${nhl(c, 'goal-rate', 'goal-rate-by-distance', 'Goal rate by shot distance. It falls from about 20% next to the net to about 2.5% at 60 to 75 feet, then rises again for longer shots.', 'Goal rate by distance. The rise at long range is mostly empty-net goals, which is why I added an empty-net feature.')}
        ${nhl(c, 'empty-net', 'empty-net-goals', 'Number of goals by distance with and without a goalie in the net, on a log scale. Goals against a goalie drop to about 2 per bin near 105 feet and then rise again to about 75 near 160 feet.', 'Goals with a goalie in the net are in red. After 120 feet they rise again. From 150 to 180 feet away, the shooter is standing beside their own net. Log scale.')}
      </div>
      <p>The bump mirrors the real peak on the left, as if we had measured to the wrong net. We had. Our pipeline works out which net a team attacks from where the home team shoots in that period. Overtime can end before the home team has taken a shot, and then the pipeline picks a side by default, which is wrong about half the time. One overtime goal scored from 9.5 feet had been recorded at 169 feet.</p>
      <p>My feature code writes the first few suspicious goals to a file, so that they can be compared with the league’s play-by-play. That turned up a different error, in the league’s own data: a goal placed 107 feet away from a shot the same player had taken in the same second. It was almost certainly a rebound.</p>
      <p>Overtime and shootouts make up about 2% of the shots, so the effect on the models is small. We described the error in the write-up. The pipeline still has it.</p>

      <h2 id="mine">My part</h2>
      <ul>
        <li><b>Setup:</b> the team’s repository and its blog, from the course templates.</li>
        <li><b>Data:</b> corrected which game IDs are downloaded for each season, since the number of games changes with the number of teams. Later I took the playoff games out of the training data and redrew the figures of the second write-up. I also reviewed a teammate’s download code before we merged it.</li>
        <li><b>Shot visualizations:</b> goal rates by shot type, by distance, and by both together.</li>
        <li><b>Features:</b> distance, angle, and empty net, from the shot coordinates and the game situation.</li>
        <li><b>Baselines:</b> three logistic regressions, compared on ROC AUC, goal rate, cumulative goals, and calibration.</li>
        <li><b>Serving:</b> the Flask API and its Python client. If a new model fails to load, the service keeps the current one.</li>
      </ul>
      <p>All the figures on this page are mine. I used AI tools for guidance, debugging and some of the code, and the files say so. Teammates made the rink heat maps, the tool that steps through a game, the question-answering tool, the later features and the stronger models.</p>
      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>Start from a model with two inputs. It gives every later model a number to beat, and its coefficients can be read.</dd></div>
        <div><dt>Trade-off</dt><dd>It misses combinations of features that the team’s gradient boosting model picks up, which is worth 0.053 of AUC here.</dd></div>
        <div><dt>Failure case</dt><dd>Distance alone treats a long shot at an empty net like any other long shot, although those go in far more often.</dd></div>
      </dl>
      <h2 id="limits">What the baseline misses</h2>
      <p>It sees one point on the ice. It does not know the shot type, a rebound, a pass across the net or who is in goal, so all shots from the same spot get the same estimate. It was fitted on regular seasons from 2016-17 to 2022-23, and its AUC fell to 0.689 in the 2023-24 playoffs.</p>`,
  },

  {
    id: 'llm-refusal-prediction',
    title: 'LLM Refusal Prediction (Kaggle)',
    headline: 'Can nine numbers tell whether a language model will refuse a request?',
    area: 'ml', year: '2026', role: 'Solo, graduate course',
    tools: ['Python', 'scikit-learn', 'seaborn'], topics: ['classification', 'language models', 'cross-validation', 'feature interactions'],
    summary: 'I compared classifiers that see only nine numbers about a request and predict whether a language model refuses it.',
    result: 'Macro F1 rose from 0.61 with the best single number to 0.80 with a neural network.',
    action: { label: 'Compare the scores', href: 'projects/llm-refusal-prediction/#scores' },
    existing: 'Solo, graduate course. Predicted whether a language model refuses a request from 9 numeric features; explored interactions with correlation heatmaps and pair plots, then compared single-feature, feature-pair, polynomial, and MLP classifiers under stratified 5-fold cross-validation, raising macro F1 from 0.61 to 0.80.',
    image: { src: 'assets/img/projects/llm-refusal-groups.webp', alt: 'Two of the nine features, v1 and v2. Plotted against each other they fall into seven separate groups, four mostly answered and three mostly refused.', caption: 'Part of my pair plot. Orange requests were refused, blue ones answered.' },
    keywords: ['F1 score', 'MLP', 'neural network', 'logistic regression', 'polynomial features', 'overfitting', 'pair plot', 'heatmap', 'correlation', 'safety', 'competition'],
    body: (c) => `
      ${c.bars({
        id: 'scores', label: 'Macro F1 of each model', head: ['Model', 'Macro F1'], max: 1, digits: 3, wide: true,
        rows: [
          { name: 'Always “answered”', value: 0.355 },
          { name: 'Best pair of three', value: 0.564 },
          { name: 'Four word counts', value: 0.570 },
          { name: 'Best single feature', value: 0.605 },
          { name: 'All nine features', value: 0.607 },
          { name: 'Degree 4 polynomials', value: 0.787 },
          { name: 'Neural network', value: 0.803, mine: true },
        ],
        caption: 'Macro F1 under stratified 5-fold cross-validation, where 1 is perfect. The four bars after the first are plain logistic regression.',
      })}
      <p>The data has 1,800 requests, and the model refused 45% of them. Macro F1 is the average of the F1 scores of the two classes. Always predicting “answered” is right more than half of the time, but scores only 0.355.</p>

      <h2 id="line">Why a straight line is not enough</h2>
      <p>With a straight boundary, all nine features do hardly better than one: 0.607 against 0.605. Two of the anonymous features show why. Plotted against each other, v1 and v2 fall into seven separate groups. Four are mostly answered and three mostly refused, and one of the answered groups lies inside the triangle formed by the refused ones. No straight line can have a point on one side and a whole triangle around it on the other.</p>
      ${figure({ c, id: 'pairs', open: true, src: 'assets/img/projects/llm-refusal-groups.webp', alt: 'Two of the nine features, v1 and v2. Plotted against each other they fall into seven separate groups, four mostly answered and three mostly refused.', caption: 'The part of my pair plot with v1 and v2. Orange requests were refused, blue ones answered. The curves show how each feature is spread in the two classes.' })}
      <p>Polynomial terms up to degree 4 let logistic regression draw a curved boundary, and the score rises to 0.787. The neural network can bend its boundary too, and reaches 0.803.</p>

      <h2 id="features">The nine features</h2>
      <dl class="facts">
        <div><dt>Counts in the text</dt><dd>Conditional verbs such as could or would, hypothetical wording, sentences that start with a command, and obligations such as must or should.</dd></div>
        <div><dt>Share of capitals</dt><dd>How much of the request is in capital letters. It is the best single feature.</dd></div>
        <div><dt>v1 to v4</dt><dd>Four numbers without a description.</dd></div>
      </dl>
      ${figure({ c, id: 'correlation', open: true, src: 'assets/img/projects/llm-refusal-correlation.webp', alt: 'Correlation matrix of the nine features and the target. Almost every value off the diagonal is close to zero.', caption: 'Correlations of the features and the target. The strongest one with the target is the share of capitals, at −0.19. v1 and v2 are close to 0 although the groups above depend on them, because correlation only measures how well a straight line fits.' })}
      ${figure({ c, id: 'histograms', open: true, src: 'assets/img/projects/llm-refusal-histograms.webp', alt: 'Nine histograms, one per feature, split by answered and refused. The two classes overlap in every one.', caption: 'Each feature on its own, split by answered (0) and refused (1). The two classes overlap in all nine.' })}
      ${figure({ c, id: 'pair-plot', open: true, src: 'assets/img/projects/llm-refusal-pair-plot.webp', alt: 'Pair plot of all nine features, a grid of 81 panels with answered requests in blue and refused ones in orange.', caption: 'The whole pair plot, with every pair of the nine features. Select it to see it at full size.' })}

      <h2 id="limits">Choice and limit</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>Every model is scored on the same kind of split: five parts, each with the same share of refusals, and each scored by a model that has not seen it.</dd></div>
        <div><dt>Limit</dt><dd>The network scores 0.901 on the requests it was trained on and 0.803 on the others, so it overfits.</dd></div>
        <div><dt>Not public</dt><dd>The data and the notebook belong to a course, so only the figures and the scores are here.</dd></div>
      </dl>`,
  },

  {
    id: 'wordle-solver',
    title: 'Multi-Paradigm Wordle Puzzle Solver AI Agent',
    headline: 'Which guess tells you the most about a hidden word?',
    area: 'ml',
    year: '2024',
    role: 'Solo project. I wrote the solver, and an AI coding agent wrote the web app',
    team: 'Dr. Michael Cormier wrote the functions that load the words, give the clues and filter the list.',
    tools: ['Python', 'Streamlit'],
    topics: ['information theory', 'search', 'decision making', 'entropy'],
    repo: 'ai-vs-words',
    summary: 'I built an agent that measures every possible guess in bits of information and plays the best one.',
    result: 'It needs 3.81 guesses on average over all 3,264 words it knows, and finds 97.9% of them within six.',
    action: { label: 'Give it a word', href: 'projects/wordle-solver/#try' },
    image: { src: 'assets/img/projects/ai-vs-words.jpg', alt: 'The solver finding the word spike in 4 guesses, with the information gain of each guess', caption: 'The solver finding “spike” in 4 guesses, with the information gain of each guess' },
    links: [
      { label: 'The solver, lines 100 to 163', href: `${pinned.words}/aivswords_backend.py#L100-L163` },
      { label: 'Information gain, lines 166 to 213', href: `${pinned.words}/aivswords_backend.py#L166-L213` },
      { label: 'Repository', href: `${GH}/ai-vs-words` },
    ],
    keywords: ['entropy', 'information gain', 'Shannon', 'bits', 'word game', 'guess', 'intelligent agent', 'heuristic', 'greedy', 'puzzle solver'],
    existing: 'Implemented four AI paradigms (Information-Theoretic, Model-Based, Goal-Based, Utility-Based) using entropy calculations and information gain maximization to achieve optimal 3–5 guess performance. Real-time AI decision-making with time complexity of O(W²L).',
    body: (c) => `
      ${c.wordGame()}

      <h2 id="idea">What a guess is worth</h2>
      <p>If <i>n</i> words are still possible and equally likely, the uncertainty is log<sub>2</sub> <i>n</i> bits. For a guess, the solver sorts these words by the clue each of them would give. The expected gain is the uncertainty now, minus the average uncertainty in those groups.</p>
      ${c.display('\\mathrm{IG}(g) = H(X) - \\sum_{c} \\frac{|X_c|}{|X|}\\, H(X_c), \\qquad H(X) = \\log_2 |X|')}
      <p>One bit halves the list. As a first guess “rates” is worth ${c.verified.words.openers.rates.toFixed(2)} bits, like halving the list six times. “fuzzy” is worth only ${c.verified.words.openers.fuzzy.toFixed(2)}.</p>
      ${c.openerChart()}
      ${code({
        caption: 'The average over the groups, from simulate_guess_patterns.',
        href: `${pinned.words}/aivswords_backend.py#L193-L201`,
        text: `weighted_subset_entropy = 0
for subset in pattern_counts.values():
    prob = len(subset) / len(X)
    subset_entropy = calculate_entropy(subset)
    weighted_subset_entropy += prob * subset_entropy

information_gained = information_gain(E_initial, weighted_subset_entropy)`,
      })}

      <h2 id="results">Every word it knows</h2>
      <p>To see what the choice of guess is worth, the program played all ${c.verified.words.words.toLocaleString('en')} words. The comparison uses the same clues and the same filter, but picks any word that still fits. Choosing by information saves about half a guess per game, and leaves ${((1 - c.verified.words.solver.within_6) * 100).toFixed(1)}% of the words unsolved after six guesses instead of ${((1 - c.verified.words.random.within_6) * 100).toFixed(1)}%.</p>
      ${c.guessChart()}

      <h2 id="agent">Four views of one agent</h2>
      <dl class="facts">
        <div><dt>Information-theoretic</dt><dd>It measures each guess in bits.</dd></div>
        <div><dt>Model-based</dt><dd>It keeps the list of words that are still possible, and updates it after every clue.</dd></div>
        <div><dt>Goal-based</dt><dd>It plays until it finds the word.</dd></div>
        <div><dt>Utility-based</dt><dd>Between two possible guesses, it plays the one with the higher expected gain.</dd></div>
      </dl>

      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>It only guesses words that can still be the answer, so any guess can win.</dd></div>
        <div><dt>Trade-off</dt><dd>It compares every possible guess with every possible answer, more than ten million pairs on the first turn. The web app looks at the first 100 words only, to stay quick. That is why it opens with “aloes” in the pictures below, and not with “rates”.</dd></div>
        <div><dt>Failure case</dt><dd>“wines” takes ten guesses, the most of any word. After two guesses, eight words that end in “ines” are left, and each further guess rules out one. A word that contains several of their first letters would rule out more at once, but it cannot be the answer, so the solver never plays it.</dd></div>
        <div><dt>Not quite Wordle</dt><dd>The clue marks a repeated letter every time it occurs in the word. Wordle marks it only as often as the answer contains it.</dd></div>
      </dl>

      <h2 id="app">The app</h2>
      <p>The Streamlit app plays one guess at a time and shows how the list shrinks. An AI coding agent wrote this web app and the README. The solver behind it is mine. These are the two pictures in the repository.</p>
      <div class="pair">
        ${figure({ c, id: 'app-start', open: true, src: 'assets/img/projects/ai-vs-words-start.webp', alt: 'The app before the first guess. The word is spike, 3,264 words are possible and the entropy is 11.67 bits. A bar chart counts the possible words by first letter, with s far ahead.', caption: 'Before the first guess: 3,264 possible words, or 11.67 bits. More of them begin with s than with any other letter.' })}
        ${figure({ c, id: 'app-end', open: true, src: 'assets/img/projects/ai-vs-words-end.webp', alt: 'The app after four guesses: aloes, spine, spice and spike. The list shrinks from 3,264 words to 56, 4 and 3. The game is solved and the entropy is 0.', caption: 'Solved in four guesses. The table shows the clue, the words that were left and the information gain of each guess.' })}
      </div>
      ${c.reproduce('python3 site/checks/verify_python.py', 'Plays all words with the original Python code and records the results shown here. The tests check that the version on this page makes the same guesses.')}`,
  },

  {
    id: 'bayesian-inference',
    title: 'Bayesian inference in NumPy',
    headline: 'A delivery arrived late. How likely was a warehouse backlog?',
    area: 'math',
    year: '2024',
    role: 'Solo project',
    tools: ['Python', 'NumPy'],
    topics: ['Bayesian networks', 'probability', 'variable elimination'],
    repo: 'VariableEliminationAlgorithm',
    summary: 'I implemented Bayesian inference in NumPy. In this example, the dispatch record is missing. My code accounts for both possible dispatch states to estimate how likely a backlog was.',
    action: { label: 'Change the delivery status', href: 'projects/bayesian-inference/#example' },
    links: [
      { label: 'Elimination loop, lines 57 to 84', href: `${pinned.bayes}#L57-L84` },
      { label: 'The NumPy sum, line 196', href: `${pinned.bayes}#L196` },
      { label: 'Repository', href: `${GH}/VariableEliminationAlgorithm` },
    ],
    keywords: ['posterior', 'prior', 'conditional probability', 'hidden variable', 'marginalize', 'missing data', 'late delivery', 'sum out', 'Bayes'],
    existing: 'Implemented the Variable Elimination Algorithm for Bayesian Networks to compute probability distributions with evidence, enabling efficient probabilistic inference in complex networks.',
    body: (c) => `
      ${c.backlog()}

      <h2 id="code">The principle in the code</h2>
      <p>When a variable was not observed, the code multiplies the tables that mention it and adds up over its possible values. That is the sum in the formula above, and it is one line of NumPy.</p>
      ${code({
        caption: 'From marginalize. The axis is the variable to add over.',
        href: `${pinned.bayes}#L196`,
        text: 'f_mar = np.sum(factor, axis=dimension_to_marginalize, keepdims=True)',
      })}
      <dl class="facts">
        <div><dt>Assumption</dt><dd>Late delivery depends on the backlog only through dispatch. That is what the missing arrow from backlog to delivery says.</dd></div>
        <div><dt>What follows</dt><dd>The dispatch state can be added out on its own, before anything else is multiplied in.</dd></div>
        <div><dt>In the implementation</dt><dd>The loop multiplies only the tables that contain the variable being removed, so it never builds the full table of every combination.</dd></div>
      </dl>
      ${note('The delivery example is a new illustration made for this page. The code is from 2024 and works on any discrete network. The example is not taken from its history.')}

      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd><code>keepdims=True</code>. A removed variable stays as an axis of size 1, so NumPy can multiply any two tables without extra bookkeeping.</dd></div>
        <div><dt>Trade-off</dt><dd>Every table must list every variable, even the ones it does not use. That gets clumsy with many variables.</dd></div>
        <div><dt>Failure case</dt><dd>The caller chooses the elimination order. A poor order gives the same answer but can create very large tables on the way, and the code does not look for a better one.</dd></div>
      </dl>
      ${c.reproduce('python3 site/checks/verify_python.py', 'Runs the original code on this example, lists every outcome by hand and checks that both give 20.0%, 55.6% and 12.2%.')}`,
  },

  {
    id: 'gravitational-lens',
    title: 'Gravitational Lens Mass Estimation (Kaggle)',
    headline: 'Estimating the mass of a gravitational lens from a noisy picture',
    area: 'ml', year: '2026', role: 'Solo, graduate course. I directed AI tools, which wrote the code',
    tools: ['Python', 'PyTorch', 'U-Net', 'ResNet'], topics: ['computer vision', 'regression', 'astronomy'],
    summary: 'I directed AI tools to build a model that finds the lens in a noisy picture and estimates its mass.',
    result: 'Its error on the public leaderboard was 0.019, which ranked 2nd. Always predicting the mean gives 0.129.',
    brief: 'I directed AI tools to build a U-Net and ResNet pipeline. Mean absolute error of 0.019, and 2nd place on the public leaderboard.',
    existing: 'Solo, graduate course. Directed AI tools to build a two-stage PyTorch U-Net/ResNet pipeline; ran GPU training and chose approaches, reaching 0.019 MAE vs. 0.129 mean baseline (ranked 2nd on the public leaderboard).',
    image: { src: 'assets/img/projects/lens-predicted-vs-true.svg', alt: 'Predicted against true mass for 400 lenses. Most points lie close to the diagonal.', caption: 'Predicted against true mass for 400 lenses that the model never trained on' },
    keywords: ['deep learning', 'mean absolute error', 'MAE', 'leaderboard', 'competition', 'validation', 'overfitting', 'dex', 'convolutional neural network', 'AI-assisted'],
    body: (c) => `
      ${figure({ c, id: 'predictions', lazy: false, open: true, src: 'assets/img/projects/lens-predicted-vs-true.svg', alt: 'Predicted against true mass for 400 lenses. Most points lie close to the diagonal, and a few are far from it.', caption: 'Predicted against true mass for 400 lenses that the model never trained on. On the dashed line, the prediction is exact. Drawn in December 2026 by running the saved models again.' })}
      <p>The mass is measured as log<sub>10</sub> of the number of solar masses, and so is the error. An error of 0.019 means a factor of 10<sup>0.019</sup>, or about 4.5% of the mass.</p>
      ${table({
        caption: 'Mean absolute error, where lower is better',
        head: ['Approach', '400 held-out lenses', 'Public leaderboard'],
        numeric: [1, 2],
        rows: [['Always predict the mean', '0.125', '0.129'], ['Final model', '0.020', '0.019']],
      })}

      <h2 id="who">Who did what</h2>
      <dl class="facts">
        <div><dt>AI tools</dt><dd>ChatGPT wrote the first pipeline and Claude the final notebook.</dd></div>
        <div><dt>Me</dt><dd>I directed them, ran the training on a GPU, and chose the approaches and the submissions.</dd></div>
      </dl>

      <h2 id="how">Two steps</h2>
      <p>The training pictures are clean and centred. The test pictures are noisy, and the lens is moved by up to 10 pixels. So a U-Net first finds the centre of the lens among 441 positions. Then three ResNets estimate the mass from a crop around it, and their answers are averaged over flips, turns and the 10 most likely centres.</p>

      <h2 id="limits">Choice and limit</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>The 400 lenses were set aside before any copies were made for training, so no picture of them could leak into it.</dd></div>
        <div><dt>Limit</dt><dd>Training for longer made the result worse, because the networks memorised the 1,600 lenses they learned from.</dd></div>
        <div><dt>Not public</dt><dd>The pictures and the notebooks belong to a course, so only the results are here.</dd></div>
      </dl>`,
  },

  {
    id: 'regression-experiments',
    title: 'Regression experiments',
    headline: 'With ten data points, does a more flexible model predict better?',
    area: 'data',
    year: '2024',
    role: 'Solo project',
    team: 'Dr. Michael Cormier wrote the data generation functions.',
    tools: ['Python', 'PyTorch', 'Matplotlib'],
    topics: ['linear regression', 'overfitting', 'regularization', 'model selection'],
    repo: 'MultivariateRegression',
    summary: 'I compared a straight line with a degree-4 polynomial on ten noisy points. The polynomial fitted the training points better and predicted new points worse.',
    action: { label: 'Compare the errors', href: 'projects/regression-experiments/#comparison' },
    image: { src: 'assets/img/projects/regression-overfit.png', alt: 'Ten test points around a rising line. The straight line follows them closely. The degree-4 curve strays from them near both ends.', caption: 'Plot 4 from the repository' },
    links: [
      { label: 'The experiment, lines 658 to 702', href: `${pinned.regression}/src/multivariate_linear_regression.py#L658-L702` },
      { label: 'Closed-form solution, line 233', href: `${pinned.regression}/src/multivariate_linear_regression.py#L233` },
      { label: 'Repository', href: `${GH}/MultivariateRegression` },
    ],
    keywords: ['mean squared error', 'MSE', 'polynomial', 'ridge', 'L2', 'gradient descent', 'test error', 'validation', 'generalization', 'small data'],
    existing: 'Developed a machine learning framework from mathematical foundations, implementing gradient descent optimization, L2 regularization (Ridge), and closed-form solutions using PyTorch and NumPy. Conducted systematic experimental analysis across 5 dimensions demonstrating theoretical ML concepts in practice.',
    body: (c) => `
      <h2 id="comparison">What the comparison showed</h2>
      ${table({
        caption: 'Mean squared error, lower is better. Ten synthetic points from y = 4.2x − 6 with noise of standard deviation 2.5, and ten new points for the test.',
        head: ['Model', 'Training points', 'New points'],
        rows: [
          ['Straight line, gradient descent', '4.07', '6.98'],
          ['Degree-4 polynomial, closed form', '2.97', '15.57'],
        ],
        numeric: [1, 2],
      })}
      ${figure({ c, src: 'assets/img/projects/regression-overfit.png', id: 'overfit', alt: 'Ten test points around a rising line. The straight line follows them closely. The degree-4 curve strays from them near both ends.', caption: 'Plot 4 from the repository, unchanged. Red is the straight line, blue the polynomial, green the function that generated the data. The blue curve strays furthest from the new points near both ends.' })}
      <p>With this little data, the extra freedom went into following the noise. The straight line is the model to keep.</p>

      <h2 id="limits">What this one plot cannot show</h2>
      <p>It is a single random draw with no fixed seed, and the polynomial was also fitted on the three validation points. So the comparison was repeated for this page with ${c.verified.degree.draws.toLocaleString('en')} new draws, giving both models the same ten points. The line had the lower test error in ${c.verified.degree.line_better.toLocaleString('en')} of them. The median test error was ${c.verified.degree.median_test_mse.line} for the line and ${c.verified.degree.median_test_mse.degree_4} for the polynomial.</p>
      <dl class="facts">
        <div><dt>Choice</dt><dd>Solve the polynomial in closed form. It removes the learning rate from the comparison, so the difference comes from the model.</dd></div>
        <div><dt>Trade-off</dt><dd>The closed form needs a matrix inverse, which gets expensive with many features. Gradient descent does not.</dd></div>
        <div><dt>Failure case</dt><dd>The next plot in the repository adds L2 regularization on a different random draw, so the two plots cannot be compared number by number.</dd></div>
      </dl>
      ${c.reproduce('python3 site/checks/verify_python.py', 'Repeats the comparison with 2,000 draws. This part is a new NumPy check and does not use the original PyTorch code.')}`,
  },

  {
    id: 'processor-analysis',
    title: 'Statistical Analysis of AMD and Intel Processors',
    area: 'data', year: '2023', role: 'Undergraduate course project',
    tools: ['Python'], topics: ['statistics', 'data cleaning', 'linear regression', 'hypothesis testing'],
    repo: 'CPUs',
    links: [{ label: 'Report (PDF)', href: `${GH}/CPUs/blob/master/Analysis_of_AMDs_and_Intels_Processors.pdf` }],
    brief: 'How cores, threads, clock speeds and heat output changed in more than 2,600 processors, with t-tests and regression.',
    existing: 'Course project in Python. Cleaned and combined datasets covering more than 2,600 AMD and Intel processors launched from 1999 to 2021, then charted how cores, threads, clock speeds, and heat output changed over time. Measured correlations between the specifications, compared the two companies with t-tests, and projected trends with least-squares linear regression adapted from course code.',
    image: { src: 'assets/img/projects/cpu-cores-threads.png', alt: 'Line chart of average cores and threads per processor by launch year, 1999 to 2021, rising from 1 of each to about 12 cores and 23 threads', caption: 'Average cores and threads per processor by launch year' },
    keywords: ['CPU', 't-test', 'correlation', 'TDP', 'least squares', 'trend', 'AMD', 'Intel', 'processor'],
  },

  {
    id: 'object-detection-educator',
    title: 'AI Object Detection Framework & Educational Tool',
    area: 'ml', year: '2024', role: 'Developer, supported by a $4,000 TD Ignite Grant. I came up with the guessing game and wrote its backend. An AI coding agent wrote the web and desktop interfaces and the README',
    tools: ['Python', 'YOLOv10', 'Flask', 'Streamlit', 'Tkinter'], topics: ['computer vision', 'education', 'translation'],
    repo: 'object-detection-educator',
    brief: 'I put YOLOv10 behind a Flask service, and came up with a guessing game for learning languages. Funded by a $4,000 grant.',
    existing: 'Grant-funded entrepreneurial venture supported by Mount Allison University. Implemented YOLOv10 object detection with a Flask backend, Streamlit web interface, and Tkinter GUI, the last two written by an AI coding agent. Built image/video detection workflows and a multilingual educational game using translated object names.',
    image: { src: 'assets/img/projects/object-detection-demo.jpg', alt: 'Annotated detections from the tool: a cell phone and two laptops, each with a confidence score', caption: 'Detections from the tool, each with a confidence score' },
    keywords: ['language learning', 'web app', 'API', 'video'],
  },

  {
    id: 'graduate-coursework',
    title: 'Graduate ML & Data Science Coursework',
    area: 'ml', year: '2026', role: 'Graduate coursework',
    tools: ['Python', 'PyTorch', 'NumPy', 'Gymnasium', 'MuJoCo'], topics: ['reinforcement learning', 'sentiment analysis', 'classification'],
    brief: 'PPO, policy gradients, LIME explanations, and classic classifiers written in NumPy.',
    existing: 'Implemented REINFORCE, PPO’s clipped objective, and a learned value baseline in a course framework; PPO reached a return of 1,420 on HalfCheetah where vanilla policy gradient failed to learn. Wrote preprocessing and LIME explanations for a naive Bayes sentiment classifier on 50,000 reviews (87% accuracy). Implemented k-NN, Gaussian Bayes, logistic regression, perceptrons, decision trees, and random forests in NumPy from starter code, and hand-coded single-layer backpropagation without autograd.',
    image: { src: 'assets/img/projects/graduate-ml-coursework.svg', alt: 'Illustration of a multilayer neural network', caption: 'Illustration of a multilayer neural network' },
    keywords: ['policy gradient', 'neural network', 'backpropagation', 'LIME', 'NLP'],
  },

  {
    id: 'room-scanner',
    title: 'Raspberry Pi room scanner',
    headline: 'A detection box becomes a phrase that says where the object is',
    area: 'ml',
    year: '2024',
    role: 'Lead developer',
    team: 'Ryan Budd contributed to the software. Ryan Budd and Yuezun Shan worked on the hardware design with me.',
    tools: ['Python', 'YOLOv10', 'Flask', 'Raspberry Pi', 'GPIO'],
    topics: ['computer vision', 'embedded systems', 'accessibility', 'text to speech'],
    repo: 'room-scanner-rpi',
    summary: 'Naming the objects in a room does not tell a blind person where they are. I wrote the rule that turns a detection box into a phrase such as “in front of the camera and at the center of the view”.',
    action: { label: 'Inspect the position code', href: `${pinned.scanner}#L10-L36` },
    links: [
      { label: 'Position function, lines 10 to 36', href: `${pinned.scanner}#L10-L36` },
      { label: 'Spoken summary, lines 38 to 90', href: `${pinned.scanner}#L38-L90` },
      { label: 'What the detector sends, lines 169 to 174', href: `${pinned.detector}#L169-L174` },
      { label: 'Repository', href: `${GH}/room-scanner-rpi` },
    ],
    keywords: ['bounding box', 'position', 'thirds', 'spoken', 'voice', 'blind', 'distance', 'speech', 'sound', 'object location'],
    existing: 'Engineered an embedded room scanning system integrating YOLOv10 computer vision with custom hardware circuits (GPIO, LED indicators, push-button controls) on Raspberry Pi. Developed real-time voice feedback for object detection to provide guidance for blind individuals, with both hardware and software debouncing and full schematic documentation.',
    body: (c) => `
      ${c.scanner()}

      <h2 id="fault">What the published program still gets wrong</h2>
      <p>The rule is right, but the real box never reaches it. The detector sends each box under the name <code>box</code> and leaves out the size of the picture. The main program <a href="${pinned.scanner}#L59-L65">looks for</a> <code>bounding_box</code>, <code>image_width</code> and <code>image_height</code>, finds none of them, and falls back to zeros.</p>
      <p>So the device names each object and then always says “to the left of the camera and towards the top of the view”. For a chair at the bottom right, the rule gives “${c.verified.scanner.program.rule}”. The check below runs both original files together and records the two sentences. The repair is to use one name for the box, unpack it, and send the picture size with it.</p>

      <h2 id="how">How the phrase is chosen</h2>
      <p>A detection box is four numbers. My function takes the centre of the box, compares it with the lines one third and two thirds of the way across the picture, and does the same from top to bottom. That gives nine possible phrases.</p>
      ${code({
        caption: 'The horizontal half of calculate_position. The vertical half works the same way.',
        href: `${pinned.scanner}#L18-L26`,
        text: `x_center = (bbox[0] + bbox[2]) / 2

horizontal = (
    "to the left of the camera" if x_center < image_width / 3 else
    "to the right of the camera" if x_center > 2 * image_width / 3 else
    "in front of the camera"
)`,
      })}
      <p>Both comparisons are strict, so a centre exactly on a line counts as the middle. An automated test compares this page with the original Python for ${c.verified.scanner.cases.length} boxes, on every boundary and one pixel to each side of it.</p>

      <h2 id="distance">Why it cannot measure distance</h2>
      <p>Only the centre of the box is used. A small box and a box ten times wider get the same phrase if they share a centre, so the phrase says which direction to face and nothing about how far to walk. A single camera image does not contain the distance either, unless the real size of the object is known.</p>

      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>Three regions each way. A listener can act on “to the left”, while exact coordinates would take longer to hear than to use.</dd></div>
        <div><dt>Trade-off</dt><dd>An object that sits near a line can switch phrases when the camera moves slightly.</dd></div>
        <div><dt>Failure case</dt><dd>A wide object is described by its centre alone. A table that fills the picture is “in front of the camera”, even if one end touches the left edge.</dd></div>
      </dl>

      <h2 id="mine">What I wrote and what I integrated</h2>
      <p>YOLOv10 is a pretrained model by its authors at Tsinghua University. I did not train it. I integrated it so that the scanner starts with the smallest version and moves to a larger one only when a detection falls below a confidence of 0.25. I also wrote the camera and button handling, the request to the detector, the position phrases and the spoken summary. An AI coding agent wrote the README.</p>
      <p>The repository has no accuracy measurements for the finished device. The next useful test would be a set of labelled room photos, with the phrase and the detected object scored separately.</p>
      ${c.reproduce('python3 site/checks/verify_python.py', 'Downloads the original code, runs the rule on every boundary case, runs the detector’s reply through the main program, and records the results this page must match.')}`,
  },

  {
    id: 'document-search',
    title: 'Document search',
    headline: 'Finding a stored PDF by what it says',
    area: 'software',
    year: '2025',
    role: 'Content search, storage layer and technical lead',
    team: 'Team of 3 with Abdullah Elashy and Peter MacAulay, for a software design course.',
    tools: ['Java', 'PostgreSQL', 'JDBC', 'PDFBox', 'Gradle'],
    topics: ['information retrieval', 'databases', 'MVC architecture', 'regular expressions'],
    repo: 'Document-Search-and-Management-System',
    summary: 'A file name rarely says what is inside the file. I wrote the search that opens every stored PDF, extracts its text and returns the files that match.',
    result: 'In a test run with two documents, the query “warehouse backlog” returned the report that contains those words, although its name does not.',
    action: { label: 'Follow a query through the code', href: 'projects/document-search/#path' },
    image: { src: 'assets/img/projects/document-search.jpg', alt: 'The start screen of the program in a terminal, with options to upload, search and quit.', caption: 'Start screen of the program' },
    links: [
      { label: 'searchByContent, lines 247 to 296', href: `${pinned.docsearch}/model/DatabaseConnection.java#L247-L296` },
      { label: 'Repository', href: `${GH}/Document-Search-and-Management-System` },
    ],
    keywords: ['full text search', 'PDF', 'query', 'content search', 'command line', 'BYTEA', 'code review', 'collaboration'],
    existing: 'Architected a decoupled MVC system using Dependency Injection to orchestrate state management, combined PostgreSQL’s tsvector with a custom Java-based regex engine for deep PDF content analysis. Served as Technical Lead managing Agile/Scrum workflow, Git best practices, and CI/CD pipelines (Gradle).',
    body: (c) => `
      <h2 id="path">A query, from the prompt to the matching file</h2>
      <p>This is a run with two small sample PDFs, <code>shift-report.pdf</code> and <code>safety-checklist.pdf</code>. Only the first one contains the words “warehouse backlog”.</p>
      ${code({
        caption: 'Terminal output of the content search, 23 December 2026. Empty lines and log messages are left out.',
        text: `+----------------------------------------------------------------------+
|                          === Search Bar ===                          |
+----------------------------------------------------------------------+
| Current input = warehouse backlog                                    |
+----------------------------------------------------------------------+
+----------------------------------------------------------------------+
|                           === Results ===                            |
+----------------------------------------------------------------------+
| 1. shift-report.pdf                                                  |
+----------------------------------------------------------------------+`,
      })}
      <ol class="path">
        <li>The search controller passes the query to <a href="${pinned.docsearch}/model/DatabaseConnection.java#L247">searchByContent</a>.</li>
        <li>The method reads each stored document from PostgreSQL and turns the bytes back into a file.</li>
        <li>PDFBox extracts the text, and <a href="${pinned.docsearch}/model/DatabaseConnection.java#L304-L308">regularExpressionMatches</a> looks for the query, ignoring upper and lower case.</li>
        <li>The names of the matching files go back to the results screen, where they can be downloaded or removed.</li>
      </ol>

      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>Extract the text at search time. Nothing extra is stored, and the text can never be out of step with the file.</dd></div>
        <div><dt>Trade-off</dt><dd>Every search reads every PDF again. I noted in the code that extracting the text during upload would be much faster.</dd></div>
        <div><dt>Failure case</dt><dd>The query is treated as a regular expression. Searching for <code>(draft</code> stops the program with a syntax error, because the bracket is never closed. Escaping the query with <code>Pattern.quote</code> would fix it.</dd></div>
      </dl>

      <h2 id="collaboration">Working from a teammate’s review</h2>
      <p>Abdullah asked for the general <code>Viewable</code> type to be replaced. I changed the main controller to use <a href="${GH}/Document-Search-and-Management-System/commit/e13c7d176e76212a5fb35c501ec84d7f4c42a7b5">the concrete screen classes</a>, and the change was <a href="${GH}/Document-Search-and-Management-System/commit/5351664bae0dfbe4c486038e85ff88a22e265382">merged that day</a>. Later, Peter built on my content search with a check that skips files that are not PDFs. He also wrote the search by file name.</p>
      ${c.reproduce(`git clone https://github.com/faycalki/Document-Search-and-Management-System
cd Document-Search-and-Management-System
javac -cp ".:lib/*" -sourcepath src/main/java -d bin \\
  src/main/java/com/github/comp4721f25/teamprojectgroup3/ApplicationController.java
java -cp "bin:lib/*" com.github.comp4721f25.teamprojectgroup3.ApplicationController \\
  jdbc:postgresql://localhost:5432/ USER PASSWORD`, 'Needs Java 17 or later and a local PostgreSQL server. Tested on Linux on 23 December 2026.')}`,
  },

  {
    id: 'rsa-encryption',
    title: 'RSA encryption and primality testing',
    headline: 'Generating RSA keys means finding primes, and that needs a test that is hard to fool',
    area: 'math',
    year: '2021',
    role: 'Solo project',
    tools: ['Python'],
    topics: ['cryptography', 'primality testing', 'number theory'],
    repo: 'RSA_Encryption_and_decryption',
    summary: 'An RSA key starts from two primes. My key generator draws random odd numbers and keeps the ones that pass Miller’s test, which I wrote from its mathematical description.',
    action: { label: 'Read the primality test', href: `${pinned.rsa}/Modules/primality_tester_impl.py#L58-L118` },
    image: { src: 'assets/img/projects/rsa-demo.png', alt: 'The program generating RSA keys and encrypting a message', caption: 'The program generating keys and encrypting a message' },
    links: [
      { label: 'Miller’s test, lines 58 to 118', href: `${pinned.rsa}/Modules/primality_tester_impl.py#L58-L118` },
      { label: 'Where the key generator calls it, lines 30 to 41', href: `${pinned.rsa}/RSA_Encryption_backend.py#L30-L41` },
      { label: 'Repository', href: `${GH}/RSA_Encryption_and_decryption` },
      { label: 'Primality checker on its own', href: `${GH}/primality_test_using_millers_test` },
      { label: 'Euclidean algorithm for several integers', href: `${GH}/Euclidean_Algorithm_for_two_or_more_numbers` },
    ],
    keywords: ['public key', 'Miller test', 'Fermat test', '561', 'modular exponentiation', 'totient', 'Bézout', 'Euclidean algorithm', 'greatest common divisor'],
    existing: 'Implemented RSA cryptographic algorithm from mathematical foundations, including key generation, modular exponentiation, and Euler’s totient function. Supports both file and string encryption/decryption with Unicode numeral representation and configurable security levels.',
    body: (c) => `
      <h2 id="fermat">Why Fermat’s test is not enough</h2>
      <p>Fermat’s test raises a base to the power n − 1 and looks for a remainder of 1. Primes always pass. The composite number 561 passes too, for every base that shares no factor with it. <a href="${c.u('math/fermat-561/')}">I proved that one prime at a time</a>.</p>
      ${c.fermatFigure({ id: 'fermat-vs-miller' })}
      <p>Miller’s test also looks at the square roots on the way to that power, and 561 rarely survives that. With each of the 320 possible bases, my code from 2021 accepts 561 for only 10 of them.</p>
      ${note('The key generator uses Miller’s test. The proof about 561 is a separate piece of work from my notes, and the figure is a new illustration that connects the two.')}
      <h2 id="choice">Choice, trade-off and failure</h2>
      <dl class="facts">
        <div><dt>Choice</dt><dd>A random test. Each random base accepts a composite number at most one time in four, so more bases make a mistake quickly less likely.</dd></div>
        <div><dt>Trade-off</dt><dd>The answer “prime” is never certain. The answer “not prime” always is.</dd></div>
        <div><dt>Failure case</dt><dd>The code computes the whole power before taking the remainder, so it is only practical for small primes. Python’s <code>pow(base, exponent, n)</code> reduces at every step and would allow real key sizes. This is a learning project, not a library to protect data with.</dd></div>
      </dl>
      ${c.reproduce('python3 site/checks/verify_python.py', 'Runs both tests on 561 for all 320 bases.')}`,
  },

  {
    id: 'game-of-life',
    title: 'Conway’s Game of Life (Sparse Matrices)',
    area: 'math', year: '2025', role: 'Solo project',
    tools: ['Python', 'Matplotlib'], topics: ['sparse matrices', 'linear algebra', 'simulation'],
    repo: 'conways-game-of-life',
    existing: 'Implemented Conway’s Game of Life in Python using matrix-vector operations and sparse matrices: vectorizes the grid, builds the neighbor matrix in compressed sparse row (CSR) format, and updates each generation from the resulting neighbor counts, with the matrix operations implemented without NumPy or SciPy and the simulation displayed with Matplotlib.',
    image: { src: 'assets/img/projects/conways-game-of-life.jpg', alt: 'The simulation running on a glider gun', caption: 'The simulation running on a glider gun' },
    video: 'assets/img/projects/conways-game-of-life.mp4',
    keywords: ['CSR', 'cellular automaton', 'glider gun', 'matrix vector'],
  },

  {
    id: 'dreamy-pastures',
    title: 'Dreamy Pastures (Multiplayer Board Game Engine)',
    area: 'software', year: '2024', role: 'Developer',
    team: 'With Peter Jack MacAulay. Based on the board game “Sheepy Time”.',
    tools: ['Java', 'JUnit'], topics: ['object-oriented design', 'design patterns', 'UML'],
    repo: 'Dreamy-Pastures',
    existing: 'Collaboratively developed a local multiplayer board game in Java supporting up to 4 concurrent players with real-time state synchronization and turn-based game logic, demonstrating OOP Design Patterns and extensive UML Documentation.',
    image: { src: 'assets/img/projects/dreamy-pastures.jpg', alt: 'Dreamy Pastures Board Game Engine', caption: 'The game board', contain: true },
    keywords: ['turn-based', 'local multiplayer'],
  },

  {
    id: 'design-patterns',
    title: 'Design Patterns Library',
    area: 'software', year: '2024', role: 'Solo project',
    tools: ['Java', 'UML'], topics: ['design patterns', 'object-oriented design'],
    repo: 'OOP-Design-Patterns',
    existing: 'Created detailed library of OOP design patterns with UML diagrams and implementations, aligning with best practices.',
    image: { src: 'assets/img/projects/oop-design-patterns.svg', alt: 'UML class diagram of the Composite pattern', caption: 'UML class diagram of the Composite pattern' },
    keywords: ['composite', 'builder', 'class diagram'],
  },

  {
    id: 'floris-evolved',
    title: 'Floris Evolved',
    area: 'games', year: '2015–2019', role: 'Co-founder and developer',
    tools: ['MBScript', 'Python'], topics: ['networking', 'open source', 'community'],
    steam: 'floris',
    existing: ['Co-founder & developer of a full-scale software system overhaul, with extremely positive reception from the users. Also involves networking changes to implement co-operative play',
      'As co-founder and developer of Floris Evolved, a major overhaul for Mount & Blade: Warband, I played a critical role in transforming the original game into a new and exciting experience. With 119,000+ active unique subscribers on Steam and 600,000 distinct visitors and overwhelmingly positive ratings, the project was a resounding success.'],
    image: { src: 'assets/img/project2.jpg', alt: 'Floris Evolved', caption: 'Floris Evolved for Mount & Blade: Warband' },
    links: [
      { label: 'Steam Workshop', href: 'https://steamcommunity.com/sharedfiles/filedetails/?id=582428582' },
      { label: 'Mod DB', href: 'https://www.moddb.com/mods/floris-evolved' },
      { label: 'Nexus Mods', href: 'https://www.nexusmods.com/mbwarband/mods/6019/' },
    ],
    keywords: ['Mount & Blade', 'Warband', 'mod', 'video game', 'co-operative'],
  },

  {
    id: 'medieval-conquests',
    title: 'Medieval Conquests',
    area: 'games', year: '2015–2019', role: 'Founder and lead developer',
    tools: ['MBScript', 'Python'], topics: ['networking', 'open source', 'community'],
    steam: 'medieval', repo: 'medieval-conquests',
    existing: ['Medieval Conquests is a Medieval Ages complete overhaul for Mount & Blade: Warband, taking players back to the 13th century with a fresh new campaign and an improved networking code re-structure for viable co-operative gaming.',
      'Founder & lead developer of a massive open source project -- spanning the medieval ages, involving tens of thousands of custom code and assets, including networking code.'],
    image: { src: 'assets/img/mc.png', alt: 'Medieval Conquests', caption: 'Medieval Conquests logo', contain: true },
    links: [
      { label: 'Steam Workshop', href: 'https://steamcommunity.com/sharedfiles/filedetails/?id=770266833' },
      { label: 'Mod DB', href: 'https://www.moddb.com/mods/medieval-conquests' },
      { label: 'Nexus Mods', href: 'https://www.nexusmods.com/mbwarband/mods/6128' },
    ],
    keywords: ['Mount & Blade', 'Warband', 'mod', 'video game', 'co-operative'],
  },

  {
    id: 'tainted-paths',
    title: 'Tainted Paths',
    area: 'games', year: '2015–2019', role: 'Lead developer, 50+ volunteers',
    tools: ['MBScript', 'Python'], topics: ['project leadership', 'open source', 'community'],
    steam: 'tainted', repo: 'tainted-paths',
    existing: ['Built an open source video game overhaul (modification): spanning over 100,000 lines of custom code with custom assets and managing 50+ volunteers to develop the software, custom assets, delivering a large-scale, with extensive branching logic and content pipelines.',
      'Tainted Paths is a full game modification of Mount & Blade: Warband written with over 100,000 lines of custom code and custom assets, providing a large-scale experience across multiple time periods and continents shaped by player choices.'],
    image: { src: 'assets/img/tp.jpg', alt: 'Tainted Paths', caption: 'Tainted Paths for Mount & Blade: Warband' },
    links: [
      { label: 'Steam Workshop', href: 'https://steamcommunity.com/sharedfiles/filedetails/?id=1302156823' },
      { label: 'Mod DB', href: 'https://www.moddb.com/mods/tainted-paths' },
      { label: 'Nexus Mods', href: 'https://www.nexusmods.com/mbwarband/mods/6206/' },
    ],
    keywords: ['Mount & Blade', 'Warband', 'mod', 'video game', 'volunteers', 'management'],
  },

  {
    id: 'master-server',
    title: 'Centralized Master Server',
    area: 'games', year: '2019', role: 'Solo project',
    tools: ['Python'], topics: ['networking', 'servers'],
    repo: 'master-server-warband',
    existing: 'Architected first-of-its-kind centralized master server for Mount & Blade: Warband, enabling real-time notifications to players without requiring client-side code updates.',
    image: { src: 'assets/img/projects/master-server.svg', alt: 'Illustration of a server connected to players', caption: 'Illustration of a server connected to players' },
    keywords: ['notifications', 'Mount & Blade'],
  },

  {
    id: 'eahi',
    title: 'Expanded Avatar Hand Interactions (EAHI)',
    area: 'games', year: '2022', role: 'Author',
    tools: ['Unity'], topics: ['virtual reality', 'animation'],
    repo: 'EAHI',
    existing: 'EAHI is a framework established by Faycal Kilali with the goal of expanding the functionality of avatars within Virtual Reality software.',
    image: { src: 'assets/img/EAHI.png', alt: 'EAHI', caption: 'EAHI logo', contain: true },
    keywords: ['VR', 'avatar', 'haptics', 'hands'],
  },
];
