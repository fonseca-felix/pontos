// script.js - Menu principal
let selectedColors = [];

document.addEventListener('DOMContentLoaded', function() {
    const numPlayersSelect = document.getElementById('numPlayers');
    const playersContainer = document.getElementById('playersContainer');
    const gameForm = document.getElementById('gameConfig');
    const themeToggle = document.getElementById('themeToggle');

    // Carregar preferência do tema
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i> Modo Claro';
    }

    // Gerar campos para jogadores iniciais (2 jogadores)
    generatePlayerFields(2);

    // Atualizar campos quando mudar número de jogadores
    numPlayersSelect.addEventListener('change', function() {
        generatePlayerFields(parseInt(this.value));
    });

    // Toggle tema
    themeToggle.addEventListener('click', function() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.innerHTML = newTheme === 'dark' ? 
            '<i class="fas fa-sun"></i> Modo Claro' : 
            '<i class="fas fa-moon"></i> Modo Escuro';
    });

    // Enviar formulário
    gameForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const players = collectPlayerData();
        
        // Validar cores únicas
        if (!validateUniqueColors(players)) {
            showError('As cores não podem se repetir! Escolha cores diferentes para cada jogador.');
            return;
        }

        // Validar nomes
        if (!validateNames(players)) {
            showError('Todos os jogadores precisam ter um nome!');
            return;
        }

        const gameData = {
            board_size: document.getElementById('boardSize').value,
            players: players
        };

        try {
            const response = await fetch('/start_game', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(gameData)
            });

            if (response.ok) {
                const data = await response.json();
                window.location.href = data.redirect;
            }
        } catch (error) {
            showError('Erro ao iniciar jogo. Tente novamente.');
        }
    });
});

function generatePlayerFields(numPlayers) {
    const container = document.getElementById('playersContainer');
    container.innerHTML = '';

    for (let i = 0; i < numPlayers; i++) {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-input';
        
        // Gerar opções de cores
        let colorOptions = '<option value="">Selecione uma cor</option>';
        availableColors.forEach(color => {
            colorOptions += `<option value="${color.value}" style="color: ${color.value};">${color.name}</option>`;
        });
        
        playerDiv.innerHTML = `
            <h3><i class="fas fa-user"></i> Jogador ${i + 1}</h3>
            <div class="form-group">
                <label for="player${i}Name">
                    <i class="fas fa-tag"></i> Nome:
                </label>
                <input type="text" id="player${i}Name" name="player${i}Name" placeholder="Digite o nome" required>
            </div>
            <div class="form-group">
                <label for="player${i}Color">
                    <i class="fas fa-palette"></i> Cor:
                </label>
                <select id="player${i}Color" name="player${i}Color" class="color-select" required>
                    ${colorOptions}
                </select>
            </div>
        `;
        
        container.appendChild(playerDiv);
    }
}

function collectPlayerData() {
    const numPlayers = parseInt(document.getElementById('numPlayers').value);
    const players = [];

    for (let i = 0; i < numPlayers; i++) {
        const name = document.getElementById(`player${i}Name`).value.trim();
        const color = document.getElementById(`player${i}Color`).value;
        
        players.push({
            name: name,
            color: color,
            index: i
        });
    }

    return players;
}

function validateUniqueColors(players) {
    const colors = players.map(p => p.color);
    return new Set(colors).size === colors.length;
}

function validateNames(players) {
    return players.every(p => p.name && p.name.length > 0);
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessages');
    errorDiv.innerHTML = `<div class="error"><i class="fas fa-exclamation-circle"></i> ${message}</div>`;
    setTimeout(() => {
        errorDiv.innerHTML = '';
    }, 3000);
}