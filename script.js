
const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextContext = nextCanvas.getContext('2d');
const scoreElement = document.getElementById('score');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 24;

context.scale(BLOCK_SIZE, BLOCK_SIZE);
nextContext.scale(BLOCK_SIZE, BLOCK_SIZE);

let score = 0;
let board = createBoard();
let piece;
let nextPiece;

const COLORS = [
    null,
    '#FF0D72', // T
    '#0DC2FF', // O
    '#0DFF72', // L
    '#F538FF', // J
    '#FF8E0D', // I
    '#FFE138', // S
    '#3877FF', // Z
];

const SHAPES = [
    [],
    [[1, 1, 1], [0, 1, 0]], // T
    [[2, 2], [2, 2]], // O
    [[0, 0, 3], [3, 3, 3]], // L
    [[4, 0, 0], [4, 4, 4]], // J
    [[5, 5, 5, 5]], // I
    [[0, 6, 6], [6, 6, 0]], // S
    [[7, 7, 0], [0, 7, 7]], // Z
];

function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function newPiece() {
    piece = nextPiece;
    nextPiece = createPiece();
    drawNext();
    if (collides(piece, { x: 0, y: 0 })) {
        // Game Over
        board.forEach(row => row.fill(8)); // Use a different color for game over
        update();
        alert('Game Over! Final Score: ' + score);
        // Stop game loop
        throw new Error("Game Over");
    }
}

function createPiece() {
    const typeId = Math.floor(Math.random() * (SHAPES.length - 1)) + 1;
    const matrix = SHAPES[typeId];
    return {
        matrix: matrix,
        type: typeId,
        pos: { x: Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2), y: 0 },
    };
}

function collides(piece, offset) {
    for (let y = 0; y < piece.matrix.length; ++y) {
        for (let x = 0; x < piece.matrix[y].length; ++x) {
            if (
                piece.matrix[y][x] !== 0 &&
                (board[y + piece.pos.y + offset.y] &&
                 board[y + piece.pos.y + offset.y][x + piece.pos.x + offset.x]) !== 0
            ) {
                return true;
            }
        }
    }
    return false;
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(board, { x: 0, y: 0 });
    drawMatrix(piece.matrix, piece.pos);
}

function drawNext() {
    nextContext.fillStyle = '#000';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const matrix = nextPiece.matrix;
    const offset = {
        x: (nextCanvas.width / BLOCK_SIZE / 2) - (matrix[0].length / 2),
        y: (nextCanvas.height / BLOCK_SIZE / 2) - (matrix.length / 2)
    };
    drawMatrix(matrix, offset, nextContext);
}

function drawMatrix(matrix, offset, ctx = context) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                ctx.fillStyle = COLORS[value];
                ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function merge() {
    piece.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + piece.pos.y][x + piece.pos.x] = value;
            }
        });
    });
}

function rotate(dir) {
    const matrix = piece.matrix;
    const N = matrix.length;
    const M = matrix[0].length;
    const newMatrix = Array.from({ length: M }, () => Array(N).fill(0));

    for (let i = 0; i < N; i++) {
        for (let j = 0; j < M; j++) {
            if (dir > 0) {
                newMatrix[j][N - 1 - i] = matrix[i][j];
            } else {
                newMatrix[M - 1 - j][i] = matrix[i][j];
            }
        }
    }
    piece.matrix = newMatrix;

    // Collision check after rotation
    let offset = 1;
    while (collides(piece, {x: 0, y: 0})) {
        piece.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > piece.matrix[0].length) {
            rotate(-dir); // Rotate back
            return;
        }
    }
}

function pieceDrop() {
    piece.pos.y++;
    if (collides(piece, { x: 0, y: 0 })) {
        piece.pos.y--;
        merge();
        sweep();
        newPiece();
    }
    dropCounter = 0;
}

function pieceMove(dir) {
    piece.pos.x += dir;
    if (collides(piece, { x: 0, y: 0 })) {
        piece.pos.x -= dir;
    }
}

function hardDrop() {
    while (!collides(piece, { x: 0, y: 1 })) {
        piece.pos.y++;
    }
    merge();
    sweep();
    newPiece();
}

function sweep() {
    let clearedLines = 0;
    outer: for (let y = board.length - 1; y > 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y;
        clearedLines++;
    }
    if (clearedLines > 0) {
        score += clearedLines * 10 * clearedLines; // Bonus for multi-line clears
        scoreElement.innerText = score;
    }
}

let dropCounter = 0;
let dropInterval = 1000; // 1 second
let lastTime = 0;

function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        pieceDrop();
    }
    draw();
    requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') {
        pieceMove(-1);
    } else if (event.key === 'ArrowRight') {
        pieceMove(1);
    } else if (event.key === 'ArrowDown') {
        pieceDrop();
    } else if (event.key === 'ArrowUp') {
        rotate(1);
    } else if (event.key === ' ') {
        hardDrop();
    }
});

// Initialize game
nextPiece = createPiece();
newPiece();
update();
