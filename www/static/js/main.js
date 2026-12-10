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

function incrementScore(key) {
  try {
    if (scoreStorage) {
      const currentScore = Number(scoreStorage.getItem(key));
      const nextScore =
        Number.isSafeInteger(currentScore) && currentScore >= 0
          ? currentScore + 1
          : 1;
      scoreStorage.setItem(key, nextScore);
    }
  } catch {
    // Keep the game running if the browser rejects a score write.
  }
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
