# DEADKEY playtest guide

A real playtest finds what simulations miss. Run it with **3 to 5 people of different typing speeds** (one beginner, one average, one fast). It takes about 15 minutes per person.

## Before you start

- Use a laptop or desktop with a physical keyboard. Clear the game's saved data (or use a private window) so each tester starts fresh.
- Do not explain the game. The point is to see whether the game explains itself.
- Have this sheet open to take notes. Write down what people **do and say**, not what you think they feel.

## The session (about 15 minutes)

| Time | Ask the tester to | Watch for |
|---|---|---|
| 0-2 min | "Open the game and start playing. Think out loud." | Do they find **How to play** or **Learn to type**? Do they read the hand guide? |
| 2-6 min | "Play the first lesson." | Do they understand which key to press? Do they look at their hands? Do they get stars? |
| 6-10 min | "Now try Survive on a level that feels right." | Which level do they pick? Do they notice red danger badges? Do they understand forks (shared first letters)? |
| 10-12 min | "Try the daily challenge." | Do they reach the boss? Do they understand the armour? |
| 12-15 min | "Look around the menus: Progress, Armory, Settings." | Can they find what they want? Do they try to click? Does anything confuse them? |

## Questions to ask at the end

1. What was the game about, in one sentence?
2. When did it feel unfair, if ever?
3. When was it most fun?
4. Was anything hard to read or understand?
5. Would you play again tomorrow? Why or why not?
6. If you could change one thing, what would it be?

## Notes template (copy one per tester)

```
Tester:            Typing speed (if known):       Device / keyboard:
First thing they did:
Lesson 1 result (stars, accuracy, wpm):
Survive level picked:        Wave reached:        How they lost:
Daily: reached the boss? Y/N    Beat it? Y/N
Confusing moments (time + what happened):
Fun moments:
Felt unfair:
Quotes:
Answers to the 6 questions:
```

## After the sessions

- List every problem that **two or more** testers hit. Those come first.
- For each one, write the smallest change that would fix it, then re-test with a new person.
- Compare results with the simulated typist (`npm run balance`). If real players struggle earlier than the simulation, slow that level down.
