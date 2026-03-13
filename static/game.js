// game.js - Lógica do jogo
let currentPlayer = 0;
let lines = [];
let boxes = [];
let scores = [...initialScores];
let gameActive = true;

// Elementos do DOM
let linesLayer, boxesLayer;

document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    initializeTheme();
    createLines();
    loadGameState();
});

function initializeElements() {
    linesLayer = document.getElementById('linesLayer');
    boxesLayer = document.getElementById('boxesLayer');
}

function initializeTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i> Modo Claro';
    }
    
    themeToggle.addEventListener('click', function() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.innerHTML = newTheme === 'dark' 
            ? '<i class="fas fa-sun"></i> Modo Claro'
            : '<i class="fas fa-moon"></i> Modo Escuro';
    });
}

function createLines() {
    if (!linesLayer) return;
    
    linesLayer.innerHTML = '';
    const cellSize = boardConfig.cell_size;
    
    // Linhas horizontais
    for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize - 1; col++) {
            const lineId = `h_${row}_${col}`;
            const line = document.createElement('div');
            line.className = 'line-horizontal available';
            line.id = lineId;
            line.setAttribute('data-type', 'h');
            line.setAttribute('data-row', row);
            line.setAttribute('data-col', col);
            
            line.style.left = (col * cellSize) + 'px';
            line.style.top = (row * cellSize) + 'px';
            
            const stroke = document.createElement('div');
            stroke.className = 'line-stroke';
            line.appendChild(stroke);
            
            line.addEventListener('click', () => makeMove(lineId));
            linesLayer.appendChild(line);
        }
    }
    
    // Linhas verticais
    for (let row = 0; row < boardSize - 1; row++) {
        for (let col = 0; col < boardSize; col++) {
            const lineId = `v_${row}_${col}`;
            const line = document.createElement('div');
            line.className = 'line-vertical available';
            line.id = lineId;
            line.setAttribute('data-type', 'v');
            line.setAttribute('data-row', row);
            line.setAttribute('data-col', col);
            
            line.style.left = (col * cellSize) + 'px';
            line.style.top = (row * cellSize) + 'px';
            
            const stroke = document.createElement('div');
            stroke.className = 'line-stroke';
            line.appendChild(stroke);
            
            line.addEventListener('click', () => makeMove(lineId));
            linesLayer.appendChild(line);
        }
    }
}

async function makeMove(lineId) {
    if (!gameActive) return;
    
    const lineElement = document.getElementById(lineId);
    if (!lineElement || !lineElement.classList.contains('available')) return;
    
    // Feedback visual imediato
    lineElement.classList.remove('available');
    lineElement.classList.add('drawn');
    lineElement.style.color = players[currentPlayer].color;
    
    try {
        const response = await fetch('/api/make_move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ line_id: lineId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            lines = data.lines;
            boxes = data.boxes;
            currentPlayer = data.current_player;
            scores = data.scores;
            
            // Atualizar cores das linhas
            lines.forEach(line => {
                const el = document.getElementById(line.id);
                if (el) el.style.color = line.color;
            });
            
            updateBoxes();
            updateUI();
            
            if (data.extra_turn) {
                showMessage(`${players[currentPlayer].name} joga novamente!`, '🎯');
            }
            
            checkGameOver();
        }
    } catch (error) {
        // Reverter em caso de erro
        lineElement.classList.add('available');
        lineElement.classList.remove('drawn');
        console.error('Erro:', error);
    }
}

function updateBoxes() {
    if (!boxesLayer) return;
    
    boxesLayer.innerHTML = '';
    const cellSize = boardConfig.cell_size;
    const boxSize = cellSize - 16;
    
    for (let row = 0; row < boardSize - 1; row++) {
        for (let col = 0; col < boardSize - 1; col++) {
            const boxId = row * (boardSize - 1) + col;
            
            if (boxes[boxId] !== null) {
                const box = document.createElement('div');
                box.className = 'box';
                box.style.left = (col * cellSize + 8) + 'px';
                box.style.top = (row * cellSize + 8) + 'px';
                box.style.width = boxSize + 'px';
                box.style.height = boxSize + 'px';
                box.style.backgroundColor = players[boxes[boxId]].color;
                box.innerHTML = '<i class="fas fa-check"></i>';
                
                boxesLayer.appendChild(box);
            }
        }
    }
}

function updateUI() {
    players.forEach((player, index) => {
        const card = document.getElementById(`player-card-${index}`);
        const scoreElement = document.getElementById(`score-${index}`);
        const finalScoreElement = document.getElementById(`final-score-${index}`);
        
        if (card) {
            if (index === currentPlayer) {
                card.classList.add('active');
            } else {
                card.classList.remove('active');
            }
        }
        
        if (scoreElement) {
            scoreElement.textContent = scores[index];
            animateScore(scoreElement);
        }
        
        if (finalScoreElement) {
            finalScoreElement.textContent = scores[index];
        }
    });
    
    const turnIndicator = document.getElementById('currentTurn');
    if (turnIndicator) {
        turnIndicator.innerHTML = `
            <i class="fas fa-clock"></i>
            Vez de: <strong style="color: ${players[currentPlayer].color};">${players[currentPlayer].name}</strong>
        `;
    }
}

function animateScore(element) {
    element.style.transform = 'scale(1.3)';
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 200);
}

function showMessage(text, emoji) {
    const message = document.createElement('div');
    message.className = 'extra-turn-message';
    message.innerHTML = `${emoji} ${text} ${emoji}`;
    document.body.appendChild(message);
    
    setTimeout(() => message.remove(), 2000);
}

async function loadGameState() {
    try {
        const response = await fetch('/api/board_state');
        const data = await response.json();
        
        if (!response.ok) return;
        
        lines = data.lines || [];
        boxes = data.boxes || [];
        currentPlayer = data.current_player || 0;
        scores = data.scores || [];
        
        lines.forEach(line => {
            const el = document.getElementById(line.id);
            if (el) {
                el.classList.remove('available');
                el.classList.add('drawn');
                el.style.color = line.color;
            }
        });
        
        updateBoxes();
        updateUI();
    } catch (error) {
        console.error('Erro ao carregar estado:', error);
    }
}

function checkGameOver() {
    const totalBoxes = (boardSize - 1) * (boardSize - 1);
    const filledBoxes = boxes.filter(b => b !== null).length;
    
    if (filledBoxes === totalBoxes) {
        gameActive = false;
        showWinner();
    }
}

function showWinner() {
    const maxScore = Math.max(...scores);
    const winners = [];
    
    scores.forEach((score, index) => {
        if (score === maxScore) {
            winners.push(players[index].name);
        }
    });
    
    let message = '';
    if (winners.length === 1) {
        message = `🏆 ${winners[0]} venceu! 🏆`;
    } else {
        message = `🤝 Empate! 🤝`;
    }
    
    const winnerDiv = document.getElementById('winnerMessage');
    winnerDiv.innerHTML = message;
    winnerDiv.style.display = 'flex';
    
    setTimeout(() => {
        winnerDiv.style.display = 'none';
    }, 3000);
}

function restartGame() {
    if (confirm('Deseja realmente reiniciar o jogo?')) {
        window.location.reload();
    }
}

// Expor funções globalmente
window.makeMove = makeMove;
window.restartGame = restartGame;