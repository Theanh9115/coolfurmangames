/* I have received help in putting this code together from geeksforgeeks and stackoverflow */
let scoreStorage;
try {
  scoreStorage = window.sessionStorage;
} catch {
  // Storage can be unavailable when opening the page as a local file.
}

function saveBestScore(key, score) {
  try {
    if (scoreStorage && score > Number(scoreStorage.getItem(key))) {
      scoreStorage.setItem(key, score);
    }
  } catch {
    // Keep the game running if the browser rejects a score write.
  }
}

const resetScoresButton = document.getElementById("reset-scores");
if (resetScoresButton) {
  const scoreElements = document.querySelectorAll("#jump-score, #flappy-score, #wordle-score");
  const tttDifficulty = document.getElementById("ttt-difficulty");
  const tttScore = document.getElementById("ttt-score");

  function renderLocalScores() {
    for (const element of scoreElements) {
      element.textContent = scoreStorage?.getItem(element.id) ?? "0";
    }
    tttScore.textContent = scoreStorage?.getItem(tttDifficulty.value) ?? "0";
  }

  tttDifficulty.addEventListener("change", renderLocalScores);
  resetScoresButton.addEventListener("click", () => {
    for (const element of scoreElements) {
      scoreStorage?.removeItem(element.id);
    }
    for (const option of tttDifficulty.options) {
      scoreStorage?.removeItem(option.value);
    }
    renderLocalScores();
  });
  window.addEventListener("pageshow", renderLocalScores);
  renderLocalScores();
}

/* Got elements from all relevant parts that should be effected by darkmode toggle */
const themeToggle = document.getElementById("toggle-theme");
const body = document.body;
const bodyElems = document.body.getElementsByTagName("*");

/* toggle from user pressing the button, makes all elements inherent "dark" classname */
body.classList.add("light");
themeToggle.addEventListener("click", () => {
  if (body.classList.contains("light")) {
    darkMode();
  } else {
    lightMode();
  }
});

function lightMode() {
  body.classList.replace("dark", "light");
  for (const el of bodyElems) {
    el.classList.remove("dark");
  }
  localStorage.setItem("theme", "light");
}
function darkMode() {
  body.classList.replace("light", "dark");
  for (const el of bodyElems) {
    el.classList.add("dark");
  }
  localStorage.setItem("theme", "dark");
}
const theme = localStorage.getItem("theme");

if (theme == "dark") {
  darkMode();
}
