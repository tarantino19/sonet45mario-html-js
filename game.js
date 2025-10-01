// ==================== CONSTANTS ====================
const TILE_SIZE = 16;
const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 432;
const GRAVITY = 0.5;
const MAX_FALL_SPEED = 10;

// Mario constants
const MARIO_WIDTH = 14;
const MARIO_HEIGHT = 16;
const MARIO_BIG_HEIGHT = 32;
const MARIO_ACCELERATION = 0.5;
const MARIO_MAX_SPEED = 2.5;
const MARIO_MAX_RUN_SPEED = 4;
const MARIO_FRICTION = 0.85;
const MARIO_JUMP_POWER = -10;
const MARIO_BIG_JUMP_POWER = -11;

// Game states
const GAME_STATE = {
    START: 'start',
    PLAYING: 'playing',
    DYING: 'dying',
    GAME_OVER: 'game_over',
    WIN: 'win'
};

// ==================== GAME STATE ====================
const gameState = {
    state: GAME_STATE.START,
    score: 0,
    coins: 0,
    lives: 3,
    time: 400,
    level: 1,
    cameraX: 0,
    deathTimer: 0,
    winTimer: 0
};

// ==================== INPUT HANDLING ====================
const keys = {
    left: false,
    right: false,
    jump: false,
    run: false
};

const keysPressed = {
    jump: false,
    run: false
};

document.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'Space') {
        e.preventDefault();
        if (gameState.state === GAME_STATE.START) {
            startGame();
        }
        if (!keys.jump && gameState.state === GAME_STATE.PLAYING) {
            keysPressed.jump = true;
        }
        keys.jump = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!keys.run && gameState.state === GAME_STATE.PLAYING) {
            keysPressed.run = true;
        }
        keys.run = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'Space') keys.jump = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.run = false;
});

// ==================== CANVAS SETUP ====================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ==================== AUDIO SETUP ====================
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

const playSound = (frequency, duration, type = 'square', volumeStart = 0.3, volumeEnd = 0) => {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gainNode.gain.setValueAtTime(volumeStart, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(volumeEnd || 0.01, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
};

const sounds = {
    jump: () => {
        playSound(800, 0.1, 'square', 0.2);
    },
    coin: () => {
        playSound(988, 0.05, 'square', 0.2);
        setTimeout(() => playSound(1319, 0.1, 'square', 0.2), 50);
    },
    powerup: () => {
        const notes = [262, 330, 392, 523, 660, 784, 1047];
        notes.forEach((note, i) => {
            setTimeout(() => playSound(note, 0.1, 'square', 0.15), i * 50);
        });
    },
    stomp: () => {
        playSound(200, 0.1, 'square', 0.2);
    },
    breakBlock: () => {
        playSound(150, 0.15, 'square', 0.2);
    },
    bump: () => {
        playSound(300, 0.1, 'square', 0.15);
    },
    fireball: () => {
        playSound(400, 0.1, 'sawtooth', 0.15);
    },
    die: () => {
        const notes = [523, 494, 466, 440, 392, 370, 330, 294];
        notes.forEach((note, i) => {
            setTimeout(() => playSound(note, 0.1, 'square', 0.2), i * 50);
        });
    },
    gameOver: () => {
        playSound(262, 0.3, 'square', 0.2);
        setTimeout(() => playSound(247, 0.3, 'square', 0.2), 300);
        setTimeout(() => playSound(233, 0.5, 'square', 0.2), 600);
    },
    flagpole: () => {
        const melody = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784];
        melody.forEach((note, i) => {
            setTimeout(() => playSound(note, 0.08, 'square', 0.15), i * 60);
        });
    },
    powerupAppear: () => {
        playSound(523, 0.5, 'square', 0.1);
    }
};

// ==================== ENTITY CREATION ====================
const createMario = () => ({
    x: 50,
    y: 0,
    width: MARIO_WIDTH,
    height: MARIO_HEIGHT,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
    big: false,
    flower: false,
    invincible: 0,
    growing: 0,
    direction: 1, // 1 = right, -1 = left
    jumpHeld: false,
    animFrame: 0,
    animTimer: 0,
    fireballCooldown: 0
});

const createGoomba = (x, y) => ({
    type: 'goomba',
    x,
    y,
    width: 16,
    height: 16,
    velocityX: -0.5,
    velocityY: 0,
    dead: false,
    deathTimer: 0,
    squished: false
});

const createKoopa = (x, y) => ({
    type: 'koopa',
    x,
    y,
    width: 16,
    height: 24,
    velocityX: -0.5,
    velocityY: 0,
    dead: false,
    shell: false,
    shellMoving: false,
    shellTimer: 0
});

const createMushroom = (x, y) => ({
    type: 'mushroom',
    x,
    y,
    width: 16,
    height: 16,
    velocityX: 1,
    velocityY: 0,
    collected: false,
    spawning: true,
    spawnY: y
});

const createFireFlower = (x, y) => ({
    type: 'fireflower',
    x,
    y,
    width: 16,
    height: 16,
    velocityX: 0,
    velocityY: 0,
    collected: false,
    spawning: true,
    spawnY: y
});

const createCoin = (x, y, fromBlock = false) => ({
    type: 'coin',
    x,
    y,
    width: 16,
    height: 16,
    velocityY: fromBlock ? -8 : 0,
    collected: false,
    gravity: fromBlock,
    life: 20
});

const createFireball = (x, y, direction) => ({
    type: 'fireball',
    x,
    y,
    width: 8,
    height: 8,
    velocityX: direction * 4,
    velocityY: -4,
    bounces: 0,
    dead: false
});

// ==================== GAME ENTITIES ====================
let mario = createMario();
const enemies = [];
const powerups = [];
const coins = [];
const fireballs = [];
const particles = [];

// ==================== LEVEL DATA ====================
// Block types: G=ground, B=brick, ?=question, P=pipe, F=flag
const level = {
    width: 212, // in tiles
    height: 27,
    data: []
};

// Initialize level data
const initLevel = () => {
    // Create empty level
    level.data = Array(level.height).fill(null).map(() => Array(level.width).fill(0));

    // Ground (bottom 2 rows)
    for (let x = 0; x < level.width; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Gaps
    const gaps = [[69, 71], [86, 88], [153, 155]];
    gaps.forEach(([start, end]) => {
        for (let x = start; x <= end; x++) {
            level.data[level.height - 1][x] = 0;
            level.data[level.height - 2][x] = 0;
        }
    });

    // Question blocks and bricks - World 1-1 layout
    // First question block area
    level.data[level.height - 7][16] = '?coin';

    // Brick pyramids and questions
    level.data[level.height - 7][20] = '?coin';
    level.data[level.height - 7][21] = 'B';
    level.data[level.height - 7][22] = '?mushroom';
    level.data[level.height - 7][23] = 'B';
    level.data[level.height - 7][24] = '?coin';

    // More bricks
    level.data[level.height - 11][23] = '?coin';

    // Brick area
    for (let x = 77; x <= 83; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][80] = '?coin';

    // More question blocks
    level.data[level.height - 11][80] = '?coin';
    level.data[level.height - 11][94] = '?coin';
    level.data[level.height - 7][94] = '?coin';

    // Brick blocks area
    level.data[level.height - 7][100] = 'B';
    level.data[level.height - 7][101] = '?coin';
    level.data[level.height - 7][106] = '?coin';
    level.data[level.height - 7][109] = '?coin';
    level.data[level.height - 7][112] = '?coin';
    level.data[level.height - 7][129] = 'B';
    level.data[level.height - 7][130] = '?coin';
    level.data[level.height - 7][131] = 'B';

    // Floating bricks
    for (let x = 118; x <= 121; x++) {
        level.data[level.height - 11][x] = 'B';
    }

    // More high bricks
    for (let x = 128; x <= 130; x++) {
        level.data[level.height - 11][x] = 'B';
    }

    // Underground blocks
    level.data[level.height - 7][168] = 'B';
    level.data[level.height - 7][169] = '?mushroom';
    level.data[level.height - 7][170] = 'B';

    // Pipes
    const pipes = [
        { x: 28, height: 2 },
        { x: 38, height: 3 },
        { x: 46, height: 4 },
        { x: 57, height: 4 },
        { x: 163, height: 2 },
        { x: 179, height: 2 }
    ];

    pipes.forEach(pipe => {
        for (let h = 0; h < pipe.height; h++) {
            level.data[level.height - 3 - h][pipe.x] = 'PL';
            level.data[level.height - 3 - h][pipe.x + 1] = 'PR';
        }
    });

    // Flag pole
    for (let y = level.height - 3; y >= level.height - 12; y--) {
        level.data[y][198] = 'POLE';
    }
    level.data[level.height - 12][197] = 'FLAG';

    // Castle
    for (let y = level.height - 3; y >= level.height - 7; y--) {
        for (let x = 202; x <= 207; x++) {
            level.data[y][x] = 'CASTLE';
        }
    }

    // Stairs before flag
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][189 + i] = 'STAIR';
        }
    }

    // Stairs after flag
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][199 + i] = 'STAIR';
        }
    }
};

