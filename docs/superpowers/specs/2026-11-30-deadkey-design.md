# DEADKEY Design

Status: approved by the user on 2026-11-30. Interface mockups live in `docs/design/` (open the `.dc.html` files for reference; they are static layouts, not game code).

## Intent and why

DEADKEY is a browser typing game where every keystroke fires at zombies, and choosing which letters to type is the strategy. It is for casual players who want a fast arcade run, and for anyone who wants to type faster without doing drills.

The user asked for something unique, fun and about typing skill. Typing shooters like Z-Type reward speed and little else. DEADKEY adds two things they lack: decisions inside the typing itself, and training that targets the keys the player is weakest on.

Feeling to aim for: flow with tension. Fast enough to feel like a hacker, close enough to losing that you never coast.

## Goals, non-goals, anti-goals

Goals
- Typing is the only input, and every key has a visible effect on the very next frame.
- Typing itself contains decisions: which fork to take, which mutation to pick.
- Players quietly train their weakest keys without it feeling like practice.
- A 25 WPM typist can enjoy it and a 65+ WPM typist is still challenged.
- Runs in a desktop browser with no install and no downloaded assets.

Non-goals for version 1
- Mobile or touch input, multiplayer, online accounts or leaderboards.
- Painted or hand-animated sprites (characters are drawn in code first; real sprite art may replace them later behind a swappable interface).
- Word lists in languages other than English.

Anti-goals (a failure even if everything works)
- It feels like a typing test with a zombie skin.
- Mashing the keyboard beats careful typing.
- A player dies because overlapping words were unreadable, not because they were slow.
- Fast typists are bored, or slow typists are crushed.

## Approaches considered

| Option | What it is | Verdict |
| --- | --- | --- |
| A. Polished Z-Type | Original proposal built as written | Rejected: nothing new |
| B. Typing roguelite | Proposal plus between-wave upgrade picks | Kept as a layer inside C |
| C. Prefix-fork combat | Every key narrows all zombies sharing the typed start, instead of locking one target | **Chosen** |

## Core mechanic: prefix-fork combat

Typing narrows the set of live targets. It never commits you to one zombie.

- Buffer: the letters typed since the last kill or clear. Every zombie whose word starts with the buffer is lit and takes a laser hit per keystroke.
- Example: zombies read TRAIN, TRAP, TRASH, BRAIN. Typing T, R, A lights the first three. The next key decides the fork: I keeps TRAIN, P keeps TRAP, S keeps TRASH.
- Kill: completing a word kills only that zombie and clears the buffer. The others lit along the way were knocked back, which buys time but gives no free kills.
- Typo (weapon jam): a key that matches no lit zombie's next letter resets the combo, flashes the wrong letter red and jams input for 0.25 seconds with a metallic click. The typed progress is kept: the player just retypes the right letter (changed 2026-11-30 after the user's play-test: D E wrong-D, then A D still finishes DEAD).
- Escape: Backspace or Esc clears the buffer with no penalty.
- Bomber: completing a Bomber's word explodes it and instantly kills every zombie in the radius.
- Perimeter: a zombie that crosses the breach line damages the perimeter and dies. Perimeter at zero ends the run.
- Lasers only knock back and slow. Only completing a word kills.

## Enemies and word generator

| Enemy | Look | Speed | Word length | Behavior |
| --- | --- | --- | --- | --- |
| Walker | Green zombie | Medium | 4-6 letters | Standard threat, steady knockback |
| Runner | Small, glowing red | Fast | 3-4 letters | Reaches the breach line quickly |
| Brute | Large, armored grey | Slow | 8-12 letters | Heavy knockback resistance, needs sustained typing |
| Bomber | Glowing orange | Medium | 5-6 letters | Explodes on completion, killing nearby zombies |

Word generator: each wave asks for a mix of prefix families (2 to 4 words sharing their first 2 or 3 letters) and lone words.
- No two on-screen words are identical, and none is a prefix of another on-screen word, so a word can always finish.
- Family size and prefix length grow with the wave.
- At least one lone word is always on screen.
- Word tiers (easy, medium, hard) from a curated English list with no offensive words.
- Infected modifier: a zombie carrying a letter from the player's weak keys glows gold and is worth double.

## Between-wave upgrades (mutations)

After each wave the player picks 1 of 3 mutations by typing the mutation's name. Numbers are starting points to tune. Picks last for the run only.

| Mutation | Effect |
| --- | --- |
| Chain Arc | Finishing a word zaps the nearest zombie and throws it back hard |
| Prefix Magnet | Zombies sharing a start drift toward each other |
| Overclock | At combo 10, lasers pierce and hit every zombie in line |
| Slow Field | Zombies inside the inner ring move 30% slower |
| Jam Guard | The first typo each wave does not jam input |
| Long Shot | Words of 8+ letters pay triple |

## Weak-key training and adaptive difficulty

- Per key: correct rate and time after the previous key. The bottom few keys are the weak keys (four tracked at a time).
- Gold words: words with a weak key appear more often, glow gold, score double.
- Run report: keyboard map of slow and error-prone keys and change since last run.
- Stored in the browser's local storage. No account, no server.
- Adaptive difficulty: spawn speed and wave size follow the player's rolling speed over the last 20 words, not just wave number. Wave 1 doubles as calibration. Scores are multiplied by the pressure level.

## Scoring, HUD and feel

- WPM = (correct keystrokes / 5) per elapsed minute. Accuracy = correct / total keystrokes. Combo +1 per word finished without a typo.
- Word score = word length x combo, x2 for a gold word, x pressure level.
- Overdrive: 25 consecutive correct keys charges an EMP on Space that pushes every zombie to the screen edge.
- Each correct key fires a laser in the same frame and plays a pitch that rises along the word; typos get a metallic click; explosions shake the screen. All sounds are synthesized (Web Audio), no audio files.
- Screens: Battle, between-waves pick, run report (see `docs/design/`).

## Technical approach

Plain HTML5 canvas, ES-module JavaScript, Web Audio, static files, no dependencies. Pure logic (matcher, generator, scoring, training, difficulty) has no browser code so it can be unit tested with Node's built-in test runner. Characters are drawn in code behind a swappable sprite interface.

Success criteria: word badges never overlap enough to be unreadable; keystroke to visible laser within one frame (under 16 ms); wave 1 survivable at 25 WPM, wave 10 pushes 65+ WPM typists.

## Calls made by the designer for the user to check

- Lasers only knock back and slow; only completing a word kills.
- No word on screen is a prefix of another.
- Mutations last one run only.
- Plain canvas and JavaScript instead of Phaser.
- Training data in local storage only.
- Version 1 desktop-only and English-only.
- Look follows the user's reference screenshot: neon cyan and green on a dark street.
- Four weak keys tracked at a time.

Open questions: final name (DEADKEY or alternatives); sound on or off at start; run ends at perimeter zero only, or also a fixed final wave.
