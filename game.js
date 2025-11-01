// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 600;

// Game state
let gameState = {
    running: false,
    score: 0,
    distance: 0,
    gameSpeed: 3,
    lastDifficultyScore: 0 // Track last score milestone for difficulty
};

// Player (Kotatsu-go)
let player = {
    x: 100,
    y: 300,
    width: 60,
    height: 50,
    hp: 100,
    maxHp: 100,
    warmth: 100,
    maxWarmth: 100,
    mikanCount: 20,
    isHiding: false,
    velocityY: 0
};

// Game objects
let keys = {};
let enemies = [];
let coldZones = [];
let mikans = [];
let items = [];
let particles = [];
let bgOffset = 0;

// Event listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameState.running && !player.isHiding) {
        e.preventDefault();
        shootMikan();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Button event listeners
document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('retryButton').addEventListener('click', restartGame);
document.getElementById('helpButton').addEventListener('click', showHelpScreen);
document.getElementById('backToMenuButton').addEventListener('click', showStartScreen);

// Screen navigation functions
function showHelpScreen() {
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('helpScreen').classList.remove('hidden');
}

function showStartScreen() {
    document.getElementById('helpScreen').classList.add('hidden');
    document.getElementById('startScreen').classList.remove('hidden');
}

// Game control functions
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    gameState.running = true;
    gameState.score = 0;
    gameState.distance = 0;
    gameState.gameSpeed = 3;
    gameState.lastDifficultyScore = 0;
    player.hp = player.maxHp;
    player.warmth = player.maxWarmth;
    player.mikanCount = 20;
    player.y = 300;
    enemies = [];
    coldZones = [];
    mikans = [];
    items = [];
    particles = [];
    bgOffset = 0;
    gameLoop();
}

function restartGame() {
    document.getElementById('gameOverScreen').classList.add('hidden');
    startGame();
}

function gameOver() {
    gameState.running = false;
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// Player actions
function shootMikan() {
    if (player.mikanCount > 0) {
        mikans.push({
            x: player.x + player.width,
            y: player.y + player.height / 2,
            width: 12,
            height: 12,
            speed: 8
        });
        player.mikanCount--;
    }
}

// Spawn functions
function spawnEnemy() {
    // Base spawn rate increases with score
    let baseRate = 0.02;
    let scoreMultiplier = Math.min(gameState.score / 5000, 3); // Max 3x spawn rate at 15000 score
    let spawnRate = baseRate + (baseRate * scoreMultiplier);
    
    if (Math.random() < spawnRate) {
        enemies.push({
            x: canvas.width,
            y: Math.random() * (canvas.height - 100) + 50,
            width: 30,
            height: 30,
            speed: 2 + Math.random() * 2 + (gameState.score / 10000), // Speed also increases
            type: 'virus',
            hp: 1
        });
    }
}

function spawnColdZone() {
    // Cold zone spawn rate increases with score
    let baseRate = 0.008;
    let scoreMultiplier = Math.min(gameState.score / 8000, 2.5); // Max 2.5x spawn rate at 20000 score
    let spawnRate = baseRate + (baseRate * scoreMultiplier);
    
    if (Math.random() < spawnRate) {
        coldZones.push({
            x: canvas.width,
            y: Math.random() * (canvas.height - 150) + 50,
            width: 80 + Math.floor(gameState.score / 5000) * 10, // Zones get bigger too
            height: 100 + Math.floor(gameState.score / 5000) * 10,
            speed: 2 + (gameState.score / 15000) // Speed increases with score
        });
    }
}

function spawnItem() {
    if (Math.random() < 0.005) {
        items.push({
            x: canvas.width,
            y: Math.random() * (canvas.height - 100) + 50,
            width: 25,
            height: 25,
            speed: 2,
            type: Math.random() < 0.5 ? 'mikan' : 'tea'
        });
    }
}

// Update functions
function updatePlayer() {
    // Movement
    if (keys['ArrowUp'] && player.y > 50) {
        player.y -= 5;
    }
    if (keys['ArrowDown'] && player.y < canvas.height - player.height - 50) {
        player.y += 5;
    }

    // Hiding in kotatsu
    player.isHiding = keys['Shift'];
    if (player.isHiding) {
        player.warmth = Math.min(player.warmth + 0.15, player.maxWarmth);
    }

    // Warmth gauge natural decrease
    player.warmth -= 0.05;
    if (player.warmth <= 0) {
        player.warmth = 0;
        player.hp -= 0.3; // Big damage when warmth is zero
    }

    if (player.hp <= 0) {
        gameOver();
    }
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];
        e.x -= e.speed + gameState.gameSpeed;

        // Collision with player - now always checks collision, but reduces damage when hiding
        if (e.x < player.x + player.width &&
            e.x + e.width > player.x &&
            e.y < player.y + player.height &&
            e.y + e.height > player.y) {
            
            // Damage calculation - reduced when hiding in kotatsu
            let damage = player.isHiding ? 5 : 10; // Half damage when hiding
            player.hp -= damage;
            
            createParticles(e.x, e.y, '#ff4444');
            enemies.splice(i, 1);
            continue;
        }

        if (e.x + e.width < 0) {
            enemies.splice(i, 1);
        }
    }
}