// ==================== ENEMY SPAWNING ====================
const spawnEnemies = () => {
    enemies.length = 0;

    // Goombas
    const goombaPositions = [22, 40, 51, 54, 82, 84, 97, 99, 114, 116, 122, 124, 126, 128, 174, 176];
    goombaPositions.forEach(x => {
        enemies.push(createGoomba(x * TILE_SIZE, (level.height - 4) * TILE_SIZE));
    });

    // Koopas
    const koopaPositions = [30, 108, 121, 163];
    koopaPositions.forEach(x => {
        enemies.push(createKoopa(x * TILE_SIZE, (level.height - 5) * TILE_SIZE));
    });
};

// ==================== COLLISION DETECTION ====================
const getTileAt = (x, y) => {
    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);

    if (tileY < 0 || tileY >= level.height || tileX < 0 || tileX >= level.width) {
        return 0;
    }

    return level.data[tileY][tileX];
};

const setTileAt = (x, y, value) => {
    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);

    if (tileY >= 0 && tileY < level.height && tileX >= 0 && tileX < level.width) {
        level.data[tileY][tileX] = value;
    }
};

const isSolid = (tile) => {
    return tile === 'G' || tile === 'B' || tile === 'PL' || tile === 'PR' ||
           tile === 'STAIR' || tile === 'CASTLE' || tile === 'POLE' ||
           (typeof tile === 'string' && tile.startsWith('?'));
};

const checkCollisionAABB = (a, b) => {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
};

