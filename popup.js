function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
  ];
  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatShortDate(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function render() {
  const listEl = document.getElementById("list");
  const statBest = document.getElementById("statBest");
  const statRate = document.getElementById("statRate");
  const statCount = document.getElementById("statCount");

  chrome.storage.local.get({ runs: [] }, ({ runs }) => {
    statCount.textContent = runs.length;

    if (!runs.length) {
      statBest.textContent = "—";
      statRate.textContent = "—";
      listEl.innerHTML = `<div class="empty">No runs logged yet. Start a Zetamac session to begin tracking.</div>`;
      return;
    }

    const completedRuns = runs.filter((r) => r.status === "COMPLETED");
    const bestScore = completedRuns.length
      ? Math.max(...completedRuns.map((r) => r.score))
      : Math.max(...runs.map((r) => r.score));

    const rateSource = completedRuns.length ? completedRuns : runs;
    const avgRate =
      rateSource.reduce((acc, r) => acc + r.solve_rate_per_sec, 0) /
      rateSource.length;

    statBest.textContent = bestScore;
    statRate.textContent = `${avgRate.toFixed(2)}/s`;

    listEl.innerHTML = [...runs]
      .reverse()
      .map((r) => {
        const isTerminated = r.status === "TERMINATED";
        const badgeClass = isTerminated ? "term" : "done";
        return `
          <div class="run-card">
            <div class="run-left">
              <div class="run-top">
                <span class="badge ${badgeClass}">${r.status}</span>
                <span class="run-time">${formatShortDate(r.started_at)}</span>
              </div>
              <div class="run-time">${r.equations.length} eqs · ${r.duration_sec}s</div>
            </div>
            <div class="run-right">
              <div class="run-score">${r.score}</div>
              <div class="run-rate">${r.solve_rate_per_sec}/s</div>
            </div>
          </div>
        `;
      })
      .join("");
  });
}

document.getElementById("exportRuns").addEventListener("click", () => {
  chrome.storage.local.get({ runs: [] }, ({ runs }) => {
    const flatRuns = runs.map(({ equations, ...rest }) => ({
      ...rest,
      logged_equations: equations.length
    }));
    downloadCsv("zetamac_runs.csv", flatRuns);
  });
});

document.getElementById("exportEqs").addEventListener("click", () => {
  chrome.storage.local.get({ runs: [] }, ({ runs }) => {
    const flatEqs = runs.flatMap((r) =>
      r.equations.map((eq) => ({
        run_id: r.run_id,
        run_status: r.status,
        ...eq
      }))
    );
    downloadCsv("zetamac_equations.csv", flatEqs);
  });
});

document.getElementById("clearData").addEventListener("click", () => {
  if (confirm("Clear all logged Zetamac runs and equation history?")) {
    chrome.storage.local.set({ runs: [] }, render);
  }
});

render();