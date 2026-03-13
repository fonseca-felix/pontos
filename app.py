from flask import Flask, render_template, jsonify, request, session, url_for
import uuid

app = Flask(__name__)
app.secret_key = 'sua_chave_secreta_aqui_mude_em_producao'

# Configurações do tabuleiro
BOARD_SIZES = {
    'pequeno': {'points': 5, 'name': 'Pequeno (4x4)', 'cell_size': 80, 'dot_size': 12},
    'medio': {'points': 7, 'name': 'Médio (6x6)', 'cell_size': 70, 'dot_size': 10},
    'grande': {'points': 9, 'name': 'Grande (8x8)', 'cell_size': 60, 'dot_size': 8},
    'muito_grande': {'points': 11, 'name': 'Muito Grande (10x10)', 'cell_size': 50, 'dot_size': 6}
}

# Cores disponíveis
AVAILABLE_COLORS = [
    {'name': 'Vermelho', 'value': '#E53E3E'},
    {'name': 'Azul', 'value': '#3182CE'},
    {'name': 'Verde', 'value': '#38A169'},
    {'name': 'Amarelo', 'value': '#D69E2E'},
    {'name': 'Roxo', 'value': '#805AD5'},
    {'name': 'Rosa', 'value': '#D53F8C'},
    {'name': 'Laranja', 'value': '#DD6B20'},
    {'name': 'Ciano', 'value': '#319795'}
]

@app.route('/')
def index():
    return render_template('index.html', board_sizes=BOARD_SIZES, colors=AVAILABLE_COLORS)

@app.route('/start_game', methods=['POST'])
def start_game():
    data = request.json
    session['game_id'] = str(uuid.uuid4())
    session['board_size'] = data['board_size']
    session['players'] = data['players']
    session['current_player'] = 0
    session['lines'] = []
    session['boxes'] = []
    session['scores'] = [0] * len(data['players'])
    
    points = BOARD_SIZES[data['board_size']]['points']
    total_boxes = (points - 1) * (points - 1)
    session['boxes'] = [None] * total_boxes
    
    return jsonify({'redirect': '/game'})

@app.route('/game')
def game():
    if 'game_id' not in session:
        return render_template('index.html', board_sizes=BOARD_SIZES, colors=AVAILABLE_COLORS)
    
    board_size = session.get('board_size')
    players = session.get('players')
    
    return render_template('game.html', 
                         board_size=board_size,
                         board_config=BOARD_SIZES[board_size],
                         players=players,
                         current_player=session.get('current_player', 0),
                         scores=session.get('scores', [0] * len(players)))

# ========== ESTADO DO JOGO ==========

@app.route('/api/board_state')
def board_state():
    if 'game_id' not in session:
        return jsonify({'error': 'No game in progress'}), 404
    
    return jsonify({
        'lines': session.get('lines', []),
        'boxes': session.get('boxes', []),
        'current_player': session.get('current_player', 0),
        'scores': session.get('scores', [])
    })

@app.route('/api/make_move', methods=['POST'])
def make_move():
    if 'game_id' not in session:
        return jsonify({'error': 'No game in progress'}), 404
    
    data = request.json
    line_id = data.get('line_id')
    player = session.get('current_player', 0)
    players = session.get('players', [])
    
    lines = session.get('lines', [])
    if any(l['id'] == line_id for l in lines):
        return jsonify({'error': 'Line already drawn'}), 400
    
    player_color = players[player]['color']
    
    line_data = {
        'id': line_id,
        'player': player,
        'color': player_color
    }
    lines.append(line_data)
    session['lines'] = lines
    
    boxes = session.get('boxes', [])
    scores = session.get('scores', [])
    points = BOARD_SIZES[session['board_size']]['points']
    boxes_completed = check_completed_boxes(line_id, [l['id'] for l in lines], points, boxes)
    
    extra_turn = False
    for box_index in boxes_completed:
        if box_index < len(boxes) and boxes[box_index] is None:
            boxes[box_index] = player
            scores[player] += 1
            extra_turn = True
    
    session['boxes'] = boxes
    session['scores'] = scores
    
    if not extra_turn:
        session['current_player'] = (player + 1) % len(players)
    
    return jsonify({
        'success': True,
        'lines': lines,
        'boxes': boxes,
        'current_player': session['current_player'],
        'scores': scores,
        'extra_turn': extra_turn
    })

def check_completed_boxes(line_id, lines, points, boxes):
    completed = []
    
    parts = line_id.split('_')
    if len(parts) != 3:
        return completed
    
    line_type, row, col = parts
    row, col = int(row), int(col)
    
    if line_type == 'h':
        if row > 0:
            box_id = (row - 1) * (points - 1) + col
            if box_id < len(boxes) and boxes[box_id] is None:
                if is_box_complete(box_id, lines, points):
                    completed.append(box_id)
        
        if row < points - 1:
            box_id = row * (points - 1) + col
            if box_id < len(boxes) and boxes[box_id] is None:
                if is_box_complete(box_id, lines, points):
                    completed.append(box_id)
    
    elif line_type == 'v':
        if col > 0:
            box_id = row * (points - 1) + (col - 1)
            if box_id < len(boxes) and boxes[box_id] is None:
                if is_box_complete(box_id, lines, points):
                    completed.append(box_id)
        
        if col < points - 1:
            box_id = row * (points - 1) + col
            if box_id < len(boxes) and boxes[box_id] is None:
                if is_box_complete(box_id, lines, points):
                    completed.append(box_id)
    
    return list(set(completed))

def is_box_complete(box_id, lines, points):
    row = box_id // (points - 1)
    col = box_id % (points - 1)
    
    top_line = f'h_{row}_{col}'
    bottom_line = f'h_{row + 1}_{col}'
    left_line = f'v_{row}_{col}'
    right_line = f'v_{row}_{col + 1}'
    
    required_lines = {top_line, bottom_line, left_line, right_line}
    return required_lines.issubset(set(lines))

if __name__ == '__main__':
    app.run(debug=True)