// ==================== MARIO PHYSICS ====================
const updateMario = (deltaTime) => {
    if (gameState.state === GAME_STATE.DYING || gameState.state === GAME_STATE.WIN) {
        return;
    }

    const maxSpeed = keys.run ? MARIO_MAX_RUN_SPEED : MARIO_MAX_SPEED;

    // Horizontal movement
    if (keys.left) {
        mario.velocityX -= MARIO_ACCELERATION;
        mario.direction = -1;
    }
    if (keys.right) {
        mario.velocityX += MARIO_ACCELERATION;
        mario.direction = 1;
    }

    // Apply friction
    if (!keys.left && !keys.right) {
        mario.velocityX *= MARIO_FRICTION;
    }

    // Limit speed
    mario.velocityX = Math.max(-maxSpeed, Math.min(maxSpeed, mario.velocityX));

    // Jumping
    if (keysPressed.jump && mario.onGround) {
        mario.velocityY = mario.big ? MARIO_BIG_JUMP_POWER : MARIO_JUMP_POWER;
        mario.onGround = false;
        mario.jumpHeld = true;
        keysPressed.jump = false;
        sounds.jump();
    }

    // Variable jump height
    if (!keys.jump && mario.jumpHeld && mario.velocityY < 0) {
        mario.velocityY *= 0.5;
        mario.jumpHeld = false;
    }

    // Fireball shooting - cooldown system
    if (mario.fireballCooldown > 0) {
        mario.fireballCooldown--;
    }

    if (keysPressed.run && mario.flower && fireballs.length < 2 && mario.fireballCooldown === 0) {
        const fireballY = mario.big ? mario.y + 12 : mario.y + 6;
        fireballs.push(createFireball(mario.x + (mario.direction > 0 ? mario.width : 0), fireballY, mario.direction));
        keysPressed.run = false;
        mario.fireballCooldown = 20; // Cooldown to prevent spam
        sounds.fireball();
    }

    // Gravity
    mario.velocityY += GRAVITY;
    mario.velocityY = Math.min(mario.velocityY, MAX_FALL_SPEED);

    // Update position
    mario.x += mario.velocityX;
    mario.y += mario.velocityY;

    // Handle growing/shrinking animation
    if (mario.growing > 0) {
        mario.growing--;
        if (mario.growing === 0) {
            mario.height = mario.big ? MARIO_BIG_HEIGHT : MARIO_HEIGHT;
        }
    }

    // Handle invincibility
    if (mario.invincible > 0) {
        mario.invincible--;
    }

    // Collision detection
    handleMarioCollision();

    // Keep Mario in bounds
    if (mario.x < 0) mario.x = 0;

    // Death by falling
    if (mario.y > CANVAS_HEIGHT + 100) {
        marioHit();
    }

    // Animation
    mario.animTimer += deltaTime;
    if (mario.animTimer > 100) {
        mario.animTimer = 0;
        mario.animFrame = (mario.animFrame + 1) % 3;
    }

    // Update camera
    const cameraTarget = mario.x - CANVAS_WIDTH / 3;
    gameState.cameraX = Math.max(0, Math.min(cameraTarget, level.width * TILE_SIZE - CANVAS_WIDTH));
};

const handleMarioCollision = () => {
    mario.onGround = false;

    const marioHeight = mario.growing > 0 ? MARIO_BIG_HEIGHT : mario.height;

    // Bottom collision
    const bottomY = mario.y + marioHeight;
    const bottomLeftTile = getTileAt(mario.x + 2, bottomY);
    const bottomRightTile = getTileAt(mario.x + mario.width - 2, bottomY);

    if (isSolid(bottomLeftTile) || isSolid(bottomRightTile)) {
        mario.y = Math.floor(bottomY / TILE_SIZE) * TILE_SIZE - marioHeight;
        mario.velocityY = 0;
        mario.onGround = true;
    }

    // Top collision
    const topY = mario.y;
    const topLeftTile = getTileAt(mario.x + 2, topY);
    const topRightTile = getTileAt(mario.x + mario.width - 2, topY);

    if (isSolid(topLeftTile) || isSolid(topRightTile)) {
        const tileY = Math.floor(topY / TILE_SIZE);
        const tileX = isSolid(topLeftTile) ? Math.floor((mario.x + 2) / TILE_SIZE) : Math.floor((mario.x + mario.width - 2) / TILE_SIZE);

        hitBlock(tileX, tileY);

        mario.y = (tileY + 1) * TILE_SIZE;
        mario.velocityY = 0;
    }

    // Left collision
    const leftX = mario.x;
    const leftTopTile = getTileAt(leftX, mario.y + 2);
    const leftBottomTile = getTileAt(leftX, mario.y + marioHeight - 2);

    if (isSolid(leftTopTile) || isSolid(leftBottomTile)) {
        mario.x = Math.ceil(leftX / TILE_SIZE) * TILE_SIZE;
        mario.velocityX = 0;
    }

    // Right collision
    const rightX = mario.x + mario.width;
    const rightTopTile = getTileAt(rightX, mario.y + 2);
    const rightBottomTile = getTileAt(rightX, mario.y + marioHeight - 2);

    if (isSolid(rightTopTile) || isSolid(rightBottomTile)) {
        mario.x = Math.floor(rightX / TILE_SIZE) * TILE_SIZE - mario.width;
        mario.velocityX = 0;
    }
};

const hitBlock = (tileX, tileY) => {
    const tile = level.data[tileY][tileX];

    if (tile === 'B') {
        if (mario.big) {
            setTileAt(tileX * TILE_SIZE, tileY * TILE_SIZE, 0);
            gameState.score += 50;
            sounds.breakBlock();
        } else {
            sounds.bump();
        }
    } else if (typeof tile === 'string' && tile.startsWith('?')) {
        const content = tile.split('?')[1];

        if (content === 'coin') {
            coins.push(createCoin(tileX * TILE_SIZE, tileY * TILE_SIZE, true));
            gameState.coins++;
            gameState.score += 200;
            sounds.coin();
            if (gameState.coins >= 100) {
                gameState.coins -= 100;
                gameState.lives++;
            }
        } else if (content === 'mushroom') {
            if (mario.big) {
                powerups.push(createFireFlower(tileX * TILE_SIZE, tileY * TILE_SIZE));
            } else {
                powerups.push(createMushroom(tileX * TILE_SIZE, tileY * TILE_SIZE));
            }
            sounds.powerupAppear();
        }

        setTileAt(tileX * TILE_SIZE, tileY * TILE_SIZE, '?empty');
    } else {
        sounds.bump();
    }
};

