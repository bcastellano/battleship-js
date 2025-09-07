const http = require('http');
const WebSocket = require('ws');

const server = http.createServer();
const wss = new WebSocket.Server({ server });

let waitingPlayer = null;
let games = [];

function createGame(player1, player2) {
	const game = {
		id: games.length + 1,
		players: [player1, player2],
		boards: [null, null], // Ship placements
		turn: 0, // 0 or 1
		over: false
	};
	games.push(game);
	player1.game = game;
	player2.game = game;
	player1.playerIdx = 0;
	player2.playerIdx = 1;
	player1.send(JSON.stringify({ type: 'start', player: 0, gameId: game.id }));
	player2.send(JSON.stringify({ type: 'start', player: 1, gameId: game.id }));
}

wss.on('connection', (ws) => {
	ws.on('message', (msg) => {
		let data;
		try { data = JSON.parse(msg); } catch { return; }
		if (data.type === 'placeShips') {
			ws.game.boards[ws.playerIdx] = data.board;
			// Notify when both players have placed ships
			if (ws.game.boards[0] && ws.game.boards[1]) {
				// Send turn info so clients know who starts
				ws.game.players[0].send(JSON.stringify({ type: 'ready', turn: ws.game.turn }));
				ws.game.players[1].send(JSON.stringify({ type: 'ready', turn: ws.game.turn }));
			}
		} else if (data.type === 'bomb') {
			const game = ws.game;
			if (game.turn !== ws.playerIdx || game.over) return;
			const oppIdx = ws.playerIdx === 0 ? 1 : 0;
			const { x, y } = data;
			// Forward bomb to opponent
			game.players[oppIdx].send(JSON.stringify({ type: 'bomb', x, y }));
			// Switch turn
			game.turn = oppIdx;
			// Notify both clients whose turn it is
			game.players[0].send(JSON.stringify({ type: 'turn', turn: game.turn }));
			game.players[1].send(JSON.stringify({ type: 'turn', turn: game.turn }));
		} else if (data.type === 'result') {
			// Result of bomb (hit/miss/sunk)
			const game = ws.game;
			const oppIdx = ws.playerIdx === 0 ? 1 : 0;
			game.players[oppIdx].send(JSON.stringify({ type: 'result', x: data.x, y: data.y, result: data.result }));
			if (data.result === 'win') {
				game.over = true;
				game.players[ws.playerIdx].send(JSON.stringify({ type: 'gameover', winner: ws.playerIdx }));
				game.players[oppIdx].send(JSON.stringify({ type: 'gameover', winner: ws.playerIdx }));
			}
		}
	});

	ws.on('close', () => {
		// Clean up game if player disconnects
		if (ws.game) {
			ws.game.over = true;
			ws.game.players.forEach(p => {
				if (p !== ws && p.readyState === WebSocket.OPEN) {
					p.send(JSON.stringify({ type: 'gameover', winner: ws.playerIdx === 0 ? 1 : 0, reason: 'disconnect' }));
				}
			});
		}
		if (waitingPlayer === ws) waitingPlayer = null;
	});

	// Matchmaking
	if (waitingPlayer) {
		createGame(waitingPlayer, ws);
		waitingPlayer = null;
	} else {
		waitingPlayer = ws;
		ws.send(JSON.stringify({ type: 'wait' }));
	}
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
	console.log(`Battleship WebSocket server running on port ${PORT}`);
});
