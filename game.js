// 打磚塊遊戲 - Breakout Game
// 使用 Vibe Coding 開發

// 獲取 Canvas 和上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 獲取 UI 元素
const scoreDisplay = document.getElementById('score');
const livesDisplay = document.getElementById('lives');
const levelDisplay = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');

// 遊戲狀態
let gameState = 'ready'; // ready, playing, paused, gameover, win
let score = 0;
let lives = 3;
let level = 1;
let animationId = null;

// 球拍設定
const paddle = {
    width: 100,
    height: 15,
    x: 0,
    y: 0,
    speed: 8,
    dx: 0,
    color: '#00d4ff'
};

// 球設定
const ball = {
    x: 0,
    y: 0,
    radius: 10,
    speed: 5,
    dx: 5,
    dy: -5,
    color: '#ffffff'
};

// 磚塊設定
const brickConfig = {
    rowCount: 5,
    columnCount: 10,
    width: 70,
    height: 25,
    padding: 5,
    offsetTop: 50,
    offsetLeft: 35
};

// 磚塊顏色和分數
const brickColors = [
    { color: '#ff4757', score: 50 },  // 紅色
    { color: '#ff7f50', score: 40 },  // 橙色
    { color: '#ffd700', score: 30 },  // 黃色
    { color: '#2ed573', score: 20 },  // 綠色
    { color: '#00d4ff', score: 10 }   // 藍色
];

// 磚塊數組
let bricks = [];

// 初始化磚塊
function initBricks() {
    bricks = [];
    for (let row = 0; row < brickConfig.rowCount; row++) {
        bricks[row] = [];
        for (let col = 0; col < brickConfig.columnCount; col++) {
            const colorInfo = brickColors[row % brickColors.length];
            bricks[row][col] = {
                x: col * (brickConfig.width + brickConfig.padding) + brickConfig.offsetLeft,
                y: row * (brickConfig.height + brickConfig.padding) + brickConfig.offsetTop,
                status: 1,
                color: colorInfo.color,
                score: colorInfo.score
            };
        }
    }
}

// 初始化球拍位置
function initPaddle() {
    paddle.x = (canvas.width - paddle.width) / 2;
    paddle.y = canvas.height - paddle.height - 20;
    paddle.dx = 0;
}

// 初始化球位置
function initBall() {
    ball.x = canvas.width / 2;
    ball.y = paddle.y - ball.radius - 5;
    ball.speed = 5 + (level - 1) * 0.5; // 每關加速
    const angle = (Math.random() * 60 + 60) * Math.PI / 180; // 60-120度
    ball.dx = ball.speed * Math.cos(angle) * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -ball.speed * Math.sin(angle);
}

// 繪製球拍
function drawPaddle() {
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 5);
    ctx.fillStyle = paddle.color;
    ctx.fill();
    ctx.closePath();

    // 光澤效果
    const gradient = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x, paddle.y + paddle.height);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fill();
}

// 繪製球
function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
    ctx.closePath();

    // 球的光澤
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, ball.radius / 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fill();
    ctx.closePath();
}

// 繪製磚塊
function drawBricks() {
    for (let row = 0; row < brickConfig.rowCount; row++) {
        for (let col = 0; col < brickConfig.columnCount; col++) {
            const brick = bricks[row][col];
            if (brick.status === 1) {
                ctx.beginPath();
                ctx.roundRect(brick.x, brick.y, brickConfig.width, brickConfig.height, 3);
                ctx.fillStyle = brick.color;
                ctx.fill();
                ctx.closePath();

                // 磚塊光澤
                const gradient = ctx.createLinearGradient(brick.x, brick.y, brick.x, brick.y + brickConfig.height);
                gradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
                gradient.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
                ctx.fillStyle = gradient;
                ctx.fill();
            }
        }
    }
}

// 移動球拍
function movePaddle() {
    paddle.x += paddle.dx;

    // 邊界檢測
    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.width > canvas.width) {
        paddle.x = canvas.width - paddle.width;
    }
}