const marioHit = () => {
    if (mario.invincible > 0) return;

    if (mario.big || mario.flower) {
        mario.big = false;
        mario.flower = false;
        mario.growing = 30;
        mario.invincible = 120;
        mario.height = MARIO_HEIGHT;
        sounds.bump();
    } else {
        gameState.state = GAME_STATE.DYING;
        gameState.deathTimer = 120;
        mario.velocityY = -12;
        gameState.lives--;
        sounds.die();
    }
};

// ==================== ENEMIES ====================
const updateEnemies = () => {
    enemies.forEach(enemy => {
        if (enemy.dead) {
            if (enemy.deathTimer > 0) {
                enemy.deathTimer--;
                if (enemy.deathTimer === 0) {
                    enemies.splice(enemies.indexOf(enemy), 1);
                }
            }
            return;
        }

        // Only update enemies near the camera
        if (enemy.x < gameState.cameraX - 100 || enemy.x > gameState.cameraX + CANVAS_WIDTH + 100) {
            return;
        }

        if (enemy.type === 'goomba') {
            updateGoomba(enemy);
        } else if (enemy.type === 'koopa') {
            updateKoopa(enemy);
        }

        // Check collision with Mario
        if (gameState.state === GAME_STATE.PLAYING && !mario.invincible) {
            checkEnemyMarioCollision(enemy);
        }
    });
};

const updateGoomba = (goomba) => {
    if (goomba.squished) {
        if (goomba.deathTimer === 0) {
            goomba.dead = true;
        }
        return;
    }

    goomba.velocityY += GRAVITY;
    goomba.y += goomba.velocityY;
    goomba.x += goomba.velocityX;

    // Ground collision
    const bottomY = goomba.y + goomba.height;
    if (isSolid(getTileAt(goomba.x + 2, bottomY)) || isSolid(getTileAt(goomba.x + goomba.width - 2, bottomY))) {
        goomba.y = Math.floor(bottomY / TILE_SIZE) * TILE_SIZE - goomba.height;
        goomba.velocityY = 0;
    }

    // Wall collision
    if (isSolid(getTileAt(goomba.x + (goomba.velocityX > 0 ? goomba.width : 0), goomba.y + goomba.height / 2))) {
        goomba.velocityX *= -1;
    }
};

const updateKoopa = (koopa) => {
    if (koopa.shell && !koopa.shellMoving) {
        koopa.shellTimer++;
        return;
    }

    koopa.velocityY += GRAVITY;
    koopa.y += koopa.velocityY;
    koopa.x += koopa.velocityX;

    // Ground collision
    const bottomY = koopa.y + koopa.height;
    if (isSolid(getTileAt(koopa.x + 2, bottomY)) || isSolid(getTileAt(koopa.x + koopa.width - 2, bottomY))) {
        koopa.y = Math.floor(bottomY / TILE_SIZE) * TILE_SIZE - koopa.height;
        koopa.velocityY = 0;
    }

    // Wall collision
    if (isSolid(getTileAt(koopa.x + (koopa.velocityX > 0 ? koopa.width : 0), koopa.y + koopa.height / 2))) {
        koopa.velocityX *= -1;
    }
};

const checkEnemyMarioCollision = (enemy) => {
    const marioBox = {
        x: mario.x,
        y: mario.y,
        width: mario.width,
        height: mario.growing > 0 ? MARIO_BIG_HEIGHT : mario.height
    };

    if (checkCollisionAABB(marioBox, enemy)) {
        // Stomp detection
        if (mario.velocityY > 0 && marioBox.y + marioBox.height - 8 < enemy.y + enemy.height / 2) {
            if (enemy.type === 'goomba') {
                enemy.squished = true;
                enemy.deathTimer = 30;
                mario.velocityY = -6;
                gameState.score += 100;
                sounds.stomp();
            } else if (enemy.type === 'koopa') {
                if (enemy.shell) {
                    if (!enemy.shellMoving) {
                        enemy.shellMoving = true;
                        enemy.velocityX = mario.x < enemy.x ? 5 : -5;
                    } else {
                        enemy.shellMoving = false;
                        enemy.velocityX = 0;
                    }
                } else {
                    enemy.shell = true;
                    enemy.height = 16;
                    enemy.velocityX = 0;
                }
                mario.velocityY = -6;
                gameState.score += 100;
                sounds.stomp();
            }
        } else {
            // Hit by enemy
            if (enemy.type === 'koopa' && enemy.shell && !enemy.shellMoving) {
                enemy.shellMoving = true;
                enemy.velocityX = mario.x < enemy.x ? 5 : -5;
            } else {
                marioHit();
            }
        }
    }
};

// ==================== POWERUPS ====================
const updatePowerups = () => {
    powerups.forEach(powerup => {
        if (powerup.collected) {
            powerups.splice(powerups.indexOf(powerup), 1);
            return;
        }

        if (powerup.spawning) {
            powerup.y -= 0.5;
            if (powerup.y <= powerup.spawnY - TILE_SIZE) {
                powerup.spawning = false;
            }
            return;
        }

        if (powerup.type === 'mushroom') {
            powerup.velocityY += GRAVITY;
            powerup.y += powerup.velocityY;
            powerup.x += powerup.velocityX;

            // Ground collision
            const bottomY = powerup.y + powerup.height;
            if (isSolid(getTileAt(powerup.x + 2, bottomY)) || isSolid(getTileAt(powerup.x + powerup.width - 2, bottomY))) {
                powerup.y = Math.floor(bottomY / TILE_SIZE) * TILE_SIZE - powerup.height;
                powerup.velocityY = 0;
            }

            // Wall collision
            if (isSolid(getTileAt(powerup.x + (powerup.velocityX > 0 ? powerup.width : 0), powerup.y + powerup.height / 2))) {
                powerup.velocityX *= -1;
            }
        }

        // Collision with Mario
        if (checkCollisionAABB(mario, powerup)) {
            if (powerup.type === 'mushroom') {
                if (!mario.big) {
                    mario.big = true;
                    mario.growing = 30;
                    gameState.score += 1000;
                    sounds.powerup();
                }
            } else if (powerup.type === 'fireflower') {
                mario.big = true;
                mario.flower = true;
                mario.height = MARIO_BIG_HEIGHT;
                gameState.score += 1000;
                sounds.powerup();
            }
            powerup.collected = true;
        }
    });
};

