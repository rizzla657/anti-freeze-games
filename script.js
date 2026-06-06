const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const startBtn = document.getElementById("startBtn");
const hud = document.getElementById("hud");

const scoreEl = document.getElementById("score");
const healthEl = document.getElementById("health");
const shieldBox = document.getElementById("shieldBox");
const gameOverEl = document.getElementById("gameOver");
const finalScoreEl = document.getElementById("finalScore");
const restartBtn = document.getElementById("restartBtn");

let width;
let height;

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);
resize();

const keys = {};
const mouse = {
  x: width / 2,
  y: height / 2,
  down: false
};

let player;
let bullets;
let zombies;
let particles;
let score;
let gameOver;
let lastShot;
let lastSpawn;
let spawnDelay;

let shieldActive;
let shieldStartTime;
let shieldDuration;
let shieldCooldown;
let lastShieldUse;

function resetGame() {
  player = {
    x: width / 2,
    y: height / 2,
    radius: 18,
    speed: 4,
    health: 100
  };

  bullets = [];
  zombies = [];
  particles = [];

  score = 0;
  gameOver = false;
  lastShot = 0;
  lastSpawn = 0;
  spawnDelay = 900;

  shieldActive = false;
  shieldStartTime = 0;
  shieldDuration = 3000;
  shieldCooldown = 10000;
  lastShieldUse = -shieldCooldown;

  scoreEl.textContent = score;
  healthEl.textContent = player.health;
  shieldBox.textContent = "Shield Ready";

  hud.classList.remove("hidden");
  shieldBox.classList.remove("hidden");
  gameOverEl.classList.add("hidden");

  requestAnimationFrame(loop);
}

startBtn.addEventListener("click", () => {
  startScreen.classList.add("hidden");
  resetGame();
});

restartBtn.addEventListener("click", () => {
  resetGame();
});

document.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;

  if (e.code === "Space") {
    activateShield(performance.now());
  }
});

document.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

canvas.addEventListener("mousedown", () => {
  mouse.down = true;
});

canvas.addEventListener("mouseup", () => {
  mouse.down = false;
});

function activateShield(time) {
  if (shieldActive) return;
  if (time - lastShieldUse < shieldCooldown) return;

  shieldActive = true;
  shieldStartTime = time;
  lastShieldUse = time;
}

function shoot(time) {
  if (time - lastShot < 150) return;

  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

  bullets.push({
    x: player.x,
    y: player.y,
    radius: 5,
    vx: Math.cos(angle) * 9,
    vy: Math.sin(angle) * 9,
    damage: 35
  });

  lastShot = time;
}

function spawnZombie() {
  const side = Math.floor(Math.random() * 4);
  let x;
  let y;

  if (side === 0) {
    x = Math.random() * width;
    y = -40;
  } else if (side === 1) {
    x = width + 40;
    y = Math.random() * height;
  } else if (side === 2) {
    x = Math.random() * width;
    y = height + 40;
  } else {
    x = -40;
    y = Math.random() * height;
  }

  const size = 17 + Math.random() * 10;

  zombies.push({
    x,
    y,
    radius: size,
    speed: 1 + Math.random() * 1.1 + score * 0.002,
    health: 60,
    maxHealth: 60
  });
}

function createParticles(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
      radius: Math.random() * 3 + 1,
      life: 30,
      color
    });
  }
}

