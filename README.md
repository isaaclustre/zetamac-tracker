# Zetamac Tracker

A Chrome extension that logs your scores on [Zetamac's arithmetic game](https://arithmetic.zetamac.com) and records per-run and per-equation data for later analysis.

<p align="center">
  <img src="assets/preview1.png" alt="Zetamac Tracker popup" width="350">
</p>

## Features

- **Automatic logging.** Every run on `arithmetic.zetamac.com` is recorded, including runs you abandon part-way (marked `TERMINATED`) and runs that reach the time limit (marked `COMPLETED`).
- **Popup dashboard.** Shows your best score, average solve rate (equations per second), the number of logged runs, and a list of recent sessions with score, duration, and rate.
- **Export Runs.** Downloads in-depth statistics for each run.
- **Export Eqs.** Downloads data on every individual equation you have seen, such as how long it took you to solve it.
- **Clear.** Wipes the stored data from the extension.

## Installation

The extension is not on the Chrome Web Store, so load it as an unpacked extension:

1. Clone the repository:
   ```bash
   git clone https://github.com/isaaclustre/zetamac-tracker.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `zetamac-tracker` folder.
5. Pin the extension from the puzzle-piece menu if you want quick access to the popup.

## Usage

1. Go to [arithmetic.zetamac.com](https://arithmetic.zetamac.com) and play as usual.
2. Click the extension icon to see your stats and recent sessions.
3. Use **Export Runs** or **Export Eqs** to download your data.

## Project structure

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration and permissions |
| `content.js` | Content script that runs on the game page and records runs and equations |
| `popup.html` | Layout and styling of the popup dashboard |
| `popup.js` | Popup logic: computes summary stats and handles export and clear |
| `eqn_stats/`, `run_stats/` | Exported data (git-ignored, not included in the repo) |

## Data

Exported data is kept out of version control (see `.gitignore`) and is saved locally to `run_stats/` and `eqn_stats/`.

<!-- TODO: document the exported columns, e.g.
| Column | Description |
| --- | --- |
| ... | ... |
-->

## Roadmap

- [x] Chrome extension to log runs and equations
- [ ] Keep collecting data until I reach a goal score (e.g. 120)
- [ ] Analyze my own data: score progression over time, solve time by operation and operand size, and which problems slow me down

## Privacy

All data stays in your browser and on your own machine. The extension makes no network requests of its own.

## License

No license has been chosen yet. Until one is added, all rights are reserved by default. [MIT](https://choosealicense.com/licenses/mit/) is a common choice for small personal projects.