// ==================== COINS ====================
const updateCoins = () => {
    coins.forEach(coin => {
        if (coin.gravity) {
            coin.y += coin.velocityY;
            coin.velocityY += 0.5;
            coin.life--;

            if (coin.life <= 0) {
                coins.splice(coins.indexOf(coin), 1);
            }
        } else {
            if (checkCollisionAABB(mario, coin)) {
                coin.collected = true;
                gameState.coins++;
                gameState.score += 200;
                sounds.coin();
                if (gameState.coins >= 100) {
                    gameState.coins -= 100;
                    gameState.lives++;
                }
                coins.splice(coins.indexOf(coin), 1);
            }
        }
    });
};

// ==================== FIREBALLS ====================
const updateFireballs = () => {
    fireballs.forEach(fireball => {
        fireball.velocityY += GRAVITY;
        fireball.x += fireball.velocityX;
        fireball.y += fireball.velocityY;

        // Ground collision
        const bottomY = fireball.y + fireball.height;
        if (isSolid(getTileAt(fireball.x, bottomY))) {
            fireball.velocityY = -4;
            fireball.bounces++;
        }

        // Check enemy collision
        enemies.forEach(enemy => {
            if (!enemy.dead && checkCollisionAABB(fireball, enemy)) {
                enemy.dead = true;
                enemy.deathTimer = 30;
                fireball.dead = true;
                gameState.score += 100;
            }
        });

        // Remove if off screen or too many bounces
        if (fireball.bounces > 4 || fireball.dead ||
            fireball.x < gameState.cameraX - 50 || fireball.x > gameState.cameraX + CANVAS_WIDTH + 50) {
            fireballs.splice(fireballs.indexOf(fireball), 1);
        }
    });
};

// ==================== FLAG ====================
const checkFlagCollision = () => {
    const flagX = 198 * TILE_SIZE;

    if (mario.x + mario.width >= flagX && mario.x <= flagX + TILE_SIZE && gameState.state === GAME_STATE.PLAYING) {
        gameState.state = GAME_STATE.WIN;
        gameState.winTimer = 180;
        mario.velocityX = 0;
        sounds.flagpole();
    }
};

// ==================== RENDERING ====================
const drawRect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x - gameState.cameraX), Math.floor(y), w, h);
};

const drawTile = (x, y, color) => {
    drawRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE, color);
};

const drawLevel = () => {
    const startTile = Math.floor(gameState.cameraX / TILE_SIZE);
    const endTile = Math.min(startTile + Math.ceil(CANVAS_WIDTH / TILE_SIZE) + 1, level.width);

    for (let y = 0; y < level.height; y++) {
        for (let x = startTile; x < endTile; x++) {
            const tile = level.data[y][x];
            const tx = x * TILE_SIZE - gameState.cameraX;
            const ty = y * TILE_SIZE;

            if (tile === 'G') {
                // Ground block with texture
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#A0522D';
                ctx.fillRect(tx + 2, ty + 2, 12, 12);
                ctx.fillStyle = '#654321';
                ctx.fillRect(tx + 4, ty + 4, 3, 3);
                ctx.fillRect(tx + 9, ty + 9, 3, 3);
            } else if (tile === 'B') {
                // Brick block with pattern
                ctx.fillStyle = '#D2691E';
                ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

                // Brick lines
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(tx, ty + 7, TILE_SIZE, 2);
                ctx.fillRect(tx + 7, ty, 2, 7);
                ctx.fillRect(tx + 7, ty + 9, 2, 7);

                // Highlights
                ctx.fillStyle = '#F4A460';
                ctx.fillRect(tx + 1, ty + 1, 2, 2);
                ctx.fillRect(tx + 10, ty + 10, 2, 2);
            } else if (typeof tile === 'string' && tile.startsWith('?')) {
                const isEmpty = tile.includes('empty');

                if (isEmpty) {
                    // Used block
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#654321';
                    ctx.fillRect(tx + 2, ty + 2, 12, 12);
                } else {
                    // Question block
                    ctx.fillStyle = '#FFA500';
                    ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

                    // Border
                    ctx.fillStyle = '#FF8C00';
                    ctx.fillRect(tx + 2, ty + 2, 12, 12);

                    // Question mark
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(tx + 6, ty + 3, 4, 2);
                    ctx.fillRect(tx + 8, ty + 5, 2, 2);
                    ctx.fillRect(tx + 6, ty + 7, 2, 4);
                    ctx.fillRect(tx + 6, ty + 12, 2, 2);

                    // Shine effect
                    ctx.fillStyle = '#FFED4E';
                    ctx.fillRect(tx + 1, ty + 1, 2, 2);
                }
            } else if (tile === 'PL' || tile === 'PR') {
                // Pipe
                ctx.fillStyle = '#2ECC40';
                ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

                // Pipe rim
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(tx, ty, TILE_SIZE, 3);

                // Highlights
                ctx.fillStyle = '#7FFF00';
                ctx.fillRect(tx + (tile === 'PL' ? 2 : 10), ty + 4, 3, 8);

                // Shadows
                ctx.fillStyle = '#228B22';
                ctx.fillRect(tx + (tile === 'PR' ? 2 : 10), ty + 4, 3, 8);
            } else if (tile === 'STAIR') {
                // Stairs
                ctx.fillStyle = '#D2691E';
                ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(tx + 2, ty + 2, 12, 12);
            } else if (tile === 'CASTLE') {
                // Castle
                ctx.fillStyle = '#696969';
                ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
                ctx.fillStyle = '#505050';
                ctx.fillRect(tx + 4, ty + 4, 8, 8);
            } else if (tile === 'POLE') {
                // Flag pole
                ctx.fillStyle = '#F5DEB3';
                ctx.fillRect(tx + 7, ty, 2, TILE_SIZE);
            } else if (tile === 'FLAG') {
                // Flag
                ctx.fillStyle = '#FF0000';
                ctx.fillRect(tx, ty, 12, 8);
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(tx + 2, ty + 2, 3, 3);
            }
        }
    }

    // Draw clouds
    const cloudY = [80, 120, 90];
    const cloudX = [100, 300, 500, 700, 1100, 1400, 1800, 2300, 2700];
    cloudX.forEach((cx, i) => {
        const cy = cloudY[i % cloudY.length];
        const cloudX = cx - gameState.cameraX;

        // Cloud body
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cloudX + 8, cy, 32, 16);
        ctx.fillRect(cloudX + 16, cy - 8, 16, 24);
        ctx.fillRect(cloudX, cy + 8, 48, 8);

        // Cloud details
        ctx.fillRect(cloudX + 4, cy + 12, 8, 4);
        ctx.fillRect(cloudX + 36, cy + 12, 8, 4);
    });

    // Draw bushes
    const bushX = [150, 450, 850, 1250, 1650, 2050];
    bushX.forEach(bx => {
        const bushScreenX = bx - gameState.cameraX;
        const bushY = (level.height - 3) * TILE_SIZE;

        // Bush body
        ctx.fillStyle = '#2ECC40';
        ctx.fillRect(bushScreenX + 8, bushY, 32, 16);
        ctx.fillRect(bushScreenX + 16, bushY - 4, 16, 20);

        // Bush details
        ctx.fillStyle = '#00AA00';
        ctx.fillRect(bushScreenX + 12, bushY + 4, 8, 8);
        ctx.fillRect(bushScreenX + 24, bushY + 4, 8, 8);

        // Bush highlights
        ctx.fillStyle = '#7FFF00';
        ctx.fillRect(bushScreenX + 18, bushY + 2, 4, 4);
    });
};

