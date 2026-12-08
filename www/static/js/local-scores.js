const scoreElements = document.querySelectorAll(
  "#jump-score, #flappy-score, #wordle-score",
);
const tttDifficulty = document.getElementById("ttt-difficulty");
const tttScore = document.getElementById("ttt-score");
const submissionForm = document.getElementById("score-submission");
const submitButton = document.getElementById("submit-scores");
const usernameInput = document.getElementById("score-username");
const submissionStatus = document.getElementById("score-submit-status");

/**
 * Read a stored score, using zero when the key or storage is unavailable.
 * @param {string} key - The score's session storage key.
 * @returns {number} The stored value converted to a number, or zero if absent.
 */
function readScore(key) {
  return Number(scoreStorage?.getItem(key) ?? 0);
}

/** Update the displayed scores by selecting Tic Tac Toe difficulty. */
function renderLocalScores() {
  for (const element of scoreElements) {
    element.textContent = readScore(element.id);
  }
  tttScore.textContent = readScore(`ttt-${tttDifficulty.value}-score`);
}

/** Remove all game scores, including both Tic Tac Toe difficulties, and refresh the display. */
function resetLocalScores() {
  for (const element of scoreElements) {
    scoreStorage?.removeItem(element.id);
  }
  for (const option of tttDifficulty.options) {
    scoreStorage?.removeItem(`ttt-${option.value}-score`);
  }
  renderLocalScores();
}

/**
 * Submit all four game scores under the entered name.
 * Use the selected Tic Tac Toe difficulty.
 * @param {SubmitEvent} event - The score form's submission event.
 * @returns {Promise<void>} Resolves after validation or the submission attempt.
 */
async function submitLocalScores(event) {
  event.preventDefault();
  const username = usernameInput.value.trim();
  if (!username) {
    submissionStatus.textContent = "Please enter a name.";
    usernameInput.focus();
    return;
  }

  // Prevent repeated button clicks while submiting
  submitButton.disabled = true;
  submissionStatus.textContent = "Submitting scores…";
  try {
    const response = await fetch("/submit-scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        game1_score: readScore("jump-score"),
        game2_score: readScore(`ttt-${tttDifficulty.value}-score`),
        game3_score: readScore("flappy-score"),
        game4_score: readScore("wordle-score"),
      }),
    });
    if (!response.ok) throw new Error("Submission failed");
    submissionStatus.textContent =
      "All scores submitted! View them on the Leaderboard.";
  } catch {
    submissionStatus.textContent = "Could not submit scores. Please try again.";
  } finally {
    submitButton.disabled = false;
  }
}

tttDifficulty.addEventListener("change", renderLocalScores);
document
  .getElementById("reset-scores")
  .addEventListener("click", resetLocalScores);
submissionForm.addEventListener("submit", submitLocalScores);
// Refresh scores when returning through browser history, including cached pages.
window.addEventListener("pageshow", renderLocalScores);
renderLocalScores();