function update(time) {
  if (shieldActive && time - shieldStartTime > shieldDuration) {
    shieldActive = false;
  }

  const shieldRemaining = shieldCooldown - (time - lastShieldUse);

  if (shieldActive) {
    shieldBox.textContent = "Shield Active";
  } else if (shieldRemaining > 0) {
    shieldBox.textContent = `Shield: ${Math.ceil(shieldRemaining / 1000)}s`;
  } else {
    shieldBox.textContent = "Shield Ready";
  }

  let dx = 0;
  let dy = 0;

  if (keys.w || keys.arrowup) dy -= 1;
  if (keys.s || keys.arrowdown) dy += 1;
  if (keys.a || keys.arrowleft) dx -= 1;
  if (keys.d || keys.arrowright) dx += 1;

  const length = Math.hypot(dx, dy);

  if (length > 0) {
    player.x += (dx / length) * player.speed;
    player.y += (dy / length) * player.speed;
  }

  player.x = Math.max(player.radius, Math.min(width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(height - player.radius, player.y));

  if (mouse.down) shoot(time);

  if (time - lastSpawn > spawnDelay) {
    spawnZombie();
    lastSpawn = time;
    spawnDelay = Math.max(260, 900 - score * 2);
  }

  bullets.forEach((bullet) => {
    bullet.x += bullet.vx;
    bullet.y += bullet.vy;
  });

  bullets = bullets.filter(
    (bullet) =>
      bullet.x > -50 &&
      bullet.x < width + 50 &&
      bullet.y > -50 &&
      bullet.y < height + 50
  );

  zombies.forEach((zombie) => {
    const angle = Math.atan2(player.y - zombie.y, player.x - zombie.x);
    zombie.x += Math.cos(angle) * zombie.speed;
    zombie.y += Math.sin(angle) * zombie.speed;
  });

  for (let i = zombies.length - 1; i >= 0; i--) {
    const zombie = zombies[i];

    for (let j = bullets.length - 1; j >= 0; j--) {
      const bullet = bullets[j];
      const distance = Math.hypot(zombie.x - bullet.x, zombie.y - bullet.y);

      if (distance < zombie.radius + bullet.radius) {
        zombie.health -= bullet.damage;
        bullets.splice(j, 1);
        createParticles(bullet.x, bullet.y, "#9cff5a", 5);

        if (zombie.health <= 0) {
          createParticles(zombie.x, zombie.y, "#72c947", 18);
          zombies.splice(i, 1);
          score += 10;
          scoreEl.textContent = score;
        }

        break;
      }
    }
  }

  zombies.forEach((zombie) => {
    const distance = Math.hypot(zombie.x - player.x, zombie.y - player.y);

    if (distance < zombie.radius + player.radius) {
      const pushAngle = Math.atan2(player.y - zombie.y, player.x - zombie.x);

      if (shieldActive) {
        zombie.x -= Math.cos(pushAngle) * 3;
        zombie.y -= Math.sin(pushAngle) * 3;
        createParticles(zombie.x, zombie.y, "#63caff", 2);
        return;
      }

      player.health -= 0.45;
      healthEl.textContent = Math.max(0, Math.floor(player.health));

      player.x += Math.cos(pushAngle) * 1.2;
      player.y += Math.sin(pushAngle) * 1.2;

      if (player.health <= 0) {
        endGame();
      }
    }
  });

  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.life--;
  });

  particles = particles.filter((particle) => particle.life > 0);
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;

  for (let x = 0; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function drawPlayer() {
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(angle);

  ctx.fillStyle = "#56a7ff";
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#dbefff";
  ctx.fillRect(8, -5, 24, 10);

  ctx.restore();
}

function drawShield() {
  if (!shieldActive) return;

  const radius = player.radius + 34;

  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.fillStyle = "rgba(40, 155, 255, 0.18)";
  ctx.strokeStyle = "rgba(120, 220, 255, 0.9)";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(160, 235, 255, 0.35)";
  ctx.lineWidth = 1;

  const hexSize = 10;
  const hexHeight = Math.sqrt(3) * hexSize;

  for (let y = -radius; y < radius; y += hexHeight) {
    for (let x = -radius; x < radius; x += hexSize * 1.5) {
      const offsetX =
        Math.abs(Math.floor(y / hexHeight)) % 2 ? hexSize * 0.75 : 0;

      drawHex(x + offsetX, y, hexSize);
    }
  }

  ctx.restore();
}

function drawHex(x, y, size) {
  if (Math.hypot(x, y) > player.radius + 30) return;

  ctx.beginPath();

  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const px = x + Math.cos(angle) * size;
    const py = y + Math.sin(angle) * size;

    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
  ctx.stroke();
}

function drawZombies() {
  zombies.forEach((zombie) => {
    ctx.fillStyle = "#6fc24a";
    ctx.beginPath();
    ctx.arc(zombie.x, zombie.y, zombie.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#314b25";
    ctx.beginPath();
    ctx.arc(zombie.x - zombie.radius * 0.35, zombie.y - 3, 3, 0, Math.PI * 2);
    ctx.arc(zombie.x + zombie.radius * 0.35, zombie.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();

    const barWidth = zombie.radius * 2;
    const healthPercent = zombie.health / zombie.maxHealth;

    ctx.fillStyle = "#222";
    ctx.fillRect(
      zombie.x - zombie.radius,
      zombie.y - zombie.radius - 12,
      barWidth,
      5
    );

    ctx.fillStyle = "#ff4444";
    ctx.fillRect(
      zombie.x - zombie.radius,
      zombie.y - zombie.radius - 12,
      barWidth * healthPercent,
      5
    );
  });
}

function drawBullets() {
  ctx.fillStyle = "#ffd75a";

  bullets.forEach((bullet) => {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawParticles() {
  particles.forEach((particle) => {
    ctx.globalAlpha = particle.life / 30;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function drawCrosshair() {
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
  ctx.moveTo(mouse.x - 16, mouse.y);
  ctx.lineTo(mouse.x - 6, mouse.y);
  ctx.moveTo(mouse.x + 6, mouse.y);
  ctx.lineTo(mouse.x + 16, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 16);
  ctx.lineTo(mouse.x, mouse.y - 6);
  ctx.moveTo(mouse.x, mouse.y + 6);
  ctx.lineTo(mouse.x, mouse.y + 16);
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, width, height);

  drawGrid();
  drawParticles();
  drawBullets();
  drawZombies();
  drawShield();
  drawPlayer();
  drawCrosshair();
}

function endGame() {
  gameOver = true;
  finalScoreEl.textContent = score;
  gameOverEl.classList.remove("hidden");
}

function loop(time) {
  if (gameOver) return;

  update(time);
  draw();

  requestAnimationFrame(loop);
}