const drawMario = () => {
    const mx = Math.floor(mario.x - gameState.cameraX);
    const my = Math.floor(mario.y);

    if (gameState.state === GAME_STATE.DYING) {
        // Death animation - Mario flipping
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(mx + 3, my, 8, 2);
        ctx.fillRect(mx + 2, my + 2, 10, 6);
        ctx.fillRect(mx + 4, my + 8, 6, 6);
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(mx + 5, my + 10, 4, 4);
        return;
    }

    const blinking = mario.invincible > 0 && Math.floor(mario.invincible / 5) % 2 === 0;

    if (!blinking) {
        const skinColor = mario.flower ? '#FFD4A3' : '#FFD4A3';
        const shirtColor = mario.flower ? '#FFFFFF' : '#FF0000';
        const hatColor = mario.flower ? '#FFFFFF' : '#FF0000';

        // Small Mario
        if (!mario.big && mario.height === MARIO_HEIGHT) {
            // Hat
            ctx.fillStyle = hatColor;
            ctx.fillRect(mx + 3, my, 8, 3);
            ctx.fillRect(mx + 2, my + 3, 2, 2);
            ctx.fillRect(mx + 9, my + 3, 2, 2);

            // Face
            ctx.fillStyle = skinColor;
            ctx.fillRect(mx + 4, my + 3, 5, 4);

            // Eyes
            ctx.fillStyle = '#000000';
            ctx.fillRect(mx + (mario.direction > 0 ? 7 : 5), my + 4, 2, 2);

            // Mustache
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(mx + 4, my + 6, 6, 1);

            // Shirt
            ctx.fillStyle = shirtColor;
            ctx.fillRect(mx + 3, my + 7, 8, 4);

            // Overalls
            ctx.fillStyle = '#0000FF';
            ctx.fillRect(mx + 4, my + 8, 6, 3);
            ctx.fillRect(mx + 2, my + 11, 3, 3);
            ctx.fillRect(mx + 9, my + 11, 3, 3);

            // Buttons
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(mx + 5, my + 8, 1, 1);
            ctx.fillRect(mx + 8, my + 8, 1, 1);

            // Shoes
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(mx + 2, my + 14, 4, 2);
            ctx.fillRect(mx + 8, my + 14, 4, 2);
        } else {
            // Big Mario
            // Hat
            ctx.fillStyle = hatColor;
            ctx.fillRect(mx + 3, my, 8, 4);
            ctx.fillRect(mx + 2, my + 4, 2, 3);
            ctx.fillRect(mx + 9, my + 4, 2, 3);

            // Face
            ctx.fillStyle = skinColor;
            ctx.fillRect(mx + 4, my + 4, 5, 6);

            // Eyes
            ctx.fillStyle = '#000000';
            ctx.fillRect(mx + (mario.direction > 0 ? 7 : 5), my + 6, 2, 2);

            // Mustache
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(mx + 4, my + 9, 6, 2);

            // Shirt
            ctx.fillStyle = shirtColor;
            ctx.fillRect(mx + 3, my + 11, 8, 6);

            // Overalls
            ctx.fillStyle = '#0000FF';
            ctx.fillRect(mx + 4, my + 13, 6, 8);
            ctx.fillRect(mx + 2, my + 21, 3, 6);
            ctx.fillRect(mx + 9, my + 21, 3, 6);

            // Buttons
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(mx + 5, my + 14, 1, 1);
            ctx.fillRect(mx + 8, my + 14, 1, 1);
            ctx.fillRect(mx + 5, my + 17, 1, 1);
            ctx.fillRect(mx + 8, my + 17, 1, 1);

            // Gloves
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(mx + 1, my + 16, 2, 3);
            ctx.fillRect(mx + 11, my + 16, 2, 3);

            // Shoes
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(mx + 2, my + 27, 4, 5);
            ctx.fillRect(mx + 8, my + 27, 4, 5);
        }
    }
};