function updateColdZones() {
    for (let i = coldZones.length - 1; i >= 0; i--) {
        let c = coldZones[i];
        c.x -= c.speed + gameState.gameSpeed;

        // Collision with player (damage if not hiding)
        if (!player.isHiding &&
            c.x < player.x + player.width &&
            c.x + c.width > player.x &&
            c.y < player.y + player.height &&
            c.y + c.height > player.y) {
            player.warmth -= 0.5;
        }

        if (c.x + c.width < 0) {
            coldZones.splice(i, 1);
        }
    }
}

function updateMikans() {
    for (let i = mikans.length - 1; i >= 0; i--) {
        let m = mikans[i];
        m.x += m.speed;

        // Collision with enemies
        for (let j = enemies.length - 1; j >= 0; j--) {
            let e = enemies[j];
            if (m.x < e.x + e.width &&
                m.x + m.width > e.x &&
                m.y < e.y + e.height &&
                m.y + m.height > e.y) {
                createParticles(e.x, e.y, '#ffaa00');
                enemies.splice(j, 1);
                mikans.splice(i, 1);
                gameState.score += 100;
                break;
            }
        }

        if (m.x > canvas.width) {
            mikans.splice(i, 1);
        }
    }
}

function updateItems() {
    for (let i = items.length - 1; i >= 0; i--) {
        let item = items[i];
        item.x -= 2 + gameState.gameSpeed;

        // Collision with player
        if (item.x < player.x + player.width &&
            item.x + item.width > player.x &&
            item.y < player.y + player.height &&
            item.y + item.height > player.y) {
            if (item.type === 'mikan') {
                player.mikanCount += 5;
            } else if (item.type === 'tea') {
                player.warmth = Math.min(player.warmth + 20, player.maxWarmth);
            }
            createParticles(item.x, item.y, '#00ff00');
            items.splice(i, 1);
            continue;
        }

        if (item.x + item.width < 0) {
            items.splice(i, 1);
        }
    }
}

function createParticles(x, y, color) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            life: 30,
            color: color
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Draw functions
function drawBackground() {
    // Sky
    ctx.fillStyle = '#e8daef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Scrolling snow ground
    bgOffset += gameState.gameSpeed;
    if (bgOffset > 100) bgOffset = 0;

    ctx.fillStyle = '#ffffff';
    for (let i = -1; i < 10; i++) {
        ctx.fillRect(i * 100 - bgOffset, canvas.height - 50, 80, 50);
    }

    // Snow flakes
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
        let x = (i * 200 - bgOffset * 2) % canvas.width;
        ctx.fillRect(x, 100 + i * 50, 4, 4);
    }
}

