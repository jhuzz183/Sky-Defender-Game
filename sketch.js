"use strict";

// JSON data
let leaderboardData;
let leaderboardEntries = [];

// Screen constants
const LOADING = 0;
const MENU = 1;
const PLAY = 2;
const GAME_OVER = 3;

let currentScreen = LOADING;

// Player
let player;

// Bullets
let bullets = [];
let lastShotFrame = 0;
let shootDelay = 15;

// Enemies
let enemies = [];
let enemySpawnDelay = 60;
let lastEnemySpawnFrame = 0;

// Power ups
let powerUps = [];
let tripleShotActive = false;
let tripleShotEndFrame = 0;
let lastPowerUpFrame = 0;
let powerUpDelay = 600;

// Sounds
let shootSound;
let hitSound;
let gameOverSound;
let bgMusic;
let musicOn = true;

// Images
let playerImage;
let enemyImage;
let enemyTankImage;
let bulletImage;
let powerUpImage;

// Loading video
let loadingVideo;

// Game values
let score = 0;
let lives = 3;
let level = 1;

let gameOverMessage = "Game Over";

// Star background arrays
let starX = [];
let starY = [];
let starSpeed = [];

// Loads external assets before anything runs
function preload() {
  leaderboardData = loadJSON("./data/leaderboard.json");

  shootSound = loadSound("./sounds/laser_shot.mp3", null, () => {
    console.log("laser_shot.mp3 not found");
    shootSound = null;
  });
  hitSound = loadSound("./sounds/ship_explode.mp3", null, () => {
    console.log("ship_explode.mp3 not found");
    hitSound = null;
  });
  gameOverSound = loadSound("./sounds/game_over.mp3", null, () => {
    console.log("game_over.mp3 not found");
    gameOverSound = null;
  });
  bgMusic = loadSound("./sounds/background_music.mp3", null, () => {
    console.log("background_music.mp3 not found - music disabled");
    bgMusic = null;
  });

  playerImage = loadImage("./images/player.png");
  enemyImage = loadImage("./images/enemy.png");
  enemyTankImage = loadImage("./images/enemyTank.png");
  bulletImage = loadImage("./images/bullet.png");
  powerUpImage = loadImage("./images/powerup.png");
}

// Creates canvas, video, player and stars
function setup() {
  createCanvas(1000, 700);

  loadingVideo = createVideo("./videos/loading.mp4");
  loadingVideo.hide();
  loadingVideo.volume(0);
  loadingVideo.play();

  leaderboardEntries = Object.values(leaderboardData);

  createPlayer();
  createStars();
}

function draw() {
  background(10, 10, 30);

  // Decides what to draw based on the current screen
  switch (currentScreen) {
    case LOADING:
      drawLoadingScreen();
      break;

    case MENU:
      drawMenuScreen();
      break;

    case PLAY:
      drawPlayScreen();
      break;

    case GAME_OVER:
      drawGameOverScreen();
      break;
  }
}

// Returns true if two sprites overlap using screen-pixel half-extents
function hitboxOverlap(a, aHalfW, aHalfH, b, bHalfW, bHalfH) {
  return abs(a.position.x - b.position.x) < aHalfW + bHalfW &&
         abs(a.position.y - b.position.y) < aHalfH + bHalfH;
}

// Creates the player sprite
function createPlayer() {
  player = createSprite(width / 2, height - 80, 50, 50);
  player.addImage(playerImage);
  player.scale = 0.07;
}

// Fills the screen with randomly placed stars at random speeds
function createStars() {
  for (let i = 0; i < 120; i++) {
    starX[i] = random(width);
    starY[i] = random(height);
    starSpeed[i] = random(1, 4);
  }
}

// Draws and scrolls the star background
function drawStars() {
  fill(255);
  noStroke();

  for (let i = 0; i < starX.length; i++) {
    ellipse(starX[i], starY[i], 3, 3);

    starY[i] += starSpeed[i];

    if (starY[i] > height) {
      starY[i] = 0;
      starX[i] = random(width);
    }
  }
}

// Loading screen — plays the intro video then switches to menu
function drawLoadingScreen() {
  background(0);

  imageMode(CENTER);
  if (loadingVideo) {
    image(loadingVideo, width / 2, height / 2, width, height);
  }

  fill(255);
  textAlign(CENTER, BOTTOM);
  textSize(22);
  text("Loading...", width / 2, height - 40);

  if (frameCount > 300) {
    currentScreen = MENU;
  }
}

// Menu screen
function drawMenuScreen() {
  background(5, 5, 25);
  drawStars();

  fill(255);
  textAlign(CENTER, CENTER);

  textSize(52);
  text("SKY DEFENDER", width / 2, height / 2 - 150);

  textSize(22);
  text("Press ENTER to start", width / 2, height / 2 - 30);

  textSize(16);
  text("Arrow keys to move  |  SPACE to shoot  |  M to toggle music", width / 2, height / 2 + 20);
  text("Collect power-ups for triple shot", width / 2, height / 2 + 55);
}