const drawEnemies = () => {
    enemies.forEach(enemy => {
        if (enemy.x < gameState.cameraX - 50 || enemy.x > gameState.cameraX + CANVAS_WIDTH + 50) {
            return;
        }

        const ex = Math.floor(enemy.x - gameState.cameraX);
        const ey = Math.floor(enemy.y);

        if (enemy.type === 'goomba') {
            if (enemy.squished) {
                // Squished goomba
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(ex, ey + 12, 16, 4);
                ctx.fillStyle = '#654321';
                ctx.fillRect(ex + 2, ey + 13, 12, 2);
            } else {
                // Mushroom head
                ctx.fillStyle = '#8B4513';
                ctx.fillRect(ex + 2, ey, 12, 3);
                ctx.fillRect(ex, ey + 3, 16, 6);

                // Darker top of head
                ctx.fillStyle = '#654321';
                ctx.fillRect(ex + 3, ey + 1, 10, 2);

                // Body
                ctx.fillStyle = '#A0522D';
                ctx.fillRect(ex + 3, ey + 9, 10, 5);

                // Eyes (angry expression)
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(ex + 4, ey + 5, 3, 3);
                ctx.fillRect(ex + 9, ey + 5, 3, 3);

                ctx.fillStyle = '#000000';
                ctx.fillRect(ex + 5, ey + 6, 2, 2);
                ctx.fillRect(ex + 10, ey + 6, 2, 2);

                // Eyebrows (angry)
                ctx.fillStyle = '#000000';
                ctx.fillRect(ex + 4, ey + 4, 3, 1);
                ctx.fillRect(ex + 9, ey + 4, 3, 1);

                // Fangs
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(ex + 5, ey + 8, 2, 1);
                ctx.fillRect(ex + 9, ey + 8, 2, 1);

                // Feet
                ctx.fillStyle = '#654321';
                ctx.fillRect(ex + 2, ey + 14, 4, 2);
                ctx.fillRect(ex + 10, ey + 14, 4, 2);
            }
        } else if (enemy.type === 'koopa') {
            if (enemy.shell) {
                // Shell only
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(ex + 2, ey + 2, 12, 10);

                // Shell rim
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(ex, ey + 4, 16, 2);
                ctx.fillRect(ex, ey + 10, 16, 2);

                // Shell pattern
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(ex + 6, ey + 6, 4, 4);

                ctx.fillStyle = '#00AA00';
                ctx.fillRect(ex + 7, ey + 7, 2, 2);
            } else {
                // Shell
                ctx.fillStyle = '#00AA00';
                ctx.fillRect(ex + 2, ey + 8, 12, 10);

                // Shell rim
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(ex, ey + 10, 16, 2);
                ctx.fillRect(ex, ey + 16, 16, 2);

                // Shell pattern
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(ex + 6, ey + 12, 4, 4);

                ctx.fillStyle = '#00AA00';
                ctx.fillRect(ex + 7, ey + 13, 2, 2);

                // Head
                ctx.fillStyle = '#FFE4B5';
                ctx.fillRect(ex + 5, ey + 2, 6, 6);

                // Snout
                ctx.fillStyle = '#FFD4A3';
                ctx.fillRect(ex + 4, ey + 5, 4, 3);

                // Eyes
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(ex + 6, ey + 3, 2, 2);
                ctx.fillRect(ex + 9, ey + 3, 2, 2);

                ctx.fillStyle = '#000000';
                ctx.fillRect(ex + 7, ey + 4, 1, 1);
                ctx.fillRect(ex + 10, ey + 4, 1, 1);

                // Legs
                ctx.fillStyle = '#FFE4B5';
                ctx.fillRect(ex + 2, ey + 18, 4, 6);
                ctx.fillRect(ex + 10, ey + 18, 4, 6);

                // Feet
                ctx.fillStyle = '#FFD4A3';
                ctx.fillRect(ex + 1, ey + 22, 5, 2);
                ctx.fillRect(ex + 10, ey + 22, 5, 2);
            }
        }
    });
};

