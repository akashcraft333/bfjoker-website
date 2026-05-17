import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;

// UI Elements
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const restartBtn = document.getElementById('restartBtn');
const playerNameInput = document.getElementById('playerName');
const playerPasswordInput = document.getElementById('playerPassword');
const authError = document.getElementById('authError');
const finalScoreDisplay = document.getElementById('finalScore');
const saveStatus = document.getElementById('saveStatus');
const leaderboardBody = document.getElementById('leaderboardBody');

// Game Settings
const gridSize = 20;
const tileCount = 20; // 400px / 20px
let gameSpeed = 100;
let gameLoopInterval;
let isPlaying = false;

// Game State
let snake = [];
let food = { x: 15, y: 15 };
let velocity = { x: 0, y: 0 };
let score = 0;
let currentPlayer = "Player";

// Audio Context (Web Audio API)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    if (type === 'eat') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'die') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    }
}

// Initialize Game
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 10, y: 11 },
        { x: 10, y: 12 }
    ];
    velocity = { x: 0, y: 0 };
    score = 0;
    spawnFood();
}

async function handleAuth(action) {
    const username = playerNameInput.value.trim().toLowerCase();
    const password = playerPasswordInput.value;
    
    if (username.length < 3 || password.length < 6) {
        authError.textContent = "Username > 3 chars, Password > 6 chars.";
        return;
    }
    
    // Fake email for Supabase Auth
    const email = `${username}@bfjoker.com`;
    authError.style.color = "var(--text-white)";
    authError.textContent = action === 'login' ? "Logging in..." : "Registering...";
    
    try {
        if (action === 'register') {
            const { data, error } = await supabase.auth.signUp({
                email: email,
                password: password,
            });
            if (error) throw error;
        } else {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });
            if (error) throw error;
        }
        
        currentPlayer = username;
        startGame();
        
    } catch (error) {
        authError.style.color = "var(--primary-red)";
        authError.textContent = error.message;
    }
}

function startGame() {
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    
    initGame();
    isPlaying = true;
    
    if(gameLoopInterval) clearInterval(gameLoopInterval);
    gameLoopInterval = setInterval(gameLoop, gameSpeed);
}

function gameOver() {
    isPlaying = false;
    clearInterval(gameLoopInterval);
    playSound('die');
    
    finalScoreDisplay.textContent = score;
    gameOverScreen.classList.remove('hidden');
    
    // Save Score to Backend
    saveScoreToDatabase(currentPlayer, score);
}

function gameLoop() {
    update();
    draw();
}

function update() {
    // Wait for player to press a key before moving
    if (velocity.x === 0 && velocity.y === 0) return;
    
    // Move snake
    const head = { x: snake[0].x + velocity.x, y: snake[0].y + velocity.y };
    
    // Check Wall Collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver();
        return;
    }
    
    // Check Self Collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }
    
    snake.unshift(head); // Add new head
    
    // Check Food Collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        playSound('eat');
        spawnFood();
        // Speed up slightly
        if(gameSpeed > 50) {
            clearInterval(gameLoopInterval);
            gameSpeed -= 2;
            gameLoopInterval = setInterval(gameLoop, gameSpeed);
        }
    } else {
        snake.pop(); // Remove tail
    }
}