// 移動球
function moveBall() {
    ball.x += ball.dx;
    ball.y += ball.dy;

    // 左右牆壁碰撞
    if (ball.x - ball.radius < 0 || ball.x + ball.radius > canvas.width) {
        ball.dx = -ball.dx;
        ball.x = ball.x - ball.radius < 0 ? ball.radius : canvas.width - ball.radius;
    }

    // 頂部碰撞
    if (ball.y - ball.radius < 0) {
        ball.dy = -ball.dy;
        ball.y = ball.radius;
    }

    // 底部（失敗）
    if (ball.y + ball.radius > canvas.height) {
        lives--;
        updateUI();

        if (lives <= 0) {
            gameOver();
        } else {
            // 重置球和球拍位置
            initBall();
            initPaddle();
        }
    }

    // 球拍碰撞
    if (
        ball.y + ball.radius > paddle.y &&
        ball.y - ball.radius < paddle.y + paddle.height &&
        ball.x > paddle.x &&
        ball.x < paddle.x + paddle.width
    ) {
        // 根據碰撞位置改變反彈角度
        const hitPoint = (ball.x - paddle.x) / paddle.width;
        const angle = (hitPoint - 0.5) * Math.PI * 0.7; // -70度到70度

        ball.dx = ball.speed * Math.sin(angle);
        ball.dy = -Math.abs(ball.speed * Math.cos(angle));

        ball.y = paddle.y - ball.radius;
    }
}

// 磚塊碰撞檢測
function checkBrickCollision() {
    for (let row = 0; row < brickConfig.rowCount; row++) {
        for (let col = 0; col < brickConfig.columnCount; col++) {
            const brick = bricks[row][col];
            if (brick.status === 1) {
                if (
                    ball.x > brick.x &&
                    ball.x < brick.x + brickConfig.width &&
                    ball.y - ball.radius < brick.y + brickConfig.height &&
                    ball.y + ball.radius > brick.y
                ) {
                    ball.dy = -ball.dy;
                    brick.status = 0;
                    score += brick.score;
                    updateUI();

                    // 添加分數動畫
                    scoreDisplay.classList.add('score-animate');
                    setTimeout(() => scoreDisplay.classList.remove('score-animate'), 300);

                    // 檢查是否過關
                    if (checkWin()) {
                        nextLevel();
                    }
                }
            }
        }
    }
}

// 檢查是否勝利
function checkWin() {
    for (let row = 0; row < brickConfig.rowCount; row++) {
        for (let col = 0; col < brickConfig.columnCount; col++) {
            if (bricks[row][col].status === 1) {
                return false;
            }
        }
    }
    return true;
}

// 下一關
function nextLevel() {
    level++;
    if (level > 5) {
        // 遊戲通關
        gameWin();
    } else {
        updateUI();
        initBricks();
        initBall();
        initPaddle();
    }
}

// 更新 UI
function updateUI() {
    scoreDisplay.textContent = score;
    livesDisplay.textContent = lives;
    levelDisplay.textContent = level;
}

// 遊戲結束
function gameOver() {
    gameState = 'gameover';
    cancelAnimationFrame(animationId);
    canvas.classList.remove('playing');

    overlayTitle.textContent = '遊戲結束';
    overlayMessage.textContent = `最終分數：${score}`;
    startBtn.textContent = '重新開始';
    overlay.classList.remove('hidden');
    pauseBtn.disabled = true;
}

// 遊戲通關
function gameWin() {
    gameState = 'win';
    cancelAnimationFrame(animationId);
    canvas.classList.remove('playing');

    overlayTitle.textContent = '恭喜通關！';
    overlayMessage.textContent = `最終分數：${score}`;
    startBtn.textContent = '再玩一次';
    overlay.classList.remove('hidden');
    pauseBtn.disabled = true;
}

