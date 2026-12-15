/**
 * Snake Game - Classic arcade game with modern features
 * Features: High score persistence, touch controls, particle effects, settings panel
 */

(function() {
    'use strict';

    // ==================== STATE MANAGEMENT ====================
    const State = {
        // Game state
        running: false,
        paused: false,
        gameOver: false,
        score: 0,
        highScore: 0,
        level: 1,

        // Grid settings
        gridSize: 20,
        tileCount: 20,

        // Snake
        snake: [],
        direction: { x: 1, y: 0 },
        nextDirection: { x: 1, y: 0 },
        growing: false,

        // Food
        food: { x: 0, y: 0 },
        foodPulse: 0,

        // Speed
        baseSpeed: 120, // ms per frame
        currentSpeed: 120,
        speedMultiplier: 1,

        // Particles
        particles: [],

        // Settings
        settings: {
            wrapWalls: false,
            showGrid: true,
            particleEffects: true,
            reducedMotion: false
        },

        // DOM elements
        elements: {},

        // Game loop
        gameLoopId: null,
        lastFrameTime: 0,

        // Canvas context
        ctx: null,
        canvas: null,
    };

    // ==================== CONSTANTS ====================
    const STORAGE_KEYS = {
        HIGH_SCORE: 'snake_high_score',
        SETTINGS: 'snake_settings',
    };

    const DIRECTIONS = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        KeyW: { x: 0, y: -1 },
        KeyS: { x: 0, y: 1 },
        KeyA: { x: -1, y: 0 },
        KeyD: { x: 1, y: 0 },
    };

    const OPPOSITE = {
        ArrowUp: 'ArrowDown',
        ArrowDown: 'ArrowUp',
        ArrowLeft: 'ArrowRight',
        ArrowRight: 'ArrowLeft',
        KeyW: 'KeyS',
        KeyS: 'KeyW',
        KeyA: 'KeyD',
        KeyD: 'KeyA',
    };

    const SPEED_PRESETS = {
        slow: 180,
        normal: 120,
        fast: 80,
        insane: 50,
    };

    const GRID_PRESETS = {
        small: 25,
        medium: 20,
        large: 15,
    };

    // ==================== UTILITY FUNCTIONS ====================
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => document.querySelectorAll(selector);

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function saveToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.warn('Failed to save to localStorage:', e);
        }
    }

    function loadFromStorage(key, defaultValue) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.warn('Failed to load from localStorage:', e);
            return defaultValue;
        }
    }

    // ==================== SETTINGS MANAGEMENT ====================
    function loadSettings() {
        const saved = loadFromStorage(STORAGE_KEYS.SETTINGS, {});
        State.settings = { ...State.settings, ...saved };
        applySettingsToUI();
        applyReducedMotion();
    }

    function saveSettings() {
        saveToStorage(STORAGE_KEYS.SETTINGS, State.settings);
    }

    function applySettingsToUI() {
        const { elements } = State;
        if (elements.gridSizeSelect) elements.gridSizeSelect.value = State.gridSize;
        if (elements.speedSelect) elements.speedSelect.value = State.currentSpeed;
        if (elements.wrapWallsToggle) elements.wrapWallsToggle.checked = State.settings.wrapWalls;
        if (elements.showGridToggle) elements.showGridToggle.checked = State.settings.showGrid;
        if (elements.particleEffectsToggle) elements.particleEffectsToggle.checked = State.settings.particleEffects;
        if (elements.reducedMotionToggle) elements.reducedMotionToggle.checked = State.settings.reducedMotion;
    }

    function applyReducedMotion() {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const effectiveReduced = State.settings.reducedMotion || prefersReduced;
        document.documentElement.style.setProperty('--transition-fast', effectiveReduced ? '0ms' : '150ms ease');
        document.documentElement.style.setProperty('--transition-normal', effectiveReduced ? '0ms' : '250ms ease');
        document.documentElement.style.setProperty('--transition-slow', effectiveReduced ? '0ms' : '350ms ease');
    }

    function updateSetting(key, value) {
        State.settings[key] = value;
        saveSettings();

        switch (key) {
            case 'reducedMotion':
                applyReducedMotion();
                break;
            case 'wrapWalls':
            case 'showGrid':
            case 'particleEffects':
                // These take effect immediately in render
                break;
        }
        showToast(`${key} updated`, 'info');
    }

    // ==================== HIGH SCORE ====================
    function loadHighScore() {
        State.highScore = loadFromStorage(STORAGE_KEYS.HIGH_SCORE, 0);
        updateHighScoreDisplay();
    }

    function saveHighScore() {
        saveToStorage(STORAGE_KEYS.HIGH_SCORE, State.highScore);
    }

    function updateHighScoreDisplay() {
        const el = State.elements.highScore;
        if (el) el.textContent = State.highScore;
    }

    function checkHighScore() {
        if (State.score > State.highScore) {
            State.highScore = State.score;
            saveHighScore();
            updateHighScoreDisplay();
            showToast('New High Score!', 'success');
        }
    }

    // ==================== GAME INITIALIZATION ====================
    function initElements() {
        State.elements = {
            canvas: $('#game-canvas'),
            startOverlay: $('#start-overlay'),
            pauseOverlay: $('#pause-overlay'),
            gameOverOverlay: $('#game-over-overlay'),
            scoreEl: $('#score'),
            highScore: $('#high-score'),
            levelEl: $('#level'),
            finalScore: $('#final-score'),
            finalHighScore: $('#final-high-score'),
            startBtn: $('#start-btn'),
            restartBtn: $('#restart-btn'),
            pauseBtn: $('#pause-btn'),
            resumeBtn: $('#resume-btn'),
            restartFromPauseBtn: $('#restart-from-pause-btn'),
            playAgainBtn: $('#play-again-btn'),
            settingsBtn: $('#settings-btn'),
            settingsModalBtn: $('#settings-modal-btn'),
            settingsModal: $('#settings-modal'),
            modalClose: $('#modal-close'),
            modalOverlay: $('#settings-modal .modal-backdrop'),
            gridSizeSelect: $('#grid-size'),
            speedSelect: $('#speed'),
            wrapWallsToggle: $('#wrap-walls'),
            showGridToggle: $('#show-grid'),
            particleEffectsToggle: $('#particle-effects'),
            reducedMotionToggle: $('#reduced-motion'),
            btnUp: $('#btn-up'),
            btnDown: $('#btn-down'),
            btnLeft: $('#btn-left'),
            btnRight: $('#btn-right'),
            toastContainer: $('#toast-container'),
        };

        State.canvas = State.elements.canvas;
        State.ctx = State.canvas.getContext('2d');
    }

    function setupCanvas() {
        const size = State.canvas.parentElement.clientWidth;
        State.canvas.width = size;
        State.canvas.height = size;
        State.tileCount = State.gridSize;
    }

    function initGame() {
        // Initialize snake in center
        const center = Math.floor(State.tileCount / 2);
        State.snake = [
            { x: center, y: center },
            { x: center - 1, y: center },
            { x: center - 2, y: center },
        ];
        State.direction = { x: 1, y: 0 };
        State.nextDirection = { x: 1, y: 0 };
        State.score = 0;
        State.level = 1;
        State.growing = false;
        State.particles = [];
        State.foodPulse = 0;

        updateScoreDisplay();
        updateLevelDisplay();
        spawnFood();
        setupCanvas();
    }

    function resetGame() {
        initGame();
        hideAllOverlays();
        State.running = true;
        State.paused = false;
        State.gameOver = false;
        State.lastFrameTime = performance.now();
        requestAnimationFrame(gameLoop);
    }

    // ==================== FOOD SPAWNING ====================
    function spawnFood() {
        let newFood;
        let attempts = 0;
        const maxAttempts = 100;

        do {
            newFood = {
                x: randomInt(0, State.tileCount - 1),
                y: randomInt(0, State.tileCount - 1),
            };
            attempts++;
        } while (snakeOccupies(newFood.x, newFood.y) && attempts < maxAttempts);

        State.food = newFood;
        State.foodPulse = 0;
    }

    function snakeOccupies(x, y) {
        return State.snake.some(segment => segment.x === x && segment.y === y);
    }

    // ==================== PARTICLE EFFECTS ====================
    function createParticles(x, y, color, count = 8) {
        if (!State.settings.particleEffects) return;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
            const speed = 2 + Math.random() * 3;
            State.particles.push({
                x: (x + 0.5) * State.tileSize,
                y: (y + 0.5) * State.tileSize,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1,
                decay: 0.02 + Math.random() * 0.03,
                color: color,
                size: 3 + Math.random() * 4,
            });
        }
    }

    function updateParticles() {
        State.particles = State.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1; // gravity
            p.life -= p.decay;
            return p.life > 0;
        });
    }

    function drawParticles() {
        State.particles.forEach(p => {
            State.ctx.globalAlpha = p.life;
            State.ctx.fillStyle = p.color;
            State.ctx.beginPath();
            State.ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            State.ctx.fill();
        });
        State.ctx.globalAlpha = 1;
    }

    // ==================== GAME LOGIC ====================
    function update() {
        if (State.paused || State.gameOver) return;

        // Update direction
        State.direction = { ...State.nextDirection };

        // Calculate new head position
        const head = State.snake[0];
        let newX = head.x + State.direction.x;
        let newY = head.y + State.direction.y;

        // Handle wall wrapping
        if (State.settings.wrapWalls) {
            newX = (newX + State.tileCount) % State.tileCount;
            newY = (newY + State.tileCount) % State.tileCount;
        } else {
            // Check wall collision
            if (newX < 0 || newX >= State.tileCount || newY < 0 || newY >= State.tileCount) {
                return gameOver();
            }
        }

        // Check self collision
        if (State.snake.some((seg, i) => i > 0 && seg.x === newX && seg.y === newY)) {
            return gameOver();
        }

        // Add new head
        State.snake.unshift({ x: newX, y: newY });

        // Check food collision
        if (newX === State.food.x && newY === State.food.y) {
            eatFood();
        } else if (!State.growing) {
            State.snake.pop();
        } else {
            State.growing = false;
        }

        updateParticles();
        State.foodPulse += 0.15;
    }

    function eatFood() {
        State.score += 10 * State.level;
        State.growing = true;
        updateScoreDisplay();
        checkHighScore();
        createParticles(State.food.x, State.food.y, State.food.color || '#e63946', 12);
        spawnFood();
        checkLevelUp();
    }

    function checkLevelUp() {
        const newLevel = Math.floor(State.score / 100) + 1;
        if (newLevel > State.level) {
            State.level = newLevel;
            updateLevelDisplay();
            // Increase speed slightly
            State.currentSpeed = Math.max(50, State.currentSpeed - 5);
            showToast(`Level ${State.level}!`, 'success');
        }
    }

    function gameOver() {
        State.running = false;
        State.gameOver = true;
        checkHighScore();

        State.elements.finalScore.textContent = State.score;
        State.elements.finalHighScore.textContent = State.highScore;
        showOverlay('game-over');
        createParticles(State.snake[0].x, State.snake[0].y, '#dc3545', 20);
    }

    // ==================== RENDERING ====================
    function render() {
        const ctx = State.ctx;
        const tileSize = State.tileSize;

        // Clear canvas
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-tertiary').trim() || '#e9ecef';
        ctx.fillRect(0, 0, State.canvas.width, State.canvas.height);

        // Draw grid
        if (State.settings.showGrid) {
            drawGrid();
        }

        // Draw food
        drawFood();

        // Draw snake
        drawSnake();

        // Draw particles
        drawParticles();
    }

    function drawGrid() {
        const ctx = State.ctx;
        const tileSize = State.tileSize;
        const gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid-color').trim() || 'rgba(0,0,0,0.04)';

        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;

        for (let i = 0; i <= State.tileCount; i++) {
            const pos = i * tileSize;
            ctx.beginPath();
            ctx.moveTo(pos, 0);
            ctx.lineTo(pos, State.canvas.height);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, pos);
            ctx.lineTo(State.canvas.width, pos);
            ctx.stroke();
        }
    }

    function drawFood() {
        const ctx = State.ctx;
        const tileSize = State.tileSize;
        const pulse = Math.sin(State.foodPulse) * 0.15 + 0.85;
        const size = tileSize * 0.7 * pulse;
        const offset = (tileSize - size) / 2;

        const gradient = ctx.createRadialGradient(
            State.food.x * tileSize + tileSize / 2,
            State.food.y * tileSize + tileSize / 2,
            0,
            State.food.x * tileSize + tileSize / 2,
            State.food.y * tileSize + tileSize / 2,
            size / 2
        );

        const foodColor = getComputedStyle(document.documentElement).getPropertyValue('--food-color').trim() || '#e63946';
        const foodGlow = getComputedStyle(document.documentElement).getPropertyValue('--food-glow').trim() || 'rgba(230,57,70,0.5)';

        gradient.addColorStop(0, foodColor);
        gradient.addColorStop(1, foodGlow);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(
            State.food.x * tileSize + tileSize / 2,
            State.food.y * tileSize + tileSize / 2,
            size / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // Inner highlight
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(
            State.food.x * tileSize + tileSize / 2 - size * 0.15,
            State.food.y * tileSize + tileSize / 2 - size * 0.15,
            size * 0.15,
            0,
            Math.PI * 2
        );
        ctx.fill();
    }

    function drawSnake() {
        const ctx = State.ctx;
        const tileSize = State.tileSize;
        const radius = tileSize * 0.12;

        const headColor = getComputedStyle(document.documentElement).getPropertyValue('--snake-head').trim() || '#2d6a4f';
        const bodyColor = getComputedStyle(document.documentElement).getPropertyValue('--snake-body').trim() || '#40916c';
        const tailColor = getComputedStyle(document.documentElement).getPropertyValue('--snake-tail').trim() || '#52b788';

        State.snake.forEach((segment, index) => {
            const x = segment.x * tileSize;
            const y = segment.y * tileSize;
            const progress = index / (State.snake.length - 1);

            // Interpolate color from head to tail
            const r = lerpColor(headColor, tailColor, progress);
            ctx.fillStyle = r;

            // Draw rounded rectangle for each segment
            const padding = 2;
            const w = tileSize - padding * 2;
            const h = tileSize - padding * 2;

            drawRoundedRect(ctx, x + padding, y + padding, w, h, radius);

            // Draw eyes on head
            if (index === 0) {
                drawEyes(ctx, x, y, tileSize);
            }
        });
    }

    function lerpColor(color1, color2, t) {
        // Simple hex color interpolation
        const c1 = hexToRgb(color1);
        const c2 = hexToRgb(color2);
        if (!c1 || !c2) return color1;

        const r = Math.round(c1.r + (c2.r - c1.r) * t);
        const g = Math.round(c1.g + (c2.g - c1.g) * t);
        const b = Math.round(c1.b + (c2.b - c1.b) * t);
        return `rgb(${r},${g},${b})`;
    }

    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.fill();
    }

    function drawEyes(ctx, x, y, tileSize) {
        const eyeSize = tileSize * 0.12;
        const eyeOffset = tileSize * 0.25;
        const pupilSize = eyeSize * 0.5;

        let eye1X, eye1Y, eye2X, eye2Y, pupil1X, pupil1Y, pupil2X, pupil2Y;

        const dir = State.direction;
        const centerX = x + tileSize / 2;
        const centerY = y + tileSize / 2;

        if (dir.x === 1) { // Right
            eye1X = centerX + eyeOffset; eye1Y = centerY - eyeOffset;
            eye2X = centerX + eyeOffset; eye2Y = centerY + eyeOffset;
            pupil1X = eye1X + pupilSize; pupil1Y = eye1Y;
            pupil2X = eye2X + pupilSize; pupil2Y = eye2Y;
        } else if (dir.x === -1) { // Left
            eye1X = centerX - eyeOffset; eye1Y = centerY - eyeOffset;
            eye2X = centerX - eyeOffset; eye2Y = centerY + eyeOffset;
            pupil1X = eye1X - pupilSize; pupil1Y = eye1Y;
            pupil2X = eye2X - pupilSize; pupil2Y = eye2Y;
        } else if (dir.y === -1) { // Up
            eye1X = centerX - eyeOffset; eye1Y = centerY - eyeOffset;
            eye2X = centerX + eyeOffset; eye2Y = centerY - eyeOffset;
            pupil1X = eye1X; pupil1Y = eye1Y - pupilSize;
            pupil2X = eye2X; pupil2Y = eye2Y - pupilSize;
        } else { // Down
            eye1X = centerX - eyeOffset; eye1Y = centerY + eyeOffset;
            eye2X = centerX + eyeOffset; eye2Y = centerY + eyeOffset;
            pupil1X = eye1X; pupil1Y = eye1Y + pupilSize;
            pupil2X = eye2X; pupil2Y = eye2Y + pupilSize;
        }

        // Eye whites
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
        ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        // Pupils
        ctx.fillStyle = '#1a1d24';
        ctx.beginPath();
        ctx.arc(pupil1X, pupil1Y, pupilSize, 0, Math.PI * 2);
        ctx.arc(pupil2X, pupil2Y, pupilSize, 0, Math.PI * 2);
        ctx.fill();
    }

    // ==================== GAME LOOP ====================
    function gameLoop(timestamp) {
        if (!State.running) return;

        const elapsed = timestamp - State.lastFrameTime;

        if (elapsed >= State.currentSpeed) {
            update();
            render();
            State.lastFrameTime = timestamp;
        }

        if (State.running) {
            State.gameLoopId = requestAnimationFrame(gameLoop);
        }
    }

    // ==================== UI UPDATES ====================
    function updateScoreDisplay() {
        if (State.elements.scoreEl) {
            State.elements.scoreEl.textContent = State.score;
        }
    }

    function updateLevelDisplay() {
        if (State.elements.levelEl) {
            State.elements.levelEl.textContent = State.level;
        }
    }

    function showOverlay(type) {
        hideAllOverlays();
        const overlayMap = {
            start: State.elements.startOverlay,
            pause: State.elements.pauseOverlay,
            'game-over': State.elements.gameOverOverlay,
        };
        if (overlayMap[type]) {
            overlayMap[type].classList.remove('hidden');
        }
    }

    function hideAllOverlays() {
        $$('.overlay').forEach(el => el.classList.add('hidden'));
    }

    function showSettingsModal() {
        State.elements.settingsModal.classList.remove('hidden');
        State.elements.modalClose.focus();
    }

    function hideSettingsModal() {
        State.elements.settingsModal.classList.add('hidden');
    }

    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');

        const icons = {
            success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        };

        toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
        State.elements.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('exiting');
            toast.addEventListener('animationend', () => toast.remove());
        }, 3000);
    }

    // ==================== EVENT HANDLERS ====================
    function handleKeydown(e) {
        const dir = DIRECTIONS[e.code];
        if (!dir) return;

        // Prevent default for game keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
            e.preventDefault();
        }

        // Handle pause
        if (e.code === 'Space' && State.running && !State.gameOver) {
            togglePause();
            return;
        }

        // Prevent 180-degree turns
        const oppositeKey = OPPOSITE[e.code];
        if (oppositeKey && DIRECTIONS[oppositeKey] &&
            State.direction.x === DIRECTIONS[oppositeKey].x &&
            State.direction.y === DIRECTIONS[oppositeKey].y) {
            return;
        }

        if (State.running && !State.paused && !State.gameOver) {
            State.nextDirection = dir;
        }
    }

    function handleTouchStart(e) {
        // Store touch start for swipe detection
        State.touchStartX = e.touches[0].clientX;
        State.touchStartY = e.touches[0].clientY;
    }

    function handleTouchEnd(e) {
        if (!State.touchStartX || !State.touchStartY) return;

        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;

        const dx = endX - State.touchStartX;
        const dy = endY - State.touchStartY;

        const minSwipe = 30;

        if (Math.abs(dx) > Math.abs(dy)) {
            // Horizontal swipe
            if (Math.abs(dx) > minSwipe) {
                const dir = dx > 0 ? DIRECTIONS.ArrowRight : DIRECTIONS.ArrowLeft;
                if (canTurn(dir)) State.nextDirection = dir;
            }
        } else {
            // Vertical swipe
            if (Math.abs(dy) > minSwipe) {
                const dir = dy > 0 ? DIRECTIONS.ArrowDown : DIRECTIONS.ArrowUp;
                if (canTurn(dir)) State.nextDirection = dir;
            }
        }

        State.touchStartX = null;
        State.touchStartY = null;
    }

    function canTurn(newDir) {
        return !(State.direction.x === -newDir.x && State.direction.y === -newDir.y);
    }

    function handleControlButton(direction) {
        if (!State.running || State.paused || State.gameOver) return;
        if (canTurn(direction)) {
            State.nextDirection = direction;
        }
    }

    function togglePause() {
        if (!State.running || State.gameOver) return;

        State.paused = !State.paused;
        if (State.paused) {
            showOverlay('pause');
            cancelAnimationFrame(State.gameLoopId);
        } else {
            hideAllOverlays();
            State.lastFrameTime = performance.now();
            requestAnimationFrame(gameLoop);
        }
    }

    function handleStart() {
        resetGame();
    }

    function handleRestart() {
        resetGame();
    }

    function handleGridSizeChange(e) {
        State.gridSize = GRID_PRESETS[e.target.value] || 20;
        State.tileCount = State.gridSize;
        setupCanvas();
        if (!State.running) {
            initGame();
            render();
        }
        showToast(`Grid size: ${e.target.value}`, 'info');
    }

    function handleSpeedChange(e) {
        State.currentSpeed = SPEED_PRESETS[e.target.value] || 120;
        showToast(`Speed: ${e.target.value}`, 'info');
    }

    function setupEventListeners() {
        const { elements } = State;

        // Keyboard
        document.addEventListener('keydown', handleKeydown);

        // Touch for swipe on canvas
        State.canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
        State.canvas.addEventListener('touchend', handleTouchEnd, { passive: true });

        // Buttons
        elements.startBtn?.addEventListener('click', handleStart);
        elements.restartBtn?.addEventListener('click', handleRestart);
        elements.pauseBtn?.addEventListener('click', togglePause);
        elements.resumeBtn?.addEventListener('click', togglePause);
        elements.restartFromPauseBtn?.addEventListener('click', handleRestart);
        elements.playAgainBtn?.addEventListener('click', handleRestart);

        // Settings
        elements.settingsBtn?.addEventListener('click', showSettingsModal);
        elements.settingsModalBtn?.addEventListener('click', showSettingsModal);
        elements.modalClose?.addEventListener('click', hideSettingsModal);
        elements.modalOverlay?.addEventListener('click', hideSettingsModal);

        // Settings controls
        elements.gridSizeSelect?.addEventListener('change', handleGridSizeChange);
        elements.speedSelect?.addEventListener('change', handleSpeedChange);
        elements.wrapWallsToggle?.addEventListener('change', (e) => updateSetting('wrapWalls', e.target.checked));
        elements.showGridToggle?.addEventListener('change', (e) => updateSetting('showGrid', e.target.checked));
        elements.particleEffectsToggle?.addEventListener('change', (e) => updateSetting('particleEffects', e.target.checked));
        elements.reducedMotionToggle?.addEventListener('change', (e) => updateSetting('reducedMotion', e.target.checked));

        // Touch controls
        elements.btnUp?.addEventListener('click', () => handleControlButton(DIRECTIONS.ArrowUp));
        elements.btnDown?.addEventListener('click', () => handleControlButton(DIRECTIONS.ArrowDown));
        elements.btnLeft?.addEventListener('click', () => handleControlButton(DIRECTIONS.ArrowLeft));
        elements.btnRight?.addEventListener('click', () => handleControlButton(DIRECTIONS.ArrowRight));

        // Prevent context menu on canvas
        State.canvas.addEventListener('contextmenu', e => e.preventDefault());

        // Window resize
        window.addEventListener('resize', () => {
            setupCanvas();
            if (!State.running) render();
        });

        // Theme change detection
        const observer = new MutationObserver(() => {
            render();
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }

    // ==================== INITIALIZATION ====================
    function init() {
        initElements();
        loadSettings();
        loadHighScore();
        setupCanvas();
        initGame();
        render();
        setupEventListeners();
        showOverlay('start');
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();