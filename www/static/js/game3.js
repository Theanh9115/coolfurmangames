const canvas = document.getElementById("flappy-furman");
canvas.width = canvas.clientWidth;
canvas.height = canvas.clientHeight;
const context = canvas.getContext("2d");
const start = document.getElementById("ff-start");
const end = document.getElementById("ff-end");
const pipeW = 150;
const pipeH = 300;
<<<<<<< HEAD
const pipeSpeed = 1.5;
let animationFrame = null;
=======

let pipeSpeed = 1.5;
let clicked = false;
>>>>>>> 86de0df5c745e08849ae8b4612477aa64f2ad5d7
let gameOver = false;
let score = 0;
let lives = 3;
let pipe = [];
const pipeGap = 100;
const pipeN = new Image();
const pipeS = new Image();
const sqrlImg = new Image();
const heart = new Image();
const pass50 = new Audio("./static/audio/ff-pipe-pass.mp3");
const bgm = new Audio("./static/audio/alt-bgm.mp3");
const lastLife = new Audio("./static/audio/final-life.mp3")

pass50.volume = .3;
bgm.volume = .2;
lastLife.volume = .2;

heart.src = "./static/img/heart-life.png";
sqrlImg.src = "./static/img/squirrel-standing.png";
pipeN.src = "./static/img/northpipe.png";
pipeS.src = "./static/img/southpipe.png";

let squirrel = {
    x: 50,
    y: canvas.height / 2,
    radius: 20,
    gravity: 1.75,
    velocity: -2,
};

let hearts = {
    x: canvas.width - 25,
    y: canvas.height - 285
}

//draws squirrel
function drawSquirrel() {
    context.drawImage(sqrlImg, squirrel.x - squirrel.radius, squirrel.y - squirrel.radius, 
                squirrel.radius * 2, squirrel.radius * 2);
}

//creates three seperate hearts
function drawLives(){
    context.drawImage(heart, hearts.x - 20, hearts.y, 20, 20);
    context.drawImage(heart, hearts.x - 40, hearts.y, 20, 20);
    context.drawImage(heart, hearts.x - 60, hearts.y, 20, 20);

    // for (i in new Range(0, 3)){
    //     if (i == lives){
    //         context.clearRect(hearts.x - 60 * i, hearts.y, 20, 20)
    //     }}
    if (lives == 3){
        return
    }
    else if (lives == 2){
        context.clearRect(hearts.x - 60, hearts.y, 20, 20)
    }
    else if (lives == 1){
        context.clearRect(hearts.x - 40, hearts.y, 20, 20)
    }
    else{
        context.clearRect(hearts.x - 20, hearts.y, 20, 20)
    }
}

function makePipe(){
    const margin = 20;
    const topGap = margin + Math.random() * (canvas.height - pipeGap - margin) 
    pipe.push({
        x: canvas.width,
        topGap: topGap,
        passed: false
    })}

function Sounds(){
    if (score % 50 == 0 && score != 0){
        pass50.play()}

    if (lives == 1){
        pass50.muted = true;
        bgm.muted = true;
        lastLife.play();}
    else{
        bgm.play();
    }
}

// most of this was made by Claude with my own changes to make collision kinda work 
function drawPipes(){
    const top = squirrel.y - squirrel.radius * .8;
    const bottom = squirrel.y + squirrel.radius * .8;
    if (top >= canvas.height || bottom <= 0) {
        loseLife();
        return;
    }

    // adds to pipe 
    if (pipe.length == 0 || pipe[pipe.length - 1].x < canvas.width - 300){
        makePipe();}

    for (var i = 0; i < pipe.length; i++) {
        const p = pipe[i];
        // draws pipes
        context.drawImage(pipeN, p.x, p.topGap, pipeW, pipeH);
        context.drawImage(pipeS, p.x, p.topGap - pipeH, pipeW, pipeH);
        p.x -= pipeSpeed;

        //ramping up speed
        if (score == 50 || score == 100 || score == 200){
            pipeSpeed += .005;
        }

        // hitbox
        const left = squirrel.x - squirrel.radius * .8;
        const right = squirrel.x + squirrel.radius * .8;

        // collision 
        const insidePipe = right > p.x + pipeGap / 2 && left < p.x + pipeW / 2;
        const hitsPipe = top > p.topGap + pipeGap / 4 || bottom + pipeGap / 4 < p.topGap;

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

<<<<<<< HEAD
    // remove pipes that are off-screen
    pipe = pipe.filter(p => p.x + pipeW > 0);
=======
        // remove pipes that are off-screen
        pipe = pipe.filter(p => p.x + pipeW > 0);
>>>>>>> 86de0df5c745e08849ae8b4612477aa64f2ad5d7
}

function deathScreen(){
    context.font = "60px Sans";
    context.fillStyle = "#775fc6";
    context.fillText("YOU DIED.", canvas.width / 2 - 150, canvas.height / 2);
    context.fillText("Score :" + score, canvas.width / 2 - 150, canvas.height / 1.5)
}

function moveUp(){
    if (animationFrame !== null) {
        squirrel.y -= 40;
    }
}

<<<<<<< HEAD
function drawFrame() {
    animationFrame = null;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawSquirrel();
    drawPipes();

    if (gameOver) {
=======
function startGame(){
    if (!gameOver){
        context.clearRect(0, 0, canvas.width, canvas.height);
        drawSquirrel();
        drawPipes();
        Sounds();
        drawLives()

        squirrel.y += squirrel.gravity;
        context.fillStyle = "#000";
        context.font = "20px Fredoka";
        context.fillText("Score : " + score, 10, canvas.height - 10);
        context.fillText("Lives : ", canvas.height, canvas.height - 270);
        requestAnimationFrame(startGame);
    }
    else{
>>>>>>> 86de0df5c745e08849ae8b4612477aa64f2ad5d7
        context.clearRect(0, 0, canvas.width, canvas.height);
        lastLife.muted = true;
        deathScreen();
        return;
    }

    Sounds();
    squirrel.y += squirrel.gravity;
    context.fillStyle = "#000";
    context.font = "20px Fredoka";
    context.fillText("Score : " + score, 10, canvas.height - 10);
    context.fillText("Lives :" + lives, canvas.height, canvas.height - 270);
    animationFrame = requestAnimationFrame(drawFrame);
}

function loseLife() {
    lives--;
    if (lives === 0) {
        gameOver = true;
    } else {
        squirrel.y = canvas.height / 2;
        pipe = [];
    }
}

// event listeners
document.addEventListener("keydown", function (e) {
<<<<<<< HEAD
    if (e.code === "Space" || e.code === "Enter") {
        moveUp();
    }
})

const start = document.getElementById("ff-start");
const end = document.getElementById("ff-end");

start.addEventListener("click", () => {
    if (animationFrame === null && !gameOver) {
        drawFrame();
    }
});
=======
    if (e.code === "Space" || e.code === "Enter"){
        moveUp();
    }})

start.addEventListener("click", () =>
    { startGame();}, 
        {once : true}
    );
>>>>>>> 86de0df5c745e08849ae8b4612477aa64f2ad5d7

end.addEventListener("click", () => {
    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
    }
    gameOver = false;
    lives = 3;
    score = 0;
    pipe = [];
    squirrel.y = canvas.height / 2;
    lastLife.muted = true;
    bgm.muted = false;
    pass50.muted = false;
    drawFrame();
});

canvas.addEventListener("touchend", moveUp);
