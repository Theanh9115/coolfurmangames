const words = ["apple", "grape", "lemon", "melon", "peach"];
const word = words[Math.floor(Math.random() * words.length)];

const submitBtn = document.getElementById("submit-btn");
const guessInput = document.getElementById("guess");
const guessList = document.getElementById("guess-list");

const maxAttempts = 6;
let attempts = 0;

function submitGuess() {
  const guess = guessInput.value.trim().toLowerCase();

  if (!/^[a-z]{5}$/.test(guess)) {
    guessList.insertAdjacentHTML("beforeend", "<li>Please enter a 5-letter word.</li>");
    return;
  }

  attempts++;
  const remainingLetters = word.split("");
  const feedback = Array(5).fill("gray");

  for (let i = 0; i < 5; i++) {
    if (guess[i] === word[i]) {
      feedback[i] = "green";
      remainingLetters[i] = null;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (feedback[i] === "gray") {
      const letterIndex = remainingLetters.indexOf(guess[i]);
      if (letterIndex !== -1) {
        feedback[i] = "yellow";
        remainingLetters[letterIndex] = null;
      }
    }
  }

  const row = document.createElement("li");
  row.className = "wordle-row";

  for (let i = 0; i < 5; i++) {
    const letter = document.createElement("span");
    letter.className = `wordle-letter ${feedback[i]}`;
    letter.textContent = guess[i].toUpperCase();
    row.appendChild(letter);
  }

  guessList.appendChild(row);
  guessInput.value = "";

  if (guess === word) {
    guessList.insertAdjacentHTML("beforeend", "<li>You win!</li>");
    submitBtn.disabled = true;
    guessInput.disabled = true;
  } else if (attempts >= maxAttempts) {
    guessList.insertAdjacentHTML("beforeend", `<li>Game over! The word was ${word.toUpperCase()}.</li>`);
    submitBtn.disabled = true;
    guessInput.disabled = true;
  }
}

submitBtn.addEventListener("click", submitGuess);
guessInput.addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    submitGuess();
  }
});
