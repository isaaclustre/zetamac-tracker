const POLL_MS = 25;
const DEFAULT_DURATION_SEC = 120;

let activeRun = null;
let lastProblemText = null;
let lastProblemAppearedAt = null;
let runFinishedLock = false;
let lastSavedAt = 0;

function getDomSnapshot() {
  const problemEl = document.querySelector(".problem");
  const scoreEl = document.querySelector(".correct");
  const leftEl = document.querySelector(".left");

  const problemText = problemEl ? problemEl.textContent.trim() : null;
  const scoreMatch = scoreEl ? scoreEl.textContent.match(/\d+/) : null;
  const leftMatch = leftEl ? leftEl.textContent.match(/\d+/) : null;

  return {
    problemText,
    score: scoreMatch ? Number(scoreMatch[0]) : null,
    secondsLeft: leftMatch ? Number(leftMatch[0]) : null
  };
}

function parseOperator(eqText) {
  if (!eqText) return "unknown";
  if (eqText.includes("+")) return "+";
  if (eqText.includes("–") || eqText.includes("-")) return "-";
  if (eqText.includes("×") || eqText.includes("*")) return "*";
  if (eqText.includes("÷") || eqText.includes("/")) return "/";
  return "unknown";
}

function startNewRun(initialProblem, now) {
  runFinishedLock = false;
  activeRun = {
    run_id: `run_${now}`,
    started_at: new Date(now).toISOString(),
    start_ms: now,
    status: "IN_PROGRESS",
    equations: []
  };
  lastProblemText = initialProblem;
  lastProblemAppearedAt = now;
}

function flushFinalEquationIfNeeded(targetScore, now, wallNow) {
  if (!activeRun || !lastProblemText || lastProblemAppearedAt === null) return;
  if (typeof targetScore === "number" && activeRun.equations.length >= targetScore) {
    return;
  }

  const solveTimeSec = Math.max((now - lastProblemAppearedAt) / 1000, 0);
  activeRun.equations.push({
    index: activeRun.equations.length + 1,
    equation: lastProblemText,
    operator: parseOperator(lastProblemText),
    solve_time_sec: Number(solveTimeSec.toFixed(3)),
    solved_at: new Date(wallNow).toISOString()
  });
  lastProblemText = null;
  lastProblemAppearedAt = null;
}

function finalizeRun(status, finalScore, now) {
  if (!activeRun || activeRun.status !== "IN_PROGRESS" || runFinishedLock) {
    return;
  }

  // Guard against accidental double-saves within 1 second
  if (now - lastSavedAt < 1000) {
    return;
  }

  const score =
    typeof finalScore === "number" ? finalScore : activeRun.equations.length;

  // Skip TERMINATED runs with score 10 or below (only save if score > 10)
  if (status === "TERMINATED" && score <= 10) {
    activeRun = null;
    lastProblemText = null;
    lastProblemAppearedAt = null;
    return;
  }

  runFinishedLock = true;
  lastSavedAt = now;
  activeRun.status = status;

  const elapsedSec = Math.max((now - activeRun.start_ms) / 1000, 0.001);
  const effectiveDuration =
    status === "COMPLETED" ? DEFAULT_DURATION_SEC : elapsedSec;

  const finishedRun = {
    run_id: activeRun.run_id,
    started_at: activeRun.started_at,
    ended_at: new Date(now).toISOString(),
    status,
    score,
    duration_sec: Number(effectiveDuration.toFixed(2)),
    solve_rate_per_sec: Number((score / effectiveDuration).toFixed(4)),
    equations: activeRun.equations
  };

  activeRun = null;
  lastProblemText = null;
  lastProblemAppearedAt = null;

  chrome.storage.local.get({ runs: [] }, (data) => {
    const alreadyExists = data.runs.some((r) => r.run_id === finishedRun.run_id);
    if (alreadyExists) return;

    const updatedRuns = [...data.runs, finishedRun];
    chrome.storage.local.set({ runs: updatedRuns });
  });
}


setInterval(() => {
  const now = performance.now();
  const wallNow = Date.now();
  const { problemText, score, secondsLeft } = getDomSnapshot();

  // If no problem is visible, finalize any active run and unlock for a future game
  if (!problemText) {
    if (activeRun && activeRun.status === "IN_PROGRESS") {
      finalizeRun("COMPLETED", score, wallNow);
    }
    runFinishedLock = false;
    return;
  }

  // If timer hit 0 while a problem was still on screen, finish once and lock
  if (secondsLeft === 0) {
    if (activeRun && activeRun.status === "IN_PROGRESS") {
      finalizeRun("COMPLETED", score, wallNow);
    }
    return;
  }

  // Unlock once a fresh run starts (e.g., timer > 0 and score is 0 or > 0 on a new game)
  if (runFinishedLock && (secondsLeft === null || secondsLeft > 0)) {
    runFinishedLock = false;
  }

  // Start a new run only if we aren't locked from a just-finished run
  if (!activeRun && !runFinishedLock) {
    startNewRun(problemText, wallNow);
    lastProblemAppearedAt = now;
    return;
  }

  if (activeRun && problemText !== lastProblemText) {
    const solveTimeSec = (now - lastProblemAppearedAt) / 1000;
    activeRun.equations.push({
      index: activeRun.equations.length + 1,
      equation: lastProblemText,
      operator: parseOperator(lastProblemText),
      solve_time_sec: Number(solveTimeSec.toFixed(3)),
      solved_at: new Date(wallNow).toISOString()
    });

    lastProblemText = problemText;
    lastProblemAppearedAt = now;
  }
}, POLL_MS);

window.addEventListener("beforeunload", () => {
  if (activeRun && activeRun.status === "IN_PROGRESS" && !runFinishedLock) {
    const { score } = getDomSnapshot();
    finalizeRun("TERMINATED", score, Date.now());
  }
});