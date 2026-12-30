# Hammer & House — Curling

A complete curling match in the browser: you against the CPU skip over
4 ends, 6 stones each. Draw to the button, guard your shot stone, or
take out theirs — then sweep to carry your stone the extra feet.

- Aim with the mouse, hold click to set weight, release to throw
- A / D chooses curl direction; stones bend as they slow
- Sweep with fast mouse movement or SPACE: brushing cuts friction
  and straightens the line, with a visible brush trail
- Real stone physics: friction, curl, elastic take-out collisions
- Hammer (last-stone advantage) passes to the team that did not score
- Procedural WebAudio: granite rumble, clacks, brush swishes
- No dependencies, no network requests; static files under `game/`

Entry for make.fun's "Make the best curling game" bounty.
Serve locally with any static server and open `game/index.html`.
