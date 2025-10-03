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
    time: 600, // Level 1: 600 seconds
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

// ==================== FACE IMAGES ====================
const faceImages = {
    loaded: false,
    images: []
};

// Preload politician face images
const preloadFaceImages = async () => {
    // List of face image filenames (you'll add your images here)
    const faceFiles = [
        'politician1.png',
        'politician2.png',
        'politician3.png',
        // Add more as needed
    ];

    const loadPromises = faceFiles.map(filename => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                faceImages.images.push(img);
                resolve();
            };
            img.onerror = () => {
                console.warn(`Failed to load face image: ${filename}`);
                resolve(); // Continue even if image fails to load
            };
            img.src = `assets/faces/${filename}`;
        });
    });

    await Promise.all(loadPromises);
    faceImages.loaded = true;
    console.log(`Loaded ${faceImages.images.length} politician face images`);
};

// Get a random face image
const getRandomFace = () => {
    if (faceImages.images.length === 0) return null;
    return faceImages.images[Math.floor(Math.random() * faceImages.images.length)];
};

// ==================== AUDIO SETUP ====================
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let backgroundMusicTimeout = null;
let musicPlaying = false;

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

const playBackgroundMusic = () => {
    if (!musicPlaying || gameState.state !== GAME_STATE.PLAYING || (!mario.big && !mario.flower)) return;

    // Simplified Super Mario Bros overworld theme melody
    const melody = [
        {note: 659, duration: 0.15}, // E
        {note: 659, duration: 0.15}, // E
        {note: 0, duration: 0.15},   // rest
        {note: 659, duration: 0.15}, // E
        {note: 0, duration: 0.15},   // rest
        {note: 523, duration: 0.15}, // C
        {note: 659, duration: 0.15}, // E
        {note: 0, duration: 0.15},   // rest
        {note: 784, duration: 0.15}, // G
        {note: 0, duration: 0.45},   // rest
        {note: 392, duration: 0.15}, // G (lower)
        {note: 0, duration: 0.45},   // rest
        {note: 523, duration: 0.15}, // C
        {note: 0, duration: 0.3},    // rest
        {note: 392, duration: 0.15}, // G
        {note: 0, duration: 0.3},    // rest
        {note: 330, duration: 0.15}, // E (lower)
        {note: 0, duration: 0.3},    // rest
        {note: 440, duration: 0.15}, // A
        {note: 0, duration: 0.15},   // rest
        {note: 494, duration: 0.15}, // B
        {note: 0, duration: 0.15},   // rest
        {note: 466, duration: 0.15}, // Bb
        {note: 440, duration: 0.15}, // A
        {note: 0, duration: 0.15},   // rest
        {note: 392, duration: 0.2},  // G
        {note: 659, duration: 0.2},  // E
        {note: 784, duration: 0.2},  // G
        {note: 880, duration: 0.15}, // A
        {note: 0, duration: 0.15},   // rest
        {note: 698, duration: 0.15}, // F
        {note: 784, duration: 0.15}, // G
        {note: 0, duration: 0.15},   // rest
        {note: 659, duration: 0.15}, // E
        {note: 0, duration: 0.15},   // rest
        {note: 523, duration: 0.15}, // C
        {note: 587, duration: 0.15}, // D
        {note: 494, duration: 0.15}  // B
    ];

    let time = 0;
    melody.forEach(({note, duration}) => {
        if (note > 0) {
            setTimeout(() => {
                if (musicPlaying && gameState.state === GAME_STATE.PLAYING) {
                    playSound(note, duration * 0.9, 'square', 0.08);
                }
            }, time * 1000);
        }
        time += duration;
    });

    // Loop the music
    backgroundMusicTimeout = setTimeout(() => {
        if (musicPlaying && gameState.state === GAME_STATE.PLAYING && (mario.big || mario.flower)) {
            playBackgroundMusic();
        }
    }, time * 1000);
};

const startBackgroundMusic = () => {
    musicPlaying = true;
    playBackgroundMusic();
};

const stopBackgroundMusic = () => {
    musicPlaying = false;
    if (backgroundMusicTimeout) {
        clearTimeout(backgroundMusicTimeout);
        backgroundMusicTimeout = null;
    }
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
    },
    victory: () => {
        // Classic Mario victory fanfare
        const melody = [
            {note: 392, duration: 0.15},
            {note: 523, duration: 0.15},
            {note: 659, duration: 0.15},
            {note: 784, duration: 0.3},
            {note: 659, duration: 0.3},
            {note: 784, duration: 0.6}
        ];
        let time = 0;
        melody.forEach(({note, duration}) => {
            setTimeout(() => playSound(note, duration, 'square', 0.2), time);
            time += duration * 1000;
        });
    },
    firework: () => {
        playSound(800, 0.1, 'sine', 0.15);
        setTimeout(() => playSound(1200, 0.2, 'sine', 0.1), 50);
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

const createKupal = (x, y) => ({
    type: 'kupal',
    x,
    y,
    width: 32,
    height: 32,
    velocityX: 1.5,
    velocityY: 0,
    health: 10,
    maxHealth: 10,
    dead: false,
    deathTimer: 0,
    attackTimer: 0,
    jumpTimer: 0,
    breatheFireTimer: 0,
    direction: -1,
    invincible: 0,
    hitFlash: 0,
    defeated: false,
    faceImage: getRandomFace(),
    hitRotation: 0,
    hitSquish: 0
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
    squished: false,
    faceImage: getRandomFace(),
    hitFlash: 0,
    hitRotation: 0,
    hitSquish: 0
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
    shellTimer: 0,
    faceImage: getRandomFace(),
    hitFlash: 0,
    hitRotation: 0,
    hitSquish: 0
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

const createFirework = (x, y) => ({
    x,
    y,
    particles: [],
    exploded: false,
    life: 60
});

// ==================== GAME ENTITIES ====================
let mario = createMario();
const enemies = [];
const powerups = [];
const coins = [];
const fireballs = [];
const particles = [];
const fireworks = [];
let kupal = null;
let bossFireballs = [];

// ==================== LEVEL DATA ====================
// Block types: G=ground, B=brick, ?=question, P=pipe, F=flag
const level = {
    width: 318, // in tiles (extended by 50%)
    height: 27,
    data: []
};

// Initialize level data
const initLevel = () => {
    // Create empty level
    level.data = Array(level.height).fill(null).map(() => Array(level.width).fill(0));

    if (gameState.level === 2) {
        initLevel2();
        return;
    }

    if (gameState.level === 3) {
        initLevel3();
        return;
    }

    initLevel1();
};

const initLevel1 = () => {

    // Ground (bottom 2 rows)
    for (let x = 0; x < level.width; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Gaps (including new gaps in extended section)
    const gaps = [[69, 71], [86, 88], [153, 155], [195, 197], [230, 232], [265, 267]];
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
    level.data[level.height - 7][105] = '?mushroom'; // Fire flower powerup in middle of game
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

    // Extended section - More blocks and powerups
    // Brick area around x=185-190
    for (let x = 185; x <= 190; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][187] = '?coin';

    // Question blocks area around x=200-210
    level.data[level.height - 7][200] = '?coin';
    level.data[level.height - 7][203] = '?coin';
    level.data[level.height - 7][206] = '?mushroom';
    level.data[level.height - 11][203] = '?coin';

    // Floating brick platform around x=215-220
    for (let x = 215; x <= 220; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    level.data[level.height - 11][217] = '?coin';

    // More blocks around x=235-245
    level.data[level.height - 7][235] = 'B';
    level.data[level.height - 7][236] = '?coin';
    level.data[level.height - 7][237] = 'B';
    level.data[level.height - 7][240] = '?coin';
    level.data[level.height - 7][243] = '?coin';

    // High floating blocks around x=250-255
    for (let x = 250; x <= 255; x++) {
        level.data[level.height - 13][x] = 'B';
    }
    level.data[level.height - 13][252] = '?coin';

    // Final stretch blocks around x=270-280
    level.data[level.height - 7][270] = 'B';
    level.data[level.height - 7][271] = '?coin';
    level.data[level.height - 7][272] = 'B';
    level.data[level.height - 7][275] = '?coin';
    level.data[level.height - 7][278] = '?mushroom';

    // Pipes (including new pipes in extended section)
    const pipes = [
        { x: 28, height: 2 },
        { x: 38, height: 3 },
        { x: 46, height: 4 },
        { x: 57, height: 4 },
        { x: 163, height: 2 },
        { x: 179, height: 2 },
        { x: 210, height: 3 },
        { x: 225, height: 2 },
        { x: 248, height: 4 },
        { x: 260, height: 3 },
        { x: 283, height: 2 }
    ];

    pipes.forEach(pipe => {
        for (let h = 0; h < pipe.height; h++) {
            level.data[level.height - 3 - h][pipe.x] = 'PL';
            level.data[level.height - 3 - h][pipe.x + 1] = 'PR';
        }
    });

    // Flag pole (moved to extend level by 50%)
    for (let y = level.height - 3; y >= level.height - 12; y--) {
        level.data[y][297] = 'POLE';
    }
    level.data[level.height - 12][296] = 'FLAG';

    // Castle (moved to extend level by 50%)
    for (let y = level.height - 3; y >= level.height - 7; y--) {
        for (let x = 301; x <= 306; x++) {
            level.data[y][x] = 'CASTLE';
        }
    }

    // Stairs before flag (moved to extend level by 50%)
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][288 + i] = 'STAIR';
        }
    }

    // Stairs after flag (moved to extend level by 50%)
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][298 + i] = 'STAIR';
        }
    }
};

