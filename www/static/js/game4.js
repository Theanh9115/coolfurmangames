const board = document.querySelector(".wordle-board");
const keyboard = document.querySelector(".wordle-keyboard");
const message = document.querySelector(".wordle-message");
const newGameButton = document.querySelector(".wordle-new-game");
const scoreCounter = document.getElementById("wordle-score");
let answerWord = "";
let score = 0;
try {
  const savedScore = Number(scoreStorage?.getItem("wordle-score"));
  if (Number.isSafeInteger(savedScore) && savedScore > 0) {
    score = savedScore;
  }
} catch {}

scoreCounter.textContent = score;

/** Validate a guess against the full Wordle list stored by our API. */
async function isValidWord(word) {
  const response = await fetch("/api/paladle/check-word", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: word.toUpperCase() }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error("Word validation request failed.");
  }
  const data = await response.json();
  if (typeof data.valid !== "boolean") {
    throw new Error("Invalid word validation response.");
  }
  return data.valid;
}

// Store tile references by row and keyboard buttons by uppercase letter.
const rows = [];
const letterButtons = {};
const letterStates = {};
const rowCount = 6;
const letterCount = 5;
let currentRow = 0;
let currentColumn = 0;
let isCheckingWord = false;
let isLoadingWord = false;
let isGameOver = false;

/** Clear the previous game and load a fresh five-letter answer. */
async function startNewGame() {
  if (isLoadingWord || isCheckingWord) return;

  isLoadingWord = true;
  newGameButton.disabled = true;
  answerWord = "";
  currentRow = 0;
  currentColumn = 0;
  isGameOver = false;

  for (const row of rows) {
    for (const tile of row) {
      tile.textContent = "";
      tile.classList.remove("correct", "present", "absent");
    }
  }
  for (const letter in letterButtons) {
    letterButtons[letter].classList.remove("correct", "present", "absent");
    delete letterStates[letter];
  }

  message.textContent = "Loading a new word…";
  try {
    const response = await fetch(
      "/api/paladle/word",
      { cache: "no-store", signal: AbortSignal.timeout(15000) },
    );
    if (!response.ok) throw new Error("Random word request failed.");

    const data = await response.json();

    // Checking for valid word
    if (
      typeof data.word !== "string" ||
      !/^[a-z]{5}$/i.test(data.word)
    ) {
      throw new Error("Expected a five-letter answer.");
    }

    answerWord = data.word.toUpperCase();
    message.textContent = "";
  } catch (error) {
    message.textContent = "Could not load a word. Click New Game to try again.";
  } finally {
    isLoadingWord = false;
    newGameButton.disabled = false;
  }
}

// Create six rows with five empty tiles each.
for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
  const row = document.createElement("div");
  row.className = "wordle-row";
  const tiles = [];

  for (let column = 0; column < letterCount; column++) {
    const tile = document.createElement("span");
    tile.className = "wordle-letter";
    row.appendChild(tile);
    tiles.push(tile);
  }

  rows.push(tiles);
  board.appendChild(row);
}

/** Score exact matches first so repeated letters never exceed the answer's count. */
function getLetterStates(guess) {
  const remainingLetters = answerWord.split("");
  const states = Array(letterCount).fill("absent");

  // Checking for correct word if the word is correct then remove the letter
  for (let index = 0; index < letterCount; index++) {
    if (guess[index] === answerWord[index]) {
      states[index] = "correct";
      remainingLetters[index] = null;
    }
  }

  for (let index = 0; index < letterCount; index++) {
    if (states[index] === "correct") continue;
    // Checking if the guess letter at an index has the same index with the answer
    const matchIndex = remainingLetters.indexOf(guess[index]);
    if (matchIndex !== -1) {
      states[index] = "present";
      remainingLetters[matchIndex] = null;
    }
  }

  return states;
}

function colorGuess(guess) {
  const states = getLetterStates(guess);

  for (let index = 0; index < letterCount; index++) {
    const letter = guess[index];
    const state = states[index];
    // Color the letter
    rows[currentRow][index].classList.add(state);

    const previousState = letterStates[letter];

    // A green key stays green, regardless of later guesses
    if (previousState === "correct") {
      continue;
    }

    // A yellow key stays yellow unless this guess turns it green
    if (previousState === "present" && state !== "correct") {
      continue;
    }

    letterStates[letter] = state;
    const button = letterButtons[letter];
    // Remove previous state on the keyboard button
    button.classList.remove("correct", "present", "absent");
    // Add new state
    button.classList.add(state);
  }
}

