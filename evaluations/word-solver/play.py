"""Play the ai-vs-words solver on every word in its own list and compare it with random valid guesses.

Usage: python play.py AI_VS_WORDS_SRC
  AI_VS_WORDS_SRC  the src folder of github.com/faycalki/ai-vs-words

Uses the scoring, clue and filtering functions of that project and writes results.json next to this script.

Playing each word separately repeats the same early turns thousands of times. Words that have given the
same clues so far share one game here, which leaves every guess unchanged.
"""
import collections
import json
import os
import random
import statistics
import sys
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.abspath(sys.argv[1])
SEEDS = range(4)

os.chdir(SOURCE)  # the project loads its word list from a relative path
sys.path.insert(0, SOURCE)
import aivswords_backend as solver  # noqa: E402

WORDS = solver.word_list


def information_gain(guess, candidates):
    return solver.simulate_guess_patterns(guess, candidates)[1]


def best_guess(candidates):
    """The first word with the highest information gain, as in the project's word_ig_solver."""
    return max(candidates, key=lambda word: information_gain(word, candidates))


def remaining(candidates, guess, clue):
    wrong = solver.get_wrong_letters(guess, clue)
    return [word for word in candidates if solver.is_consistent(word, clue, wrong)]


def by_clue(targets, guess):
    groups = collections.defaultdict(list)
    for target in targets:
        groups[solver.check_letters(target, guess)].append(target)
    return groups


def play(candidates, targets, turn):
    """Guesses needed for each target when all of them have given the same clues so far."""
    guess = best_guess(candidates)
    needed = {}
    for clue, group in by_clue(targets, guess).items():
        if clue == guess.upper():
            needed[guess] = turn
        else:
            needed.update(play(remaining(candidates, guess, clue), group, turn + 1))
    return needed


def play_randomly(seed):
    """Baseline: guess any word that still fits the clues."""
    rng = random.Random(seed)
    needed = []
    for target in WORDS:
        candidates, turns = WORDS, 0
        while True:
            guess = rng.choice(candidates)
            turns += 1
            clue = solver.check_letters(target, guess)
            if clue == guess.upper():
                break
            candidates = remaining(candidates, guess, clue)
        needed.append(turns)
    return needed


def summary(needed):
    turns = collections.Counter(needed)
    games = len(needed)
    return {
        "games": games,
        "mean_guesses": round(statistics.mean(needed), 3),
        "share_within_6": round(sum(n for t, n in turns.items() if t <= 6) / games, 4),
        "share_in_3_to_5": round(sum(n for t, n in turns.items() if 3 <= t <= 5) / games, 4),
        "most_guesses": max(turns),
        "games_by_guesses": {t: turns[t] for t in sorted(turns)},
    }


def main():
    with Pool() as pool:
        gains = pool.starmap(information_gain, ((word, WORDS) for word in WORDS), chunksize=50)
        first = WORDS[gains.index(max(gains))]
        needed = {first: 1}
        games = [(remaining(WORDS, first, clue), group, 2)
                 for clue, group in by_clue(WORDS, first).items() if clue != first.upper()]
        games.sort(key=lambda game: -len(game[0]))
        for part in pool.starmap(play, games, chunksize=1):
            needed.update(part)
        baseline = [n for part in pool.map(play_randomly, SEEDS) for n in part]

    results = {
        "words": len(WORDS),
        "first_guess": first,
        "solver": summary(list(needed.values())),
        "random_valid_guess": {"seeds": len(SEEDS), **summary(baseline)},
        "words_over_6_guesses": {w: n for w, n in sorted(needed.items(), key=lambda x: (-x[1], x[0])) if n > 6},
    }
    with open(os.path.join(HERE, "results.json"), "w") as f:
        json.dump(results, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