const initLevel2 = () => {
    // LEVEL 2 - Inspired by classic Mario, 10-20% harder than Level 1
    // Difficulty increases:
    // - Wider gaps (4 tiles vs 2-3 tiles in level 1)
    // - More frequent gaps (10 vs 6 in level 1)
    // - 15 pipes (vs 11 in level 1), many are taller
    // - Higher platforms requiring precise jumps
    // - More enemies: 37 goombas (vs 32), 10 koopas (vs 9)
    // - Less time: 540 seconds (vs 600 in level 1)
    // - More challenging enemy placements near gaps and platforms

    // Ground (bottom 2 rows) - with more gaps for difficulty
    for (let x = 0; x < level.width; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Wider and more frequent gaps (10-20% harder)
    const gaps = [[45, 48], [68, 72], [85, 89], [112, 116], [145, 149], [168, 172], [192, 196], [218, 222], [245, 249], [268, 272]];
    gaps.forEach(([start, end]) => {
        for (let x = start; x <= end; x++) {
            level.data[level.height - 1][x] = 0;
            level.data[level.height - 2][x] = 0;
        }
    });

    // Question blocks and bricks - Level 2 layout (inspired by classic Mario)
    // Starting area - quick introduction
    level.data[level.height - 7][12] = '?coin';
    level.data[level.height - 7][15] = 'B';
    level.data[level.height - 7][16] = '?mushroom';
    level.data[level.height - 7][17] = 'B';

    // First challenging section - high platforms
    for (let x = 22; x <= 26; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    level.data[level.height - 11][24] = '?coin';

    // Mid-air brick challenge
    for (let x = 32; x <= 38; x++) {
        level.data[level.height - 9][x] = 'B';
    }
    level.data[level.height - 9][35] = '?coin';
    level.data[level.height - 13][35] = '?coin';

    // Question block area
    level.data[level.height - 7][52] = '?coin';
    level.data[level.height - 7][55] = '?coin';
    level.data[level.height - 7][58] = '?mushroom';
    level.data[level.height - 11][55] = '?coin';

    // Brick pyramid challenge
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 7 - j][75 + i] = 'B';
        }
    }
    level.data[level.height - 9][77] = '?coin';

    // Floating platforms section
    for (let x = 92; x <= 96; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    level.data[level.height - 11][94] = '?coin';

    for (let x = 100; x <= 104; x++) {
        level.data[level.height - 13][x] = 'B';
    }
    level.data[level.height - 13][102] = '?coin';

    // Long brick stretch with coins
    for (let x = 118; x <= 128; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][120] = '?coin';
    level.data[level.height - 7][123] = '?mushroom';
    level.data[level.height - 7][126] = '?coin';

    // High floating platform challenge
    for (let x = 135; x <= 140; x++) {
        level.data[level.height - 15][x] = 'B';
    }
    level.data[level.height - 15][137] = '?coin';

    // Scattered blocks area
    level.data[level.height - 7][155] = 'B';
    level.data[level.height - 7][156] = '?coin';
    level.data[level.height - 7][157] = 'B';
    level.data[level.height - 11][160] = '?coin';
    level.data[level.height - 9][163] = '?coin';

    // Another pyramid
    for (let i = 0; i < 6; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 7 - j][175 + i] = 'B';
        }
    }
    level.data[level.height - 10][178] = '?mushroom';

    // Extended section - challenging platforms
    for (let x = 200; x <= 205; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][202] = '?coin';

    for (let x = 210; x <= 213; x++) {
        level.data[level.height - 12][x] = 'B';
    }
    level.data[level.height - 12][211] = '?coin';

    // Tricky floating blocks
    level.data[level.height - 9][225] = 'B';
    level.data[level.height - 11][228] = 'B';
    level.data[level.height - 9][231] = 'B';
    level.data[level.height - 7][234] = '?coin';

    // Final stretch - intense section
    for (let x = 252; x <= 257; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][254] = '?coin';
    level.data[level.height - 7][256] = '?mushroom';

    for (let x = 264; x <= 268; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    level.data[level.height - 11][266] = '?coin';

    // Pre-flag challenge
    for (let x = 280; x <= 285; x++) {
        level.data[level.height - 13][x] = 'B';
    }
    level.data[level.height - 13][282] = '?coin';

    // Pipes - more pipes and taller ones
    const pipes = [
        { x: 20, height: 3 },
        { x: 30, height: 4 },
        { x: 42, height: 5 },
        { x: 62, height: 3 },
        { x: 82, height: 4 },
        { x: 108, height: 5 },
        { x: 132, height: 3 },
        { x: 150, height: 4 },
        { x: 165, height: 5 },
        { x: 188, height: 3 },
        { x: 206, height: 4 },
        { x: 238, height: 5 },
        { x: 255, height: 3 },
        { x: 275, height: 4 },
        { x: 288, height: 2 }
    ];

    pipes.forEach(pipe => {
        for (let h = 0; h < pipe.height; h++) {
            level.data[level.height - 3 - h][pipe.x] = 'PL';
            level.data[level.height - 3 - h][pipe.x + 1] = 'PR';
        }
    });

    // Flag pole
    for (let y = level.height - 3; y >= level.height - 12; y--) {
        level.data[y][297] = 'POLE';
    }
    level.data[level.height - 12][296] = 'FLAG';

    // Castle
    for (let y = level.height - 3; y >= level.height - 7; y--) {
        for (let x = 301; x <= 306; x++) {
            level.data[y][x] = 'CASTLE';
        }
    }

    // Stairs before flag
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][288 + i] = 'STAIR';
        }
    }

    // Stairs after flag
    for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][298 + i] = 'STAIR';
        }
    }
};

const initLevel3 = () => {
    // LEVEL 3 - FINAL BOSS LEVEL: Castle/Dungeon themed with Kupal
    // Shorter level focused on platforming challenge leading to boss arena
    // Time limit: 480 seconds (even less than level 2 for intensity)

    // Ground with lava gaps
    for (let x = 0; x < level.width; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Larger, more dangerous lava gaps
    const lavaGaps = [[60, 65], [95, 101], [130, 136], [165, 171], [195, 201]];
    lavaGaps.forEach(([start, end]) => {
        for (let x = start; x <= end; x++) {
            level.data[level.height - 1][x] = 0;
            level.data[level.height - 2][x] = 0;
        }
    });

    // Question blocks - fewer powerups for difficulty
    level.data[level.height - 7][15] = '?coin';
    level.data[level.height - 7][22] = '?mushroom';
    level.data[level.height - 11][28] = '?coin';

    // Challenging brick platforms
    for (let x = 42; x <= 48; x++) {
        level.data[level.height - 9][x] = 'B';
    }
    level.data[level.height - 9][45] = '?coin';

    // High floating platforms
    for (let x = 55; x <= 60; x++) {
        level.data[level.height - 13][x] = 'B';
    }
    level.data[level.height - 13][57] = '?coin';

    // Moving platform section (static bricks)
    for (let x = 78; x <= 82; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    
    for (let x = 90; x <= 94; x++) {
        level.data[level.height - 9][x] = 'B';
    }
    level.data[level.height - 9][92] = '?mushroom';

    // Castle tower structures
    for (let y = level.height - 3; y >= level.height - 10; y--) {
        level.data[y][100] = 'CASTLE';
        level.data[y][101] = 'CASTLE';
    }

    // Tricky platform sequence
    for (let x = 115; x <= 118; x++) {
        level.data[level.height - 15][x] = 'B';
    }
    level.data[level.height - 15][116] = '?coin';

    for (let x = 125; x <= 130; x++) {
        level.data[level.height - 11][x] = 'B';
    }
    level.data[level.height - 11][127] = '?coin';

    // Pre-boss area platforms
    for (let x = 155; x <= 162; x++) {
        level.data[level.height - 7][x] = 'B';
    }
    level.data[level.height - 7][158] = '?mushroom';

    for (let x = 170; x <= 175; x++) {
        level.data[level.height - 13][x] = 'B';
    }
    level.data[level.height - 13][172] = '?coin';

    // Boss arena starts at x=220
    // Elevated platform areas for boss fight
    for (let x = 220; x <= 225; x++) {
        level.data[level.height - 9][x] = 'B';
    }

    for (let x = 270; x <= 275; x++) {
        level.data[level.height - 9][x] = 'B';
    }

    // Central boss arena floor is ground
    for (let x = 230; x <= 265; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Boss bridge at end (after defeating Kupal)
    for (let x = 280; x <= 290; x++) {
        level.data[level.height - 1][x] = 'G';
        level.data[level.height - 2][x] = 'G';
    }

    // Victory castle at end
    for (let y = level.height - 3; y >= level.height - 9; y--) {
        for (let x = 295; x <= 302; x++) {
            level.data[y][x] = 'CASTLE';
        }
    }

    // Castle towers
    for (let y = level.height - 10; y >= level.height - 14; y--) {
        level.data[y][295] = 'CASTLE';
        level.data[y][296] = 'CASTLE';
        level.data[y][301] = 'CASTLE';
        level.data[y][302] = 'CASTLE';
    }

    // Pipes - castle themed
    const pipes = [
        { x: 28, height: 3 },
        { x: 50, height: 4 },
        { x: 85, height: 3 },
        { x: 120, height: 2 },
        { x: 165, height: 3 },
        { x: 200, height: 4 }
    ];

    pipes.forEach(pipe => {
        for (let h = 0; h < pipe.height; h++) {
            level.data[level.height - 3 - h][pipe.x] = 'PL';
            level.data[level.height - 3 - h][pipe.x + 1] = 'PR';
        }
    });

    // Victory bridge
    for (let i = 0; i < 4; i++) {
        for (let j = 0; j <= i; j++) {
            level.data[level.height - 3 - j][291 + i] = 'STAIR';
        }
    }
};

// ==================== ENEMY SPAWNING ====================
const spawnEnemies = () => {
    enemies.length = 0;
    kupal = null;
    bossFireballs = [];

    if (gameState.level === 2) {
        spawnEnemiesLevel2();
        return;
    }

    if (gameState.level === 3) {
        spawnEnemiesLevel3();
        return;
    }

    spawnEnemiesLevel1();
};

const spawnEnemiesLevel1 = () => {

    // Goombas (including new ones in extended section)
    const goombaPositions = [22, 40, 51, 54, 82, 84, 97, 99, 114, 116, 122, 124, 126, 128, 174, 176, 188, 190, 204, 206, 218, 220, 233, 235, 237, 252, 254, 268, 270, 272, 280, 282];
    goombaPositions.forEach(x => {
        enemies.push(createGoomba(x * TILE_SIZE, (level.height - 4) * TILE_SIZE));
    });

    // Koopas (including new ones in extended section)
    const koopaPositions = [30, 108, 121, 163, 198, 228, 245, 263, 277];
    koopaPositions.forEach(x => {
        enemies.push(createKoopa(x * TILE_SIZE, (level.height - 5) * TILE_SIZE));
    });
};

const spawnEnemiesLevel2 = () => {
    // Level 2: ~15% more enemies in trickier positions
    // 37 Goombas (vs 32 in level 1)
    const goombaPositions = [
        // Early section - start easy
        18, 25, 28,
        // Around first gap - more challenging
        40, 43, 50, 53,
        // Around pipes and platforms
        60, 65, 73, 76, 79,
        // Mid section - clusters for difficulty
        90, 93, 95, 98,
        // Around second gap area
        110, 113, 117, 120,
        // Dense section
        130, 133, 136, 139, 142,
        // After big gap
        152, 158, 162, 166,
        // Extended difficult section
        195, 199, 203, 207,
        // Near the end
        240, 243, 246, 250, 253,
        // Final challenge
        276, 279, 283, 286
    ];
    goombaPositions.forEach(x => {
        enemies.push(createGoomba(x * TILE_SIZE, (level.height - 4) * TILE_SIZE));
    });

    // 10 Koopas (vs 9 in level 1) - placed strategically near gaps and platforms
    const koopaPositions = [34, 70, 87, 105, 125, 170, 185, 215, 260, 290];
    koopaPositions.forEach(x => {
        enemies.push(createKoopa(x * TILE_SIZE, (level.height - 5) * TILE_SIZE));
    });
};

const spawnEnemiesLevel3 = () => {
    // Level 3: Castle themed - fewer regular enemies, focus on boss
    // Strategic enemy placement leading to boss fight
    
    // Early castle guards - Koopas (adjusted positions)
    const koopaPositions = [25, 48, 75, 108, 142, 175, 205];
    koopaPositions.forEach(x => {
        enemies.push(createKoopa(x * TILE_SIZE, (level.height - 5) * TILE_SIZE));
    });

    // Goomba minions - fewer but strategically placed (adjusted positions)
    const goombaPositions = [35, 55, 68, 85, 115, 150, 180, 210];
    goombaPositions.forEach(x => {
        enemies.push(createGoomba(x * TILE_SIZE, (level.height - 4) * TILE_SIZE));
    });

    // Spawn KUPAL - the boss at position x=248 (in boss arena)
    kupal = createKupal(248 * TILE_SIZE, (level.height - 5) * TILE_SIZE);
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

    // Animation - only when moving on ground
    if (mario.onGround && Math.abs(mario.velocityX) > 0.5) {
        mario.animTimer += deltaTime;
        const animSpeed = Math.abs(mario.velocityX) > 3 ? 80 : 120; // Faster animation when running
        if (mario.animTimer > animSpeed) {
            mario.animTimer = 0;
            mario.animFrame = (mario.animFrame + 1) % 4;
        }
    } else {
        mario.animFrame = 0; // Reset to standing frame when not moving
        mario.animTimer = 0;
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
        stopBackgroundMusic(); // Stop music when Mario shrinks
        sounds.bump();
    } else {
        gameState.state = GAME_STATE.DYING;
        gameState.deathTimer = 120;
        mario.velocityY = -12;
        gameState.lives--;
        stopBackgroundMusic(); // Stop music when Mario dies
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

    // Update hit reactions
    if (goomba.hitFlash > 0) goomba.hitFlash--;
    if (goomba.hitRotation !== 0) {
        goomba.hitRotation *= 0.8; // Decay rotation
        if (Math.abs(goomba.hitRotation) < 0.5) goomba.hitRotation = 0;
    }
    if (goomba.hitSquish > 0) {
        goomba.hitSquish *= 0.8; // Decay squish
        if (goomba.hitSquish < 0.1) goomba.hitSquish = 0;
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
    // Update hit reactions
    if (koopa.hitFlash > 0) koopa.hitFlash--;
    if (koopa.hitRotation !== 0) {
        koopa.hitRotation *= 0.8; // Decay rotation
        if (Math.abs(koopa.hitRotation) < 0.5) koopa.hitRotation = 0;
    }
    if (koopa.hitSquish > 0) {
        koopa.hitSquish *= 0.8; // Decay squish
        if (koopa.hitSquish < 0.1) koopa.hitSquish = 0;
    }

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

const updateKupal = () => {
    if (!kupal || kupal.dead) return;

    // Only update Kupal when he's near the player (within 600 pixels)
    const distanceToMario = Math.abs(mario.x - kupal.x);
    const shouldBeActive = distanceToMario < 600;

    // Update invincibility flash
    if (kupal.invincible > 0) {
        kupal.invincible--;
    }

    if (kupal.hitFlash > 0) {
        kupal.hitFlash--;
    }

    // Update hit reactions
    if (kupal.hitRotation !== 0) {
        kupal.hitRotation *= 0.8; // Decay rotation
        if (Math.abs(kupal.hitRotation) < 0.5) kupal.hitRotation = 0;
    }
    if (kupal.hitSquish > 0) {
        kupal.hitSquish *= 0.8; // Decay squish
        if (kupal.hitSquish < 0.1) kupal.hitSquish = 0;
    }

    // Apply gravity
    kupal.velocityY += GRAVITY;
    kupal.y += kupal.velocityY;
    
    // Only move and attack if player is close
    if (shouldBeActive) {
        kupal.x += kupal.velocityX;
    }

    // Update direction based on velocity
    if (kupal.velocityX > 0) kupal.direction = 1;
    if (kupal.velocityX < 0) kupal.direction = -1;

    // Ground collision
    const bottomY = kupal.y + kupal.height;
    if (isSolid(getTileAt(kupal.x + 2, bottomY)) || isSolid(getTileAt(kupal.x + kupal.width - 2, bottomY))) {
        kupal.y = Math.floor(bottomY / TILE_SIZE) * TILE_SIZE - kupal.height;
        kupal.velocityY = 0;
    }

    // Wall collision - bounce back
    if (isSolid(getTileAt(kupal.x + (kupal.velocityX > 0 ? kupal.width : 0), kupal.y + kupal.height / 2))) {
        kupal.velocityX *= -1;
    }

    // Only do AI patterns when player is near
    if (!shouldBeActive) return;

    // Boss AI patterns
    kupal.attackTimer++;
    kupal.jumpTimer++;
    kupal.breatheFireTimer++;

    // Pattern 1: Jump occasionally
    if (kupal.jumpTimer > 120 && kupal.velocityY === 0) {
        kupal.velocityY = -8;
        kupal.jumpTimer = 0;
    }

    // Pattern 2: Breathe fire towards Mario (only when close)
    if (kupal.breatheFireTimer > 90) {
        const directionToMario = mario.x > kupal.x ? 1 : -1;
        bossFireballs.push({
            x: kupal.x + kupal.width / 2,
            y: kupal.y + kupal.height / 2,
            velocityX: directionToMario * 3,
            velocityY: -2,
            width: 12,
            height: 12,
            bounces: 0
        });
        kupal.breatheFireTimer = 0;
        sounds.fireball();
    }

    // Pattern 3: Chase Mario
    if (Math.abs(mario.x - kupal.x) < 400) {
        const speed = 1.5;
        if (mario.x > kupal.x) {
            kupal.velocityX = Math.min(kupal.velocityX + 0.2, speed);
        } else {
            kupal.velocityX = Math.max(kupal.velocityX - 0.2, -speed);
        }
    }

    // Keep boss in arena (x: 220-275 tiles)
    if (kupal.x < 220 * TILE_SIZE) {
        kupal.x = 220 * TILE_SIZE;
        kupal.velocityX = Math.abs(kupal.velocityX);
    }
    if (kupal.x > 275 * TILE_SIZE) {
        kupal.x = 275 * TILE_SIZE;
        kupal.velocityX = -Math.abs(kupal.velocityX);
    }

    // Check collision with Mario
    if (gameState.state === GAME_STATE.PLAYING && !mario.invincible) {
        checkKupalMarioCollision();
    }

    // Check collision with Mario's fireballs
    fireballs.forEach(fireball => {
        if (checkCollisionAABB(fireball, kupal) && kupal.invincible === 0) {
            kupal.health--;
            kupal.invincible = 30;
            kupal.hitFlash = 30;
            // Boss hit reaction!
            kupal.hitRotation = (Math.random() - 0.5) * 30;
            kupal.hitSquish = 3;
            fireball.dead = true;
            gameState.score += 500;
            sounds.stomp();

            if (kupal.health <= 0) {
                kupal.dead = true;
                kupal.deathTimer = 120;
                kupal.defeated = true;
                gameState.score += 5000;
                sounds.flagpole();
            }
        }
    });
};

const checkKupalMarioCollision = () => {
    const marioBox = {
        x: mario.x,
        y: mario.y,
        width: mario.width,
        height: mario.growing > 0 ? MARIO_BIG_HEIGHT : mario.height
    };

    if (checkCollisionAABB(marioBox, kupal)) {
        // Stomp detection - can damage Kupal by jumping on him
        if (mario.velocityY > 0 && marioBox.y + marioBox.height - 12 < kupal.y + kupal.height / 2 && kupal.invincible === 0) {
            kupal.health--;
            kupal.invincible = 30;
            kupal.hitFlash = 30;
            // Boss stomp hit reaction!
            kupal.hitRotation = (Math.random() - 0.5) * 40;
            kupal.hitSquish = 4;
            mario.velocityY = -8;
            gameState.score += 500;
            sounds.stomp();

            if (kupal.health <= 0) {
                kupal.dead = true;
                kupal.deathTimer = 120;
                kupal.defeated = true;
                gameState.score += 5000;
                sounds.flagpole();
            }
        } else if (kupal.invincible === 0) {
            // Hit by boss
            marioHit();
        }
    }
};

const updateBossFireballs = () => {
    bossFireballs.forEach((fireball, index) => {
        fireball.velocityY += GRAVITY;
        fireball.x += fireball.velocityX;
        fireball.y += fireball.velocityY;

        // Ground collision
        const bottomY = fireball.y + fireball.height;
        if (isSolid(getTileAt(fireball.x, bottomY))) {
            fireball.velocityY = -3;
            fireball.bounces++;
        }

        // Check collision with Mario
        if (gameState.state === GAME_STATE.PLAYING && !mario.invincible) {
            const marioBox = {
                x: mario.x,
                y: mario.y,
                width: mario.width,
                height: mario.growing > 0 ? MARIO_BIG_HEIGHT : mario.height
            };

            if (checkCollisionAABB(fireball, marioBox)) {
                marioHit();
                bossFireballs.splice(index, 1);
            }
        }

        // Remove if off screen or too many bounces
        if (fireball.bounces > 5 || 
            fireball.x < gameState.cameraX - 100 || 
            fireball.x > gameState.cameraX + CANVAS_WIDTH + 100 ||
            fireball.y > CANVAS_HEIGHT) {
            bossFireballs.splice(index, 1);
        }
    });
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
                // Funny hit reaction!
                enemy.hitFlash = 30;
                enemy.hitRotation = (Math.random() - 0.5) * 90; // Random spin
                enemy.hitSquish = 5;
                mario.velocityY = -6;
                gameState.score += 100;
                sounds.stomp();
            } else if (enemy.type === 'koopa') {
                if (enemy.shell) {
                    if (!enemy.shellMoving) {
                        enemy.shellMoving = true;
                        enemy.velocityX = mario.x < enemy.x ? 5 : -5;
                        // Hit reaction for shell kick
                        enemy.hitFlash = 20;
                        enemy.hitRotation = enemy.velocityX > 0 ? 45 : -45;
                    } else {
                        enemy.shellMoving = false;
                        enemy.velocityX = 0;
                        // Hit reaction for stopping shell
                        enemy.hitFlash = 20;
                        enemy.hitRotation = 0;
                    }
                } else {
                    enemy.shell = true;
                    enemy.height = 16;
                    enemy.velocityX = 0;
                    // Hit reaction for entering shell
                    enemy.hitFlash = 30;
                    enemy.hitRotation = (Math.random() - 0.5) * 60;
                    enemy.hitSquish = 3;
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
                    startBackgroundMusic(); // Start music when becoming big
                }
            } else if (powerup.type === 'fireflower') {
                const wasBig = mario.big || mario.flower;
                mario.big = true;
                mario.flower = true;
                mario.height = MARIO_BIG_HEIGHT;
                gameState.score += 1000;
                sounds.powerup();
                if (!wasBig) {
                    startBackgroundMusic(); // Start music when becoming big
                }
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
                // Funny fireball hit reaction!
                enemy.hitFlash = 30;
                enemy.hitRotation = (Math.random() - 0.5) * 180; // Big spin!
                enemy.hitSquish = 6;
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
    // Level 3 uses boss victory instead
    if (gameState.level === 3) return;

    const flagX = 297 * TILE_SIZE; // Updated for extended level

    if (mario.x + mario.width >= flagX && mario.x <= flagX + TILE_SIZE && gameState.state === GAME_STATE.PLAYING) {
        gameState.state = GAME_STATE.WIN;
        gameState.winTimer = 300; // Extended for fireworks show
        mario.velocityX = 0;
        stopBackgroundMusic(); // Stop background music for victory
        sounds.flagpole();

        // Start victory music after flagpole sound
        setTimeout(() => sounds.victory(), 800);
    }
};

const checkBossVictory = () => {
    // Only for level 3
    if (gameState.level !== 3) return;
    if (!kupal || !kupal.defeated) return;

    // Victory castle is at x=298 (after boss bridge)
    const castleX = 298 * TILE_SIZE;

    if (mario.x >= castleX && gameState.state === GAME_STATE.PLAYING) {
        gameState.state = GAME_STATE.WIN;
        gameState.winTimer = 300;
        mario.velocityX = 0;
        stopBackgroundMusic();
        sounds.victory();
    }
};

// ==================== FIREWORKS ====================
const updateFireworks = () => {
    if (gameState.state === GAME_STATE.WIN) {
        // Spawn fireworks randomly during victory
        if (Math.random() < 0.08 && gameState.winTimer > 50) {
            const x = gameState.cameraX + Math.random() * CANVAS_WIDTH;
            const y = 100 + Math.random() * 200;
            const firework = createFirework(x, y);

            // Create explosion particles
            const colors = ['#FF0000', '#FFD700', '#00FF00', '#0000FF', '#FF00FF', '#FFFFFF'];
            for (let i = 0; i < 30; i++) {
                const angle = (Math.PI * 2 * i) / 30;
                const speed = 2 + Math.random() * 2;
                firework.particles.push({
                    x: 0,
                    y: 0,
                    velocityX: Math.cos(angle) * speed,
                    velocityY: Math.sin(angle) * speed,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    life: 40 + Math.random() * 20
                });
            }
            firework.exploded = true;
            fireworks.push(firework);
            sounds.firework();
        }
    }

    fireworks.forEach(firework => {
        firework.life--;
        firework.particles.forEach(particle => {
            particle.x += particle.velocityX;
            particle.y += particle.velocityY;
            particle.velocityY += 0.15; // Gravity
            particle.life--;
        });

        firework.particles = firework.particles.filter(p => p.life > 0);

        if (firework.life <= 0 || firework.particles.length === 0) {
            fireworks.splice(fireworks.indexOf(firework), 1);
        }
    });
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

    // Draw clouds (or moon for level 2)
    if (gameState.level === 2) {
        // Draw moon
        const moonX = 600 - gameState.cameraX * 0.3; // Parallax effect
        const moonY = 60;

        ctx.fillStyle = '#F0E68C';
        ctx.fillRect(moonX + 8, moonY, 32, 32);
        ctx.fillRect(moonX + 4, moonY + 8, 40, 16);
        ctx.fillRect(moonX, moonY + 12, 48, 8);

        // Moon craters
        ctx.fillStyle = '#DAA520';
        ctx.fillRect(moonX + 12, moonY + 8, 6, 6);
        ctx.fillRect(moonX + 26, moonY + 14, 8, 8);
        ctx.fillRect(moonX + 16, moonY + 20, 4, 4);
    } else {
        // Draw clouds for level 1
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
    }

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

            // Legs - animated based on animFrame
            if (mario.animFrame === 0) {
                // Standing
                ctx.fillRect(mx + 4, my + 11, 2, 3);
                ctx.fillRect(mx + 8, my + 11, 2, 3);
            } else if (mario.animFrame === 1) {
                // Left leg forward
                ctx.fillRect(mx + 3, my + 11, 2, 3);
                ctx.fillRect(mx + 9, my + 11, 2, 3);
            } else if (mario.animFrame === 2) {
                // Both legs together
                ctx.fillRect(mx + 5, my + 11, 4, 3);
            } else {
                // Right leg forward
                ctx.fillRect(mx + 2, my + 11, 2, 3);
                ctx.fillRect(mx + 10, my + 11, 2, 3);
            }

            // Buttons
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(mx + 5, my + 8, 1, 1);
            ctx.fillRect(mx + 8, my + 8, 1, 1);

            // Shoes - animated based on animFrame
            ctx.fillStyle = '#8B4513';
            if (mario.animFrame === 0) {
                ctx.fillRect(mx + 4, my + 14, 2, 2);
                ctx.fillRect(mx + 8, my + 14, 2, 2);
            } else if (mario.animFrame === 1) {
                ctx.fillRect(mx + 3, my + 14, 2, 2);
                ctx.fillRect(mx + 9, my + 14, 2, 2);
            } else if (mario.animFrame === 2) {
                ctx.fillRect(mx + 5, my + 14, 4, 2);
            } else {
                ctx.fillRect(mx + 2, my + 14, 2, 2);
                ctx.fillRect(mx + 10, my + 14, 2, 2);
            }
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

            // Legs - animated based on animFrame
            if (mario.animFrame === 0) {
                // Standing
                ctx.fillRect(mx + 3, my + 21, 3, 6);
                ctx.fillRect(mx + 8, my + 21, 3, 6);
            } else if (mario.animFrame === 1) {
                // Left leg forward
                ctx.fillRect(mx + 2, my + 21, 3, 6);
                ctx.fillRect(mx + 9, my + 21, 3, 6);
            } else if (mario.animFrame === 2) {
                // Both legs together
                ctx.fillRect(mx + 5, my + 21, 4, 6);
            } else {
                // Right leg forward
                ctx.fillRect(mx + 1, my + 21, 3, 6);
                ctx.fillRect(mx + 10, my + 21, 3, 6);
            }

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

            // Shoes - animated based on animFrame
            ctx.fillStyle = '#8B4513';
            if (mario.animFrame === 0) {
                ctx.fillRect(mx + 3, my + 27, 3, 5);
                ctx.fillRect(mx + 8, my + 27, 3, 5);
            } else if (mario.animFrame === 1) {
                ctx.fillRect(mx + 2, my + 27, 3, 5);
                ctx.fillRect(mx + 9, my + 27, 3, 5);
            } else if (mario.animFrame === 2) {
                ctx.fillRect(mx + 5, my + 27, 4, 5);
            } else {
                ctx.fillRect(mx + 1, my + 27, 3, 5);
                ctx.fillRect(mx + 10, my + 27, 3, 5);
            }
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

                // Draw squished politician face
                if (enemy.faceImage) {
                    ctx.save();
                    ctx.translate(ex + 8, ey + 14);
                    ctx.scale(1, 0.3); // Squish it vertically
                    // Circular clipping
                    ctx.beginPath();
                    ctx.arc(0, 0, 16, 0, Math.PI * 2);
                    ctx.clip();
                    ctx.drawImage(enemy.faceImage, -16, -16, 32, 32);
                    ctx.restore();
                }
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

                // Feet
                ctx.fillStyle = '#654321';
                ctx.fillRect(ex + 2, ey + 14, 4, 2);
                ctx.fillRect(ex + 10, ey + 14, 4, 2);

                // Draw politician face on head (replace eyes/mouth)
                if (enemy.faceImage) {
                    ctx.save();
                    ctx.translate(ex + 8, ey + 4);

                    // Apply hit reactions
                    if (enemy.hitRotation !== 0) {
                        ctx.rotate(enemy.hitRotation * Math.PI / 180);
                    }
                    if (enemy.hitSquish > 0) {
                        ctx.scale(1 + enemy.hitSquish * 0.1, 1 - enemy.hitSquish * 0.1);
                    }

                    // Circular clipping
                    ctx.beginPath();
                    ctx.arc(0, 0, 12, 0, Math.PI * 2);
                    ctx.clip();

                    // Flash white when hit
                    if (enemy.hitFlash > 0 && Math.floor(enemy.hitFlash / 5) % 2 === 0) {
                        ctx.globalAlpha = 0.5;
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(-12, -8, 24, 16);
                        ctx.globalAlpha = 1;
                    }

                    ctx.drawImage(enemy.faceImage, -12, -8, 24, 16);
                    ctx.restore();
                }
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

                // Draw tiny politician face on shell
                if (enemy.faceImage) {
                    ctx.save();
                    ctx.translate(ex + 8, ey + 7);
                    if (enemy.hitRotation !== 0) {
                        ctx.rotate(enemy.hitRotation * Math.PI / 180);
                    }
                    // Circular clipping
                    ctx.beginPath();
                    ctx.arc(0, 0, 6, 0, Math.PI * 2);
                    ctx.clip();
                    ctx.drawImage(enemy.faceImage, -6, -6, 12, 12);
                    ctx.restore();
                }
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

                // Head background
                ctx.fillStyle = '#FFE4B5';
                ctx.fillRect(ex + 5, ey + 2, 6, 6);

                // Legs
                ctx.fillStyle = '#FFE4B5';
                ctx.fillRect(ex + 2, ey + 18, 4, 6);
                ctx.fillRect(ex + 10, ey + 18, 4, 6);

                // Feet
                ctx.fillStyle = '#FFD4A3';
                ctx.fillRect(ex + 1, ey + 22, 5, 2);
                ctx.fillRect(ex + 10, ey + 22, 5, 2);

                // Draw politician face on koopa head
                if (enemy.faceImage) {
                    ctx.save();
                    ctx.translate(ex + 8, ey + 4);

                    // Apply hit reactions
                    if (enemy.hitRotation !== 0) {
                        ctx.rotate(enemy.hitRotation * Math.PI / 180);
                    }
                    if (enemy.hitSquish > 0) {
                        ctx.scale(1 + enemy.hitSquish * 0.1, 1 - enemy.hitSquish * 0.1);
                    }

                    // Circular clipping
                    ctx.beginPath();
                    ctx.arc(0, 0, 8, 0, Math.PI * 2);
                    ctx.clip();

                    // Flash white when hit
                    if (enemy.hitFlash > 0 && Math.floor(enemy.hitFlash / 5) % 2 === 0) {
                        ctx.globalAlpha = 0.5;
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(-8, -6, 16, 12);
                        ctx.globalAlpha = 1;
                    }

                    ctx.drawImage(enemy.faceImage, -8, -6, 16, 12);
                    ctx.restore();
                }
            }
        }
    });
};

const drawKupal = () => {
    if (!kupal) return;
    if (kupal.x < gameState.cameraX - 50 || kupal.x > gameState.cameraX + CANVAS_WIDTH + 50) return;

    const kx = Math.floor(kupal.x - gameState.cameraX);
    const ky = Math.floor(kupal.y);

    // Don't draw if defeated and death animation is done
    if (kupal.dead && kupal.deathTimer <= 0) return;

    // Flash white when hit
    const isFlashing = kupal.hitFlash > 0 && Math.floor(kupal.hitFlash / 5) % 2 === 0;

    if (!isFlashing) {
        // Kupal body - larger, menacing Bowser-like design
        // Shell/body
        ctx.fillStyle = '#228B22';
        ctx.fillRect(kx + 4, ky + 8, 24, 18);

        // Shell spikes
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(kx + 8, ky + 10, 3, 3);
        ctx.fillRect(kx + 14, ky + 10, 3, 3);
        ctx.fillRect(kx + 20, ky + 10, 3, 3);
        ctx.fillRect(kx + 8, ky + 18, 3, 3);
        ctx.fillRect(kx + 20, ky + 18, 3, 3);

        // Head - bigger and angrier
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(kx + 8, ky, 16, 12);

        // Horns
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(kx + 6, ky + 2, 3, 4);
        ctx.fillRect(kx + 23, ky + 2, 3, 4);
        ctx.fillRect(kx + 5, ky + 1, 2, 2);
        ctx.fillRect(kx + 25, ky + 1, 2, 2);

        // Draw politician face on Kupal's head
        if (kupal.faceImage) {
            ctx.save();
            ctx.translate(kx + 16, ky + 6);

            // Apply hit reactions
            if (kupal.hitRotation !== 0) {
                ctx.rotate(kupal.hitRotation * Math.PI / 180);
            }
            if (kupal.hitSquish > 0) {
                ctx.scale(1 + kupal.hitSquish * 0.1, 1 - kupal.hitSquish * 0.1);
            }

            // Circular clipping
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.clip();

            ctx.drawImage(kupal.faceImage, -16, -8, 32, 20);
            ctx.restore();
        } else {
            // Eyes - angry red (fallback if no image)
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(kx + 10, ky + 4, 4, 4);
            ctx.fillRect(kx + 18, ky + 4, 4, 4);

            ctx.fillStyle = '#FF0000';
            ctx.fillRect(kx + 11, ky + 5, 2, 2);
            ctx.fillRect(kx + 19, ky + 5, 2, 2);

            // Eyebrows (angry)
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(kx + 9, ky + 3, 5, 1);
            ctx.fillRect(kx + 18, ky + 3, 5, 1);
        }

        // Snout/mouth
        ctx.fillStyle = '#FFE4B5';
        ctx.fillRect(kx + 10, ky + 8, 12, 6);

        // Fangs
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(kx + 11, ky + 10, 2, 3);
        ctx.fillRect(kx + 19, ky + 10, 2, 3);

        // Nostrils
        ctx.fillStyle = '#000000';
        ctx.fillRect(kx + 13, ky + 9, 2, 2);
        ctx.fillRect(kx + 17, ky + 9, 2, 2);

        // Arms
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(kx + 2, ky + 12, 4, 8);
        ctx.fillRect(kx + 26, ky + 12, 4, 8);

        // Claws
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(kx + 1, ky + 19, 2, 2);
        ctx.fillRect(kx + 29, ky + 19, 2, 2);

        // Legs
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(kx + 6, ky + 26, 6, 6);
        ctx.fillRect(kx + 20, ky + 26, 6, 6);

        // Feet
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(kx + 5, ky + 30, 7, 2);
        ctx.fillRect(kx + 20, ky + 30, 7, 2);

        // Tail
        ctx.fillStyle = '#228B22';
        const tailX = kupal.direction > 0 ? kx - 4 : kx + kupal.width;
        ctx.fillRect(tailX, ky + 16, 4, 6);
        ctx.fillRect(tailX + (kupal.direction > 0 ? -2 : 4), ky + 18, 3, 4);
    } else {
        // Flash white when hit
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(kx, ky, 32, 32);
    }

    // Health bar
    if (kupal.health > 0) {
        const barWidth = 32;
        const barHeight = 4;
        const healthPercent = kupal.health / kupal.maxHealth;

        // Background
        ctx.fillStyle = '#000000';
        ctx.fillRect(kx, ky - 8, barWidth, barHeight);

        // Health
        ctx.fillStyle = healthPercent > 0.5 ? '#00FF00' : healthPercent > 0.25 ? '#FFFF00' : '#FF0000';
        ctx.fillRect(kx, ky - 8, barWidth * healthPercent, barHeight);
    }
};

const drawBossFireballs = () => {
    bossFireballs.forEach(fireball => {
        const fx = Math.floor(fireball.x - gameState.cameraX);
        const fy = Math.floor(fireball.y);

        // Larger, more menacing fireball
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(fx + 3, fy + 3, 6, 6);

        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(fx + 2, fy + 2, 8, 8);

        ctx.fillStyle = '#FF4500';
        ctx.fillRect(fx + 1, fy + 1, 10, 10);

        ctx.fillStyle = '#FF0000';
        ctx.fillRect(fx, fy, 12, 12);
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

const drawFireworks = () => {
    fireworks.forEach(firework => {
        firework.particles.forEach(particle => {
            const px = Math.floor(firework.x + particle.x - gameState.cameraX);
            const py = Math.floor(firework.y + particle.y);

            ctx.fillStyle = particle.color;
            ctx.fillRect(px, py, 3, 3);

            // Add glow effect
            ctx.globalAlpha = 0.5;
            ctx.fillRect(px - 1, py - 1, 5, 5);
            ctx.globalAlpha = 1;
        });
    });
};

const drawPrincess = () => {
    if (gameState.state !== GAME_STATE.WIN) return;

    const castleX = 303 * TILE_SIZE;
    const princessX = Math.floor(castleX - gameState.cameraX);
    const princessY = (level.height - 8) * TILE_SIZE;

    // Dress
    ctx.fillStyle = '#FF69B4';
    ctx.fillRect(princessX + 4, princessY + 12, 16, 12);
    ctx.fillRect(princessX + 2, princessY + 16, 20, 8);

    // Arms
    ctx.fillStyle = '#FFE4B5';
    ctx.fillRect(princessX + 2, princessY + 12, 3, 8);
    ctx.fillRect(princessX + 19, princessY + 12, 3, 8);

    // Crown
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(princessX + 7, princessY, 10, 3);
    ctx.fillRect(princessX + 8, princessY - 2, 2, 2);
    ctx.fillRect(princessX + 12, princessY - 2, 2, 2);

    // Hair
    ctx.fillStyle = '#FFA500';
    ctx.fillRect(princessX + 6, princessY + 3, 12, 6);

    // Face
    ctx.fillStyle = '#FFE4B5';
    ctx.fillRect(princessX + 8, princessY + 4, 8, 8);

    // Eyes
    ctx.fillStyle = '#0000FF';
    ctx.fillRect(princessX + 9, princessY + 6, 2, 2);
    ctx.fillRect(princessX + 13, princessY + 6, 2, 2);

    // Smile
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(princessX + 10, princessY + 10, 4, 1);

    // Earrings
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(princessX + 7, princessY + 8, 2, 2);
    ctx.fillRect(princessX + 15, princessY + 8, 2, 2);

    // Dress details
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(princessX + 10, princessY + 14, 4, 2);
    ctx.fillRect(princessX + 8, princessY + 18, 2, 2);
    ctx.fillRect(princessX + 14, princessY + 18, 2, 2);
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
    ctx.fillText(`1-${gameState.level}`, 230, 30);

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
        updateKupal();
        updateBossFireballs();
        updatePowerups();
        updateCoins();
        updateFireballs();
        checkFlagCollision();
        checkBossVictory();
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

        // Move Mario towards castle
        if (mario.x < 300 * TILE_SIZE) {
            mario.x += 1;
        }

        // Update fireworks
        updateFireworks();

        if (gameState.winTimer <= 0) {
            // Victory screen stays visible, no reload
            gameState.winTimer = 0;
        }
    }

    // Render
    // Different sky colors for each level
    if (gameState.level === 3) {
        // Dark red/orange castle/lava theme for level 3
        ctx.fillStyle = '#2a0a0a';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        // Add lava glow effect at bottom
        const gradient = ctx.createLinearGradient(0, CANVAS_HEIGHT - 100, 0, CANVAS_HEIGHT);
        gradient.addColorStop(0, 'rgba(42, 10, 10, 0)');
        gradient.addColorStop(1, 'rgba(255, 69, 0, 0.3)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, CANVAS_HEIGHT - 100, CANVAS_WIDTH, 100);
    } else if (gameState.level === 2) {
        // Night sky for level 2
        ctx.fillStyle = '#0a0a2e';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    } else {
        // Day sky for level 1
        ctx.fillStyle = '#5c94fc';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Draw stars for level 2
    if (gameState.level === 2) {
        ctx.fillStyle = '#FFFFFF';
        const starPositions = [
            [50, 60], [120, 40], [200, 80], [280, 50], [350, 70], [420, 45], [500, 90], [580, 55],
            [650, 75], [100, 120], [250, 100], [400, 110], [550, 95], [700, 120], [150, 150],
            [800, 60], [900, 80], [1000, 50], [1100, 90], [1200, 70], [1300, 100], [1400, 60],
            [1500, 85], [1600, 75], [1700, 95], [1800, 55], [1900, 110], [2000, 65], [2100, 80],
            [2200, 100], [2300, 70], [2400, 90], [2500, 60], [2600, 120], [2700, 75], [2800, 85],
            [3000, 95], [3200, 65], [3400, 105], [3600, 80], [3800, 70], [4000, 90], [4200, 60]
        ];
        starPositions.forEach(([x, y]) => {
            const starX = x - gameState.cameraX;
            if (starX > -10 && starX < CANVAS_WIDTH + 10) {
                ctx.fillRect(starX, y, 2, 2);
                // Add some larger stars
                if (x % 5 === 0) {
                    ctx.fillRect(starX - 1, y, 1, 2);
                    ctx.fillRect(starX + 2, y, 1, 2);
                }
            }
        });
    }

    drawLevel();
    drawCoins();
    drawPowerups();
    drawEnemies();
    drawKupal();
    drawBossFireballs();
    drawPrincess(); // Draw princess at castle during victory
    drawFireballs();
    drawMario();
    drawFireworks(); // Draw fireworks on top
    drawHUD();

    // Victory message overlay
    if (gameState.state === GAME_STATE.WIN && gameState.winTimer <= 250) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, CANVAS_HEIGHT / 2 - 60, CANVAS_WIDTH, 120);

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 32px monospace';
        ctx.textAlign = 'center';
        
        if (gameState.level === 3) {
            ctx.fillText('KUPAL DEFEATED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
        } else {
            ctx.fillText('LEVEL COMPLETE!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '16px monospace';
        ctx.fillText(`Score: ${gameState.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);

        if (gameState.winTimer === 0) {
            ctx.font = '12px monospace';
            let buttonText = '';
            if (gameState.level === 1) {
                buttonText = 'Press SPACE for Level 2';
            } else if (gameState.level === 2) {
                buttonText = 'Press SPACE for Level 3 (Boss)';
            } else {
                buttonText = 'Press SPACE to play again';
            }
            ctx.fillText(buttonText, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 45);

            // Allow restart or level progression
            if (keys.jump) {
                if (gameState.level < 3) {
                    // Advance to next level
                    gameState.level++;
                    gameState.state = GAME_STATE.PLAYING;
                    gameState.time = gameState.level === 3 ? 480 : gameState.level === 2 ? 540 : 600;
                    gameState.winTimer = 0;
                    mario = createMario();
                    mario.y = (level.height - 5) * TILE_SIZE;
                    gameState.cameraX = 0;
                    enemies.length = 0;
                    powerups.length = 0;
                    coins.length = 0;
                    fireballs.length = 0;
                    fireworks.length = 0;
                    bossFireballs = [];
                    kupal = null;
                    initLevel();
                    spawnEnemies();
                    keys.jump = false;
                } else {
                    location.reload();
                }
            }
        }
    }

    // Game Over screen
    if (gameState.state === GAME_STATE.GAME_OVER) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.fillStyle = '#FF0000';
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '20px monospace';
        ctx.fillText(`Final Score: ${gameState.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
        ctx.fillText(`Level Reached: 1-${gameState.level}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);

        ctx.font = '14px monospace';
        ctx.fillText('Press SPACE to try again', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 80);

        // Allow restart
        if (keys.jump) {
            location.reload();
        }
    }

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

    // Music will start when Mario gets a powerup
};

const resetLevel = () => {
    gameState.state = GAME_STATE.PLAYING;
    // Level 1: 600s, Level 2: 540s, Level 3: 480s
    if (gameState.level === 3) {
        gameState.time = 480;
    } else if (gameState.level === 2) {
        gameState.time = 540;
    } else {
        gameState.time = 600;
    }
    mario = createMario();
    mario.y = (level.height - 5) * TILE_SIZE;
    gameState.cameraX = 0;
    enemies.length = 0;
    powerups.length = 0;
    coins.length = 0;
    fireballs.length = 0;
    fireworks.length = 0;
    bossFireballs = [];
    kupal = null;
    initLevel();
    spawnEnemies();

    // Music will start when Mario gets a powerup
};

// ==================== LEVEL SELECTION ====================
const selectLevel = (levelNum) => {
    if (levelNum < 1 || levelNum > 3) return;
    
    // Update active button styling
    document.querySelectorAll('.level-btn').forEach((btn, index) => {
        if (index + 1 === levelNum) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Reset game state for new level
    gameState.level = levelNum;
    gameState.state = GAME_STATE.PLAYING;
    gameState.score = 0;
    gameState.coins = 0;
    gameState.lives = 3;
    
    // Set appropriate time for level
    if (levelNum === 3) {
        gameState.time = 480;
    } else if (levelNum === 2) {
        gameState.time = 540;
    } else {
        gameState.time = 600;
    }
    
    // Reset entities
    mario = createMario();
    mario.y = (level.height - 5) * TILE_SIZE;
    gameState.cameraX = 0;
    enemies.length = 0;
    powerups.length = 0;
    coins.length = 0;
    fireballs.length = 0;
    fireworks.length = 0;
    bossFireballs = [];
    kupal = null;
    
    // Initialize new level
    initLevel();
    spawnEnemies();
    
    // Hide start screen if it's visible
    document.getElementById('startScreen').classList.add('hidden');
    
    stopBackgroundMusic();
};

// Initialize level and entities before game loop
initLevel();
spawnEnemies();
mario.y = (level.height - 5) * TILE_SIZE;

// Set initial active level button
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.level-btn')[0].classList.add('active');
    // Preload politician face images
    preloadFaceImages();
});

// Start game loop
requestAnimationFrame(gameLoop);