/**
 * Apply input from either keyboard to the current guess.
 * @param {string} key A letter, "Enter", "Backspace", or "Clear".
 */
async function enterKey(key) {
  // Keep the guess unchanged while validation is pending.
  if (
    isGameOver ||
    currentRow >= rowCount ||
    isCheckingWord ||
    isLoadingWord ||
    !answerWord
  ) {
    return;
  }

  if (key === "Clear") {
    // Only erase the active guess; submitted rows and keyboard hints stay intact.
    for (const tile of rows[currentRow]) {
      tile.textContent = "";
    }
    currentColumn = 0;
    message.textContent = "";
    return;
  }

  if (key === "Backspace") {
    message.textContent = "";
    // Deletion stays within the current row; submitted guesses cannot be edited.
    if (currentColumn > 0) {
      currentColumn--;
      rows[currentRow][currentColumn].textContent = "";
    }
    return;
  }

  // Submit a guess
  if (key === "Enter") {
    // Not enough letter
    if (currentColumn !== letterCount) {
      message.textContent = "Enter five letters first.";
      return;
    }

    const guess = rows[currentRow].map((tile) => tile.textContent).join("");
    isCheckingWord = true;
    newGameButton.disabled = true;
    message.textContent = "Checking word…";

    try {
      // Only valid guesses are locked
      const valid = await isValidWord(guess);
      if (!valid) {
        message.textContent = "Not a valid word. Try another word.";
        return;
      }

      // A valid word will be colored and locked in its row
      colorGuess(guess);
      currentRow++;
      currentColumn = 0;
      message.textContent = "";

      if (guess === answerWord) {
        isGameOver = true;
        score++;
        scoreCounter.textContent = score;
        saveBestScore("wordle-score", score);
        message.textContent = "You win! Click New Game to play again.";
      } else if (currentRow === rowCount) {
        isGameOver = true;
        message.textContent = `You lost! The word was ${answerWord}.`;
      }
    } catch (error) {
      message.textContent =
        "Could not check the word. Press Enter to try again.";
    } finally {
      isCheckingWord = false;
      newGameButton.disabled = false;
    }
    return;
  }

  const isLetter = /^[a-z]$/i.test(key);
  // A full row waits for Enter rather than spilling letters into the next row.
  if (isLetter && currentColumn < letterCount) {
    message.textContent = "";
    rows[currentRow][currentColumn].textContent = key.toUpperCase();
    currentColumn++;
  }
}

// Create the three rows of on-screen keys.
const keyboardRows = [
  "Q W E R T Y U I O P",
  "Clear A S D F G H J K L",
  "Enter Z X C V B N M Backspace",
];

for (const letters of keyboardRows) {
  const row = document.createElement("div");
  row.className = "wordle-keyboard-row";

  for (const key of letters.split(" ")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wordle-key";
    button.textContent = key;

    if (key.length === 1) {
      // Keep direct references so submission can mark keys without a DOM search.
      letterButtons[key] = button;
    }

    if (key === "Backspace") {
      button.textContent = "⌫";
    }
    if (key === "Clear") {
      button.setAttribute("aria-label", "Clear current row");
    }
    if (key === "Enter" || key === "Backspace" || key === "Clear") {
      button.classList.add("wordle-key-wide");
    }

    button.addEventListener("click", () => {
      enterKey(key);
    });
    row.appendChild(button);
  }

  keyboard.appendChild(row);
}

newGameButton.addEventListener("click", startNewGame);
startNewGame();

// Handle the physical keyboard without interrupting shortcuts or other controls.
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
    return;
  }

  const isEditingText = event.target.closest(
    "input, textarea, select, [contenteditable='true']",
  );
  if (isEditingText) {
    return;
  }

  const isWordleKey = event.target.closest(".wordle-key");
  // Enter submits a guess when a Wordle key has focus, while other controls
  // retain their default activation behavior (for example, the navigation menu).
  const isActivatingControl =
    event.key === "Enter" && event.target.closest("button, a") && !isWordleKey;
  if (isActivatingControl) {
    return;
  }

  const isLetter = /^[a-z]$/i.test(event.key);
  const isGameKey =
    isLetter || event.key === "Backspace" || event.key === "Enter";
  if (isGameKey) {
    // Prevent native actions, including re-clicking a focused Backspace button
    event.preventDefault();
    enterKey(event.key);
  }
});
