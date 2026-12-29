# ZZ_SPERANTA
We don't die

# Fire Match
 
Fire Match is a browser game with matchstick puzzles. The player moves matches to fix an equation or to change a shape. The game interface is in Slovak.
 
## Puzzle categories
 
- **Arabic numerals**: correct an equation written with Arabic digits.
- **Roman numerals**: correct an equation written with Roman numerals.
- **Logic brainstorm**: rearrange matches to create a new shape.
 
## Features
 
- Drag and drop with a mouse or a finger
- Hint, solution view, answer check and reset for each level
- Random selection of unplayed levels, with progress saved in `localStorage`
- Video recording of the game board (canvas and `MediaRecorder`)
- Printable worksheet with instructions, match outlines and an encrypted solution
- Motion controls on phones: tilt left to see the solution, shake twice to reset
- Tooltips on hover (desktop) and long press (touch devices)
- Responsive layout for desktops, tablets and phones
 
## Technologies
 
HTML, CSS and vanilla JavaScript. The project also includes a web app manifest and a service worker. No build step is required.

## Project structure
 
```
.
├── index.html          # Start page
├── manifest.json       # Web app manifest
├── pages/
│   ├── menu.html       # Category selection
│   └── level.html      # Game page
├── css/                # Stylesheets
├── js/
│   ├── script.js       # Game logic and printing
│   ├── recorder.js     # Video recording
│   └── sw.js           # Service worker
├── data/
│   └── levels.json     # Level definitions
├── images/
└── fonts/
```

## Running locally
 
The game must be served over HTTP. Opening the HTML files directly (`file://`) does not work, because levels are loaded with `fetch`.
 
```bash
python3 -m http.server 8000
```
 
Then open `http://localhost:8000`.
 
Motion sensors require HTTPS on a phone. On iOS, the player also has to allow sensor access after tapping the sensors button.

## Adding a level
 
Add an object to `data/levels.json`. Each `id` must be unique, and `category` must be `arab`, `rim` or `logic`.
 
Equation level:
 
```json
{
  "id": "arab-05",
  "category": "arab",
  "title": "Rieši úlohu",
  "prompt": "Presuň jednu zápalku tak, aby rovnica platila.",
  "equation": "8 - 4 + 3 = 9",
  "hint": "Vyskúšaj presunúť zápalku v rámci číslice 3.",
  "solutions": ["8 - 4 + 5 = 9", "8 + 4 - 3 = 9"]
}
```
 
In Roman numeral levels, numbers are wrapped in underscores, for example `_VII_ - _VI_ = _XII_`.
 
Logic levels use coordinates instead of an equation:
 
- `initialMatches`: matches in the starting shape, each with `id`, `from` and `to`
- `emptySlots`: positions where a match can be placed
- `solutions`: a list of objects with `moves` (match `id` and its new `from` and `to`)
 
## Browser notes
 
Video format and canvas effects depend on the browser. For example, the darker color of some matches may be missing in recordings made in Safari.