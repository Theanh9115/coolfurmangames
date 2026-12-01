const pjScore = document.getElementById("pj-score");

// Paladin jump - display highest local score
// Display "N/A" if the user has no score saved
if ((localStorage.getItem("pj-scores")) == null) pjScore.textContent = "N/A";
else {
    let paladinJumpScores = JSON.parse(localStorage.getItem("pj-scores"));
    pjScore.textContent = Math.max(...paladinJumpScores);
}