function drawPlayer() {
    if (player.isHiding) {
        // Hiding state (smaller display)
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(player.x, player.y + 20, player.width, player.height - 20);
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(player.x + 5, player.y + 20, player.width - 10, 5);
    } else {
        // Kotatsu body
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(player.x, player.y + 20, player.width, player.height - 20);
        
        // Kotatsu futon
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(player.x, player.y, player.width, 25);
        
        // Character (head)
        ctx.fillStyle = '#ffdbac';
        ctx.beginPath();
        ctx.arc(player.x + player.width / 2, player.y + 12, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(player.x + player.width / 2 - 4, player.y + 10, 2, 2);
        ctx.fillRect(player.x + player.width / 2 + 2, player.y + 10, 2, 2);
    }
}

function drawEnemies() {
    enemies.forEach(e => {
        // Virus
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.arc(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.fillRect(e.x + 8, e.y + 10, 4, 4);
        ctx.fillRect(e.x + 18, e.y + 10, 4, 4);
    });
}

function drawColdZones() {
    coldZones.forEach(c => {
        ctx.fillStyle = 'rgba(100, 200, 255, 0.4)';
        ctx.fillRect(c.x, c.y, c.width, c.height);
        
        // Cold air effect
        ctx.strokeStyle = '#64c8ff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(c.x + 10, c.y + 20 + i * 30);
            ctx.lineTo(c.x + c.width - 10, c.y + 20 + i * 30);
            ctx.stroke();
        }
    });
}

function drawMikans() {
    mikans.forEach(m => {
        ctx.fillStyle = '#ff8800';
        ctx.beginPath();
        ctx.arc(m.x + m.width / 2, m.y + m.height / 2, m.width / 2, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawItems() {
    items.forEach(item => {
        if (item.type === 'mikan') {
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(item.x, item.y, item.width, item.height);
            ctx.fillStyle = '#000';
            ctx.fillText('🍊', item.x, item.y + 20);
        } else if (item.type === 'tea') {
            ctx.fillStyle = '#90EE90';
            ctx.fillRect(item.x, item.y, item.width, item.height);
            ctx.fillStyle = '#000';
            ctx.fillText('🍵', item.x, item.y + 20);
        }
    });
}

function drawParticles() {
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 30;
        ctx.fillRect(p.x, p.y, 4, 4);
    });
    ctx.globalAlpha = 1;
}

function updateUI() {
    document.getElementById('hpBar').style.width = (player.hp / player.maxHp * 100) + '%';
    document.getElementById('warmthBar').style.width = (player.warmth / player.maxWarmth * 100) + '%';
    document.getElementById('score').textContent = 'スコア: ' + gameState.score;
    document.getElementById('mikanCount').textContent = player.mikanCount;
}

// Main game loop
function gameLoop() {
    if (!gameState.running) return;

    // Update
    updatePlayer();
    updateEnemies();
    updateColdZones();
    updateMikans();
    updateItems();
    updateParticles();

    // Spawn
    spawnEnemy();
    spawnColdZone();
    spawnItem();

    // Progression
    gameState.distance++;
    gameState.score += 1;

    // Difficulty increase - based on distance
    if (gameState.distance % 500 === 0) {
        gameState.gameSpeed += 0.2;
    }
    
    // Additional score-based difficulty spike every 2500 points
    if (gameState.score > 0 && gameState.score % 2500 === 0 && gameState.score !== gameState.lastDifficultyScore) {
        gameState.gameSpeed += 0.1;
        gameState.lastDifficultyScore = gameState.score;
    }

    // Draw
    drawBackground();
    drawPlayer();
    drawEnemies();
    drawColdZones();
    drawMikans();
    drawItems();
    drawParticles();

    // Update UI
    updateUI();

    requestAnimationFrame(gameLoop);
}