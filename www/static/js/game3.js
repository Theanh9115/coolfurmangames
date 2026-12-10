const canvas = document.getElementById("flappy-furman");
canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;
const context = canvas.getContext("2d");
const instru = document.getElementsByClassName("game-instructions-content");
const ffScore = document.getElementById("ff-score");
const start = document.getElementById("ff-start");
const restart = document.getElementById("ff-end");
const death = document.getElementById("ff-death-screen");
const pipeW = 150;
const pipeH = 300;

// Delta time variables
const fps = 45;
const frameInterval = 1000 / fps;
let previousTime = performance.now();
let deltaTime, deltaTimeMultiplier;

let pipeSpeed = 1.5;
let clicked = false;
let gameOver = false;
let score;
let lives;
let pipe = [];
const pipeGap = 100;
const pipeN = new Image();
const pipeS = new Image();
const sqrlImg = new Image();
const heart = new Image();
const pass50 = new Audio("./static/audio/ff-pipe-pass.mp3");
const bgm = new Audio("./static/audio/alt-bgm.mp3");
const lastLife = new Audio("./static/audio/final-life.mp3");

pass50.volume = 0.3;
bgm.volume = 0.2;
lastLife.volume = 0.2;

heart.src = "/static/img/heart-life.png";
sqrlImg.src = "/static/img/squirrel-standing.png";
pipeN.src = "/static/img/pipeNorth.png";
pipeS.src = "/static/img/pipeSouth.png";

// hides displays while playing
death.style.setProperty("display", "none");

let squirrel = {
  x: 50,
  y: canvas.height / 2,
  radius: 20,
  gravity: 1.75,
  velocity: -2,
};

let hearts = {
  x: canvas.width - 25,
  y: canvas.height - 285,
};

//draws squirrel
function drawSquirrel() {
  context.drawImage(sqrlImg, squirrel.x - squirrel.radius, squirrel.y - squirrel.radius,
                    squirrel.radius * 2, squirrel.radius * 2,);
}

//creates three seperate hearts
function drawLives(){
  if (lives == 3){
      context.drawImage(heart, hearts.x - 20, hearts.y, 20, 20);
      context.drawImage(heart, hearts.x - 40, hearts.y, 20, 20);
  }
  else if (lives == 2){
    context.drawImage(heart, hearts.x - 40, hearts.y, 20, 20);
  }
  context.drawImage(heart, hearts.x - 60, hearts.y, 20, 20);

}

function makePipe() {
  const margin = 20;
  const topGap = margin + Math.random() * (canvas.height - pipeGap - margin);
  pipe.push({
    x: canvas.width,
    topGap: topGap,
    passed: false,
  });
}

function Sounds() {
  if (score % 50 == 0 && score != 0) {
    pass50.play();}
  if (lives > 1) {
    bgm.play();
  } 
  else {
    pass50.muted = true;
    bgm.muted = true;
    lastLife.muted = false;
    lastLife.play();
  }
}

// most of this was made by Claude with my own changes to make collision work
function drawPipes() {
  const top = squirrel.y - squirrel.radius * 0.8;
  const bottom = squirrel.y + squirrel.radius * 0.8;
  if (top >= canvas.height || bottom <= 0) {
    loseLife();
    return;
  }

  // adds to pipe
  if (pipe.length == 0 || pipe[pipe.length - 1].x < canvas.width - 300) {
    makePipe();
  }

  for (var i = 0; i < pipe.length; i++) {
    const p = pipe[i];
    // draws pipes
    context.drawImage(pipeN, p.x, p.topGap, pipeW, pipeH);
    context.drawImage(pipeS, p.x, p.topGap - pipeH, pipeW, pipeH);
    p.x -= pipeSpeed;

    //ramping up speed
    if (pipeSpeed <= 4.5){
      pipeSpeed += 0.001;
    }


    // hitbox
    const left = squirrel.x - squirrel.radius * 0.8;
    const right = squirrel.x + squirrel.radius * 0.8;

    // collision
    const insidePipe = right > p.x + pipeGap / 2 && left < p.x + pipeW / 2;
    const hitsPipe =
      top > p.topGap + pipeGap / 4 || bottom + pipeGap / 4 < p.topGap;

    if (hitsPipe && insidePipe) {
      loseLife();
      return;
    }

    // updates score
    if (!p.passed && p.x + pipeGap < left) {
      p.passed = true;
      score += 10;
      saveBestScore("flappy-score", score);
    }
  }

  // remove pipes that are off-screen
  pipe = pipe.filter((p) => p.x + pipeW > 0);
}

function deathScreen() {
  canvas.style.setProperty("opacity", 0.3);

  // Display kill screen
  ffScore.innerHTML = `Score: ${score}`;
  death.style.setProperty("display", "flex");
    
}

function moveUp(){
  squirrel.y -= 40 * deltaTimeMultiplier;
}

function loseLife() {
  lives--;
  if (lives == 0) {
    gameOver = true;}
  else {
    pipeSpeed / 1.5;
    squirrel.y = canvas.height / 2;
    pipe = [];
  }
  
}

function reset(){
  // there's a bug that subtracts 1 from lives after reset?
  lives = 3;
  score = 0;
  pipe = [];
  pipeSpeed = 1.5;
  bgm.muted = false;
  pass50.muted = false;
  lastLife.muted = true;
  canvas.style.setProperty("opacity", 1);
  gameOver = false;
  requestAnimationFrame(startGame);
}

function startGame(currentTime){
  if (!gameOver){
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawSquirrel();
    drawPipes();
    Sounds();
    drawLives();

    // hides displays while playing
    death.style.setProperty("display", "none");
    start.style.setProperty("display", "none");

    // Delta time variables
    deltaTime = 0;
    deltaTimeMultiplier = 1;
    currentTime = performance.now();

    // Matching frame rates
    deltaTime = currentTime - previousTime;
    deltaTimeMultiplier = deltaTime / frameInterval;
    previousTime = currentTime;

    squirrel.y += squirrel.gravity;
    context.fillStyle = "#000";
    context.font = "20px Fredoka";
    context.fillText("Score : " + score, 10, canvas.height - 10);
    if (canvas.width <= 400){
      context.fillText("Lives : ", canvas.height / 2, canvas.height / 10);
    }
    else{
      context.fillText("Lives : ", canvas.height, canvas.height - 270);
    }
    requestAnimationFrame(startGame);
  }
  else {
    context.clearRect(0, 0, canvas.width, canvas.height);
    lastLife.muted = true;
    deathScreen();
  }
}


// event listeners
document.addEventListener("keydown", function (e) {
  if (e.code === "Space" || e.code === "Enter") {
    moveUp();
  }
});

start.addEventListener("click",() => {
  reset();
}
);

restart.addEventListener("click", () => {
  reset();
});

canvas.addEventListener("touchend", moveUp);

// Prevent default actions for specified events
document.addEventListener('touchmove', function(e) {
    e.preventDefault();
}, { passive: false });

document.addEventListener('keydown', function(e) {
    // Disabling key events such as arrow keys, spacebar, PgUp, PgDn, etc.
    let keys = [32, 37, 38, 39, 40]; // Space and arrow keys
    if (keys.includes(e)) {
        e.preventDefault();
    }
});