function draw() {
    // 1. Draw Textured Background (Deep Gradient)
    const bgGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGradient.addColorStop(0, '#110000');
    bgGradient.addColorStop(0.5, '#070707');
    bgGradient.addColorStop(1, '#0a0005');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 2. Draw High-Tech Grid Texture
    ctx.strokeStyle = 'rgba(255, 0, 60, 0.08)';
    ctx.lineWidth = 1;
    for(let i=0; i<tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }

    // 3. Draw Textured Food (Pulsing Energy Core)
    const foodX = food.x * gridSize + gridSize/2;
    const foodY = food.y * gridSize + gridSize/2;
    const foodGradient = ctx.createRadialGradient(foodX, foodY, 2, foodX, foodY, gridSize/2);
    foodGradient.addColorStop(0, '#ffffff'); // bright center
    foodGradient.addColorStop(0.4, '#ff003c'); // neon red middle
    foodGradient.addColorStop(1, '#8a0020'); // dark red edge
    
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff003c';
    ctx.fillStyle = foodGradient;
    ctx.beginPath();
    ctx.arc(foodX, foodY, gridSize/2 - 2, 0, Math.PI*2);
    ctx.fill();

    // 4. Draw Textured Snake (Metallic 3D Segments)
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ffffff';
    
    for (let i = 0; i < snake.length; i++) {
        const segX = snake[i].x * gridSize;
        const segY = snake[i].y * gridSize;
        
        if(i === 0) {
            // Snake Head Texture (Glowing Sphere)
            const headGradient = ctx.createRadialGradient(
                segX + gridSize/2, segY + gridSize/2, 2,
                segX + gridSize/2, segY + gridSize/2, gridSize/2
            );
            headGradient.addColorStop(0, '#ffffff');
            headGradient.addColorStop(0.6, '#cccccc');
            headGradient.addColorStop(1, '#555555');
            
            ctx.fillStyle = headGradient;
            ctx.beginPath();
            if(ctx.roundRect) {
                ctx.roundRect(segX + 1, segY + 1, gridSize - 2, gridSize - 2, 5); // Rounded head
            } else {
                ctx.rect(segX + 1, segY + 1, gridSize - 2, gridSize - 2);
            }
            ctx.fill();
            
            // Draw glowing red eyes
            ctx.shadowBlur = 5;
            ctx.shadowColor = '#ff003c';
            ctx.fillStyle = '#ff003c';
            // Determine eye position based on velocity
            let eye1X = segX + 5, eye1Y = segY + 5;
            let eye2X = segX + gridSize - 5, eye2Y = segY + 5;
            
            if(velocity.x === 1) { // Moving Right
                eye1X = segX + gridSize - 5; eye1Y = segY + 5;
                eye2X = segX + gridSize - 5; eye2Y = segY + gridSize - 5;
            } else if (velocity.x === -1) { // Moving Left
                eye1X = segX + 5; eye1Y = segY + 5;
                eye2X = segX + 5; eye2Y = segY + gridSize - 5;
            } else if (velocity.y === 1) { // Moving Down
                eye1X = segX + 5; eye1Y = segY + gridSize - 5;
                eye2X = segX + gridSize - 5; eye2Y = segY + gridSize - 5;
            }
            ctx.beginPath(); ctx.arc(eye1X, eye1Y, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(eye2X, eye2Y, 2, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 10; // reset for next segments
            ctx.shadowColor = '#ffffff';
            
        } else {
            // Snake Body Texture (Metallic Cylinders)
            const bodyGradient = ctx.createLinearGradient(segX, segY, segX + gridSize, segY + gridSize);
            bodyGradient.addColorStop(0, '#888888');
            bodyGradient.addColorStop(0.5, '#dddddd');
            bodyGradient.addColorStop(1, '#444444');
            
            ctx.fillStyle = bodyGradient;
            ctx.fillRect(segX + 2, segY + 2, gridSize - 4, gridSize - 4);
        }
    }
    
    // Reset shadow for text
    ctx.shadowBlur = 0;
    
    // Draw Score live
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 20px Outfit';
    ctx.fillText("SCORE: " + score, 10, 25);
}

function spawnFood() {
    let newFood;
    let isOnSnake = true;
    while (isOnSnake) {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    food = newFood;
}

// Input Handling
function changeDirection(x, y) {
    if (!isPlaying) return;
    
    // Prevent 180-degree turns
    if (velocity.x === 0 && x !== 0) {
        velocity = { x: x, y: 0 };
    } else if (velocity.y === 0 && y !== 0) {
        velocity = { x: 0, y: y };
    }
}

document.addEventListener('keydown', e => {
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            changeDirection(0, -1);
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            changeDirection(0, 1);
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            changeDirection(-1, 0);
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            changeDirection(1, 0);
            break;
    }
});

// Mobile Controls
const bindMobileBtn = (id, vx, vy) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const handler = (e) => {
        if(e.type === 'touchstart') e.preventDefault(); // Prevent double-tap zoom
        changeDirection(vx, vy);
    };
    btn.addEventListener('touchstart', handler, {passive: false});
    btn.addEventListener('click', handler);
};

bindMobileBtn('btnUp', 0, -1);
bindMobileBtn('btnDown', 0, 1);
bindMobileBtn('btnLeft', -1, 0);
bindMobileBtn('btnRight', 1, 0);

// Button Events
if (loginBtn) loginBtn.addEventListener('click', () => handleAuth('login'));
if (registerBtn) registerBtn.addEventListener('click', () => handleAuth('register'));
if (restartBtn) restartBtn.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    initGame();
    isPlaying = true;
    gameSpeed = 100;
    gameLoopInterval = setInterval(gameLoop, gameSpeed);
});

// --- API Calls ---

async function fetchLeaderboard() {
    if(!leaderboardBody) return;
    try {
        const { data, error } = await supabase
            .from('scores')
            .select('player_name, score')
            .order('score', { ascending: false })
            .limit(10);
            
        if (error) throw error;
        
        leaderboardBody.innerHTML = '';
        
        if (!data || data.length === 0) {
            leaderboardBody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No scores yet. Be the first!</td></tr>';
            return;
        }
        
        data.forEach((row, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${index + 1}</td>
                <td>${row.player_name}</td>
                <td>${row.score}</td>
            `;
            leaderboardBody.appendChild(tr);
        });
        
        // Animate leaderboard rows
        if(window.gsap) {
            gsap.from("#leaderboardBody tr", {
                x: -20,
                opacity: 0,
                duration: 0.5,
                stagger: 0.1
            });
        }
        
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        leaderboardBody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:red;">Failed to load leaderboard.</td></tr>';
    }
}

async function saveScoreToDatabase(name, finalScore) {
    saveStatus.textContent = "Saving score...";
    saveStatus.style.color = "var(--text-gray)";
    
    if (finalScore <= 0) {
        saveStatus.textContent = "Score must be greater than 0 to save.";
        return;
    }
    
    try {
        // Check if user already has a score
        const { data: existing } = await supabase
            .from('scores')
            .select('id, score')
            .eq('player_name', name)
            .single();
            
        let error;
        if (existing) {
            // Only update if new score is higher
            if (finalScore > existing.score) {
                const res = await supabase.from('scores').update({ score: finalScore }).eq('id', existing.id);
                error = res.error;
            } else {
                saveStatus.textContent = `Score didn't beat your highscore of ${existing.score}.`;
                saveStatus.style.color = "var(--text-white)";
                fetchLeaderboard();
                return;
            }
        } else {
            const res = await supabase.from('scores').insert([{ player_name: name, score: finalScore }]);
            error = res.error;
        }
        
            
        if (error) throw error;
        
        saveStatus.textContent = "Score saved! Generating leaderboard...";
        saveStatus.style.color = "#00ff00"; // Green success
        // Refresh leaderboard
        fetchLeaderboard();
        
    } catch (error) {
        console.error('Error saving score:', error);
        saveStatus.textContent = "Network error. Make sure Supabase is configured.";
        saveStatus.style.color = "var(--primary-red)";
    }
}

// Initial draw and fetch
if (canvas) {
    draw();
    fetchLeaderboard();
}