// Main gameplay screen — runs all game logic and draws everything
function drawPlayScreen() {
  background(10, 10, 30);
  drawStars();

  handlePlayerMovement();
  handleShooting();
  updateLevel();
  spawnEnemies();
  spawnPowerUp();
  updateBullets();
  updateEnemies();
  updatePowerUps();
  checkBulletEnemyHits();
  checkPlayerEnemyHits();
  checkPlayerPowerUpHits();
  updateTripleShot();

  drawSprites();
  drawHUD();
}

// Only plays a sound if it actually loaded — avoids crashes on missing files
function playSound(soundFile) {
  if (soundFile && soundFile.isLoaded()) {
    soundFile.play();
  }
}

// Starts or pauses the background music and updates the musicOn flag
function toggleMusic() {
  if (!bgMusic || !bgMusic.isLoaded()) return;

  if (bgMusic.isPlaying()) {
    bgMusic.pause();
    musicOn = false;
  } else {
    bgMusic.loop();
    musicOn = true;
  }
}

// Moves the player with arrow keys and keeps them inside the canvas
function handlePlayerMovement() {
  if (keyIsDown(LEFT_ARROW)) player.position.x -= 5;
  if (keyIsDown(RIGHT_ARROW)) player.position.x += 5;
  if (keyIsDown(UP_ARROW)) player.position.y -= 5;
  if (keyIsDown(DOWN_ARROW)) player.position.y += 5;

  player.position.x = constrain(player.position.x, 25, width - 25);
  player.position.y = constrain(player.position.y, 25, height - 25);
}

// Fires a bullet when SPACE is held, with a delay between shots
function handleShooting() {
  if (keyIsDown(32) && frameCount - lastShotFrame >= shootDelay) {
    fireBullet();
    lastShotFrame = frameCount;
  }
}

// Fires one or three bullets depending on whether triple shot is active
function fireBullet() {
  playSound(shootSound);

  if (tripleShotActive) {
    createBullet(player.position.x, player.position.y - 35, 0, -8);
    createBullet(player.position.x - 15, player.position.y - 30, -2, -8);
    createBullet(player.position.x + 15, player.position.y - 30, 2, -8);
  } else {
    createBullet(player.position.x, player.position.y - 35, 0, -8);
  }
}

// Creates a bullet sprite at the given position with the given velocity
function createBullet(x, y, velocityX, velocityY) {
  let bullet = createSprite(x, y, 8, 20);
  bullet.addImage(bulletImage);
  bullet.scale = 0.04;
  bullet.setVelocity(velocityX, velocityY);
  bullets.push(bullet);
}

// Removes bullets that have gone off the top of the screen
function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    if (bullets[i].position.y < -20) {
      bullets[i].remove();
      bullets.splice(i, 1);
    }
  }
}

// Spawns a regular enemy or a tank enemy depending on the current level
function spawnEnemies() {
  if (frameCount - lastEnemySpawnFrame >= enemySpawnDelay) {
    let enemy;
    let tankChance = 0.20 + level * 0.03;
    if (tankChance > 0.45) tankChance = 0.45;

    if (random(1) > tankChance) {
      enemy = createSprite(random(40, width - 40), -30, 40, 40);
      enemy.addImage(enemyImage);
      enemy.scale = 0.08;
      enemy.halfW = 18;
      enemy.halfH = 16;
      enemy.health = 1;
      enemy.points = 100;
      enemy.setVelocity(0, 3 + level * 0.4);
    } else {
      enemy = createSprite(random(50, width - 50), -40, 60, 60);
      enemy.addImage(enemyTankImage);
      enemy.scale = 0.08;
      enemy.halfW = 22;
      enemy.halfH = 20;
      enemy.health = 3;
      enemy.points = 250;
      enemy.setVelocity(0, 2 + level * 0.3);
    }

    enemies.push(enemy);
    lastEnemySpawnFrame = frameCount;
  }
}

// Removes enemies that have gone off the bottom of the screen
function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].position.y > height + 50) {
      enemies[i].remove();
      enemies.splice(i, 1);
    }
  }
}

// Spawns a power-up at a set interval
function spawnPowerUp() {
  if (frameCount - lastPowerUpFrame >= powerUpDelay) {
    let powerUp = createSprite(random(40, width - 40), -30, 30, 30);
    powerUp.addImage(powerUpImage);
    powerUp.scale = 0.04;
    powerUp.setVelocity(0, 2);
    powerUps.push(powerUp);
    lastPowerUpFrame = frameCount;
  }
}

// Removes power-ups that went off screen
function updatePowerUps() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    if (powerUps[i].position.y > height + 40) {
      powerUps[i].remove();
      powerUps.splice(i, 1);
    }
  }
}

// Activates triple shot when the player touches a power-up
function checkPlayerPowerUpHits() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    if (dist(player.position.x, player.position.y, powerUps[i].position.x, powerUps[i].position.y) < 30) {
      tripleShotActive = true;
      tripleShotEndFrame = frameCount + 300;
      powerUps[i].remove();
      powerUps.splice(i, 1);
    }
  }
}

// Turns off triple shot after its duration expires
function updateTripleShot() {
  if (tripleShotActive && frameCount > tripleShotEndFrame) {
    tripleShotActive = false;
  }
}

// Increases level and speeds up spawning as score goes up
function updateLevel() {
  level = floor(score / 500) + 1;
  enemySpawnDelay = 60 - level * 4;
  if (enemySpawnDelay < 25) enemySpawnDelay = 25;
}

// Checks each bullet against each enemy — removes both on hit, scores if enemy dies
function checkBulletEnemyHits() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    let bullet = bullets[i];

    for (let j = enemies.length - 1; j >= 0; j--) {
      let enemy = enemies[j];

      if (hitboxOverlap(bullet, 5, 8, enemy, enemy.halfW, enemy.halfH)) {
        playSound(hitSound);

        enemy.health -= 1;
        bullet.remove();
        bullets.splice(i, 1);

        if (enemy.health <= 0) {
          score += enemy.points;
          enemy.remove();
          enemies.splice(j, 1);
        }

        break;
      }
    }
  }
}

// Removes a life when the player touches an enemy, ends game at zero lives
function checkPlayerEnemyHits() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (hitboxOverlap(player, 20, 18, enemies[i], enemies[i].halfW, enemies[i].halfH)) {
      lives -= 1;
      enemies[i].remove();
      enemies.splice(i, 1);

      if (lives <= 0) {
        endGame("Your ship was destroyed");
      }

      break;
    }
  }
}

// Draws the score, lives, level and weapon status in the top-left corner
function drawHUD() {
  fill(255);
  textAlign(LEFT, TOP);
  textSize(20);

  text("Score: " + score, 20, 20);
  text("Lives: " + lives, 20, 50);
  text("Level: " + level, 20, 80);
  text("Enemies: " + enemies.length, 20, 110);
  text("Weapon: " + (tripleShotActive ? "Triple Shot" : "Single Shot"), 20, 140);
  text("Music: " + (musicOn ? "ON" : "OFF") + "  (M)", 20, 170);
}

// Game over screen with leaderboard
function drawGameOverScreen() {
  background(30, 10, 10);
  drawStars();

  fill(255);
  textAlign(CENTER, TOP);

  textSize(48);
  text("GAME OVER", width / 2, 60);

  textSize(22);
  text(gameOverMessage, width / 2, 130);
  text("Final Score: " + score + "  |  Level Reached: " + level, width / 2, 165);

  textSize(28);
  text("LEADERBOARD", width / 2, 225);

  textSize(19);
  if (leaderboardEntries.length == 0) {
    text("Leaderboard data not loaded", width / 2, 280);
  } else {
    for (let i = 0; i < leaderboardEntries.length; i++) {
      let entry = leaderboardEntries[i];
      text(
        entry.name + "  |  Score: " + entry.score + "  |  Level: " + entry.level,
        width / 2,
        275 + i * 38
      );
    }
  }

  textSize(18);
  text("Press R to restart", width / 2, 510);
  text("Press M for menu", width / 2, 545);
}

// Resets all game variables and clears sprites ready for a new game
function resetGame() {
  score = 0;
  lives = 3;
  level = 1;
  tripleShotActive = false;
  enemySpawnDelay = 60;

  lastShotFrame = frameCount;
  lastEnemySpawnFrame = frameCount;
  lastPowerUpFrame = frameCount;

  player.position.x = width / 2;
  player.position.y = height - 80;

  removeBullets();
  removeEnemies();
  removePowerUps();
}

// Stops the game, plays game over sound, stops music, and shows the game over screen
function endGame(message) {
  gameOverMessage = message;
  playSound(gameOverSound);

  if (bgMusic && bgMusic.isPlaying()) {
    bgMusic.stop();
  }

  removeBullets();
  removeEnemies();
  removePowerUps();

  currentScreen = GAME_OVER;
}

function removeBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].remove();
    bullets.splice(i, 1);
  }
}

function removeEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    enemies[i].remove();
    enemies.splice(i, 1);
  }
}

function removePowerUps() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    powerUps[i].remove();
    powerUps.splice(i, 1);
  }
}

function keyPressed() {
  // Start game from menu — also starts background music (needs user input to work in browsers)
  if (currentScreen == MENU && keyCode == ENTER) {
    resetGame();
    currentScreen = PLAY;
    if (bgMusic && bgMusic.isLoaded() && !bgMusic.isPlaying()) {
      bgMusic.loop();
      musicOn = true;
    }
  }

  // Toggle music during gameplay
  if (currentScreen == PLAY && (key == "m" || key == "M")) {
    toggleMusic();
  }

  // Game over screen controls
  if (currentScreen == GAME_OVER && key == "m") {
    currentScreen = MENU;
  }

  if (currentScreen == GAME_OVER && key == "r") {
    resetGame();
    currentScreen = PLAY;
    if (bgMusic && bgMusic.isLoaded() && !bgMusic.isPlaying()) {
      bgMusic.loop();
      musicOn = true;
    }
  }
}
