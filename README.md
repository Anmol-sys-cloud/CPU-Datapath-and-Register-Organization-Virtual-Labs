# CPU Datapath and Register Organization (Problem 25)

A **Virtual Labs Phase 3** interactive experiment built with **HTML5, CSS3, and vanilla JavaScript** (compatible with GitHub Pages and Vercel).

## Repository Structure
- `index.html`, `css/vlabs-shell.css`, `js/vlabs-shell.js` — Virtual Labs Phase 3 shell reproducing the standard header, breadcrumb, left sidebar, content area, and dark footer.
- `experiment/aim.md` — Experiment objectives.
- `experiment/theory.md` — Single-bus CPU datapath, registers (`R0`–`R3`, `PC`, `MAR`, `MDR`, `IR`, `Y`, `Z`), ALU operations, and RTL notation.
- `experiment/pretest.json` — 5-question Pretest MCQ with validation, scoring, and explanations.
- `experiment/procedure.md` — Step-by-step simulator instructions.
- `experiment/simulation/` — Interactive Single-Bus CPU Datapath Simulator (`index.html`, `css/main.css`, `js/main.js`).
- `experiment/posttest.json` — 5-question Posttest MCQ.
- `experiment/references.md` — Textbooks and references.
- `experiment/contributors.md` — Team contributions.

## Running Locally
Serve the root directory over HTTP (required for `fetch()` of `.md` and `.json` files):
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