// 遊戲主循環
function gameLoop() {
    if (gameState !== 'playing') return;

    // 清除畫布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 繪製遊戲元素
    drawBricks();
    drawPaddle();
    drawBall();

    // 更新位置
    movePaddle();
    moveBall();
    checkBrickCollision();

    animationId = requestAnimationFrame(gameLoop);
}

// 開始遊戲
function startGame() {
    gameState = 'playing';
    overlay.classList.add('hidden');
    canvas.classList.add('playing');
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暫停';
    gameLoop();
}

// 暫停遊戲
function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
        cancelAnimationFrame(animationId);
        canvas.classList.remove('playing');
        pauseBtn.textContent = '繼續';

        overlayTitle.textContent = '遊戲暫停';
        overlayMessage.textContent = '按繼續按鈕或空白鍵繼續遊戲';
        startBtn.textContent = '繼續遊戲';
        overlay.classList.remove('hidden');
    } else if (gameState === 'paused') {
        startGame();
    }
}

// 重新開始遊戲
function restartGame() {
    cancelAnimationFrame(animationId);

    score = 0;
    lives = 3;
    level = 1;

    initBricks();
    initPaddle();
    initBall();
    updateUI();

    gameState = 'ready';
    canvas.classList.remove('playing');

    overlayTitle.textContent = '準備開始';
    overlayMessage.textContent = '使用 ← → 方向鍵或滑鼠控制球拍';
    startBtn.textContent = '開始遊戲';
    overlay.classList.remove('hidden');
    pauseBtn.disabled = true;
}

// 鍵盤控制
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'Left') {
        paddle.dx = -paddle.speed;
    } else if (e.key === 'ArrowRight' || e.key === 'Right') {
        paddle.dx = paddle.speed;
    } else if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        if (gameState === 'ready' || gameState === 'gameover' || gameState === 'win') {
            if (gameState !== 'ready') restartGame();
            startGame();
        } else if (gameState === 'playing' || gameState === 'paused') {
            togglePause();
        }
    } else if (e.key === 'Escape') {
        if (gameState === 'playing') {
            togglePause();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'Left' || e.key === 'ArrowRight' || e.key === 'Right') {
        paddle.dx = 0;
    }
});

// 滑鼠控制
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;

    if (gameState === 'playing') {
        paddle.x = mouseX - paddle.width / 2;

        // 邊界限制
        if (paddle.x < 0) paddle.x = 0;
        if (paddle.x + paddle.width > canvas.width) {
            paddle.x = canvas.width - paddle.width;
        }
    }
});

// 觸控控制（行動裝置）
canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;

    if (gameState === 'playing') {
        paddle.x = touchX - paddle.width / 2;

        if (paddle.x < 0) paddle.x = 0;
        if (paddle.x + paddle.width > canvas.width) {
            paddle.x = canvas.width - paddle.width;
        }
    }
}, { passive: false });

// 按鈕事件
startBtn.addEventListener('click', () => {
    if (gameState === 'gameover' || gameState === 'win') {
        restartGame();
    }
    startGame();
});

pauseBtn.addEventListener('click', togglePause);
restartBtn.addEventListener('click', restartGame);

// 初始化遊戲
function init() {
    initBricks();
    initPaddle();
    initBall();
    updateUI();

    // 繪製初始畫面
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBricks();
    drawPaddle();
    drawBall();
}

// 頁面載入時初始化
init();

// Canvas roundRect polyfill（如果瀏覽器不支援）
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
        if (typeof radius === 'undefined') radius = 0;
        if (typeof radius === 'number') {
            radius = { tl: radius, tr: radius, br: radius, bl: radius };
        }
        this.moveTo(x + radius.tl, y);
        this.lineTo(x + width - radius.tr, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
        this.lineTo(x + width, y + height - radius.br);
        this.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
        this.lineTo(x + radius.bl, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
        this.lineTo(x, y + radius.tl);
        this.quadraticCurveTo(x, y, x + radius.tl, y);
        this.closePath();
        return this;
    };
}