const drawPowerups = () => {
    powerups.forEach(powerup => {
        const px = Math.floor(powerup.x - gameState.cameraX);
        const py = Math.floor(powerup.y);

        if (powerup.type === 'mushroom') {
            // Mushroom cap
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(px + 2, py, 12, 2);
            ctx.fillRect(px, py + 2, 16, 6);

            // White spots
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(px + 3, py + 3, 3, 3);
            ctx.fillRect(px + 10, py + 3, 3, 3);

            // Stem
            ctx.fillStyle = '#FFE4B5';
            ctx.fillRect(px + 4, py + 8, 8, 6);

            // Shading on stem
            ctx.fillStyle = '#FFD4A3';
            ctx.fillRect(px + 5, py + 9, 6, 4);

            // Eyes
            ctx.fillStyle = '#000000';
            ctx.fillRect(px + 5, py + 10, 2, 2);
            ctx.fillRect(px + 9, py + 10, 2, 2);
        } else if (powerup.type === 'fireflower') {
            // Petals
            const petalColor1 = Math.floor(Date.now() / 200) % 2 === 0 ? '#FF4500' : '#FFD700';
            const petalColor2 = Math.floor(Date.now() / 200) % 2 === 0 ? '#FFD700' : '#FF4500';

            ctx.fillStyle = petalColor1;
            ctx.fillRect(px + 6, py, 4, 3);

            ctx.fillStyle = petalColor2;
            ctx.fillRect(px + 2, py + 3, 4, 4);
            ctx.fillRect(px + 10, py + 3, 4, 4);
            ctx.fillRect(px + 6, py + 6, 4, 3);

            // Center
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(px + 6, py + 3, 4, 4);

            // Stem
            ctx.fillStyle = '#00AA00';
            ctx.fillRect(px + 7, py + 9, 2, 5);

            // Leaves
            ctx.fillStyle = '#228B22';
            ctx.fillRect(px + 4, py + 11, 3, 2);
            ctx.fillRect(px + 9, py + 11, 3, 2);
        }
    });
};

const drawCoins = () => {
    coins.forEach(coin => {
        const cx = Math.floor(coin.x - gameState.cameraX);
        const cy = Math.floor(coin.y);

        // Coin body
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(cx + 5, cy + 2, 6, 12);
        ctx.fillRect(cx + 4, cy + 4, 8, 8);

        // Highlight
        ctx.fillStyle = '#FFED4E';
        ctx.fillRect(cx + 5, cy + 3, 2, 2);
        ctx.fillRect(cx + 6, cy + 6, 2, 4);

        // Shadow
        ctx.fillStyle = '#DAA520';
        ctx.fillRect(cx + 9, cy + 10, 2, 3);
    });
};

const drawFireballs = () => {
    fireballs.forEach(fireball => {
        const fx = Math.floor(fireball.x - gameState.cameraX);
        const fy = Math.floor(fireball.y);

        // Fireball core
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(fx + 2, fy + 2, 4, 4);

        // Fireball middle
        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(fx + 1, fy + 1, 6, 6);

        // Fireball outer
        ctx.fillStyle = '#FF4500';
        ctx.fillRect(fx, fy, 8, 8);

        // Fireball edges
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(fx, fy, 8, 1);
        ctx.fillRect(fx, fy + 7, 8, 1);
        ctx.fillRect(fx, fy, 1, 8);
        ctx.fillRect(fx + 7, fy, 1, 8);
    });
};

const drawHUD = () => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 32);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px monospace';
    ctx.fillText(`MARIO`, 10, 20);
    ctx.fillText(`${gameState.score.toString().padStart(6, '0')}`, 10, 30);

    ctx.fillText(`COINS`, 120, 20);
    ctx.fillText(`x${gameState.coins.toString().padStart(2, '0')}`, 120, 30);

    ctx.fillText(`WORLD`, 230, 20);
    ctx.fillText(`1-1`, 230, 30);

    ctx.fillText(`TIME`, 340, 20);
    ctx.fillText(`${gameState.time}`, 340, 30);

    ctx.fillText(`LIVES`, 450, 20);
    ctx.fillText(`x${gameState.lives}`, 450, 30);
};

// ==================== GAME LOOP ====================
let lastTime = 0;
let timeAccumulator = 0;

const gameLoop = (currentTime) => {
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;

    // Update time counter
    timeAccumulator += deltaTime;
    if (timeAccumulator >= 1000 && gameState.state === GAME_STATE.PLAYING) {
        timeAccumulator -= 1000;
        gameState.time--;
        if (gameState.time <= 0) {
            marioHit();
        }
    }

    // Update game state
    if (gameState.state === GAME_STATE.PLAYING) {
        updateMario(deltaTime);
        updateEnemies();
        updatePowerups();
        updateCoins();
        updateFireballs();
        checkFlagCollision();
    } else if (gameState.state === GAME_STATE.DYING) {
        mario.y += mario.velocityY;
        mario.velocityY += GRAVITY;
        gameState.deathTimer--;

        if (gameState.deathTimer <= 0) {
            if (gameState.lives <= 0) {
                gameState.state = GAME_STATE.GAME_OVER;
            } else {
                resetLevel();
            }
        }
    } else if (gameState.state === GAME_STATE.WIN) {
        gameState.winTimer--;
        mario.y = Math.min(mario.y + 2, (level.height - 3) * TILE_SIZE - mario.height);

        if (gameState.winTimer <= 0) {
            // Level complete
            alert('Level Complete! Score: ' + gameState.score);
            location.reload();
        }
    }

    // Render
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    drawLevel();
    drawCoins();
    drawPowerups();
    drawEnemies();
    drawFireballs();
    drawMario();
    drawHUD();

    requestAnimationFrame(gameLoop);
};

// ==================== GAME INITIALIZATION ====================
const startGame = () => {
    document.getElementById('startScreen').classList.add('hidden');
    gameState.state = GAME_STATE.PLAYING;
    initLevel();
    spawnEnemies();
    mario = createMario();
    mario.y = (level.height - 5) * TILE_SIZE;
};

const resetLevel = () => {
    gameState.state = GAME_STATE.PLAYING;
    gameState.time = 400;
    mario = createMario();
    mario.y = (level.height - 5) * TILE_SIZE;
    gameState.cameraX = 0;
    enemies.length = 0;
    powerups.length = 0;
    coins.length = 0;
    fireballs.length = 0;
    initLevel();
    spawnEnemies();
};

// Initialize level and entities before game loop
initLevel();
spawnEnemies();
mario.y = (level.height - 5) * TILE_SIZE;

// Start game loop
requestAnimationFrame(gameLoop);
