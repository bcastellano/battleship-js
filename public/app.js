import('./game.js').then(() => {
	const { Board, SHIPS, BOARD_SIZE } = window;
	const app = document.getElementById('app');
	let playerBoard = new Board();
	let opponentBoard = new Board(); // Only shows bombs/hits
	let placingShipIdx = 0;
	let placingHorizontal = true;
	let gamePhase = 'placement'; // 'placement', 'waiting', 'play', 'gameover'
	let statusDiv;
	let ws;
	let myTurn = false;
	let myPlayerIdx = null;
	let gameId = null;

	function connectWebSocket() {
		ws = new WebSocket(`ws://${window.location.hostname}:3001`);
		ws.onopen = () => {
			console.log('Connected to Battleship server');
		};
		ws.onmessage = (event) => {
			const msg = JSON.parse(event.data);
			if (msg.type === 'wait') {
				gamePhase = 'waiting';
				renderBoards();
			} else if (msg.type === 'start') {
				// Save our player index
				gameId = msg.gameId;
				myPlayerIdx = msg.player;
				gamePhase = 'placement';
				renderBoards();
			} else if (msg.type === 'ready') {
				gamePhase = 'play';
				// Set turn based on player index
				myTurn = (myPlayerIdx === msg.turn);
				renderBoards();
			} else if (msg.type === 'bomb') {
				// Opponent bombed us
				const result = playerBoard.receiveBomb(msg.x, msg.y);
				ws.send(JSON.stringify({ type: 'result', x: msg.x, y: msg.y, result }));
				renderBoards();
				if (playerBoard.allShipsSunk()) {
					ws.send(JSON.stringify({ type: 'result', x: msg.x, y: msg.y, result: 'win' }));
				}
			} else if (msg.type === 'result') {
				// Result of our bomb
				opponentBoard.grid[msg.y][msg.x] = msg.result === 'hit' ? 'hit' : 'miss';
				renderBoards();
			} else if (msg.type === 'turn') {
				// Server tells us whose turn it is
				myTurn = (myPlayerIdx === msg.turn);
				renderBoards();
			} else if (msg.type === 'gameover') {
				gamePhase = 'gameover';
				renderBoards();
			}
		};
	}

	function renderBoards() {
		app.innerHTML = '';

		// Game title
		const gameTitle = document.createElement('h1');
		gameTitle.textContent = 'Battleship Game' + (gameId ? ' (' + gameId + ')' : '');
		app.appendChild(gameTitle);

		// status
        statusDiv = document.createElement('div');
		statusDiv.id = 'status';
		app.appendChild(statusDiv);

		// Player board
		const playerTitle = document.createElement('h2');
		var playerNumber = myPlayerIdx !== null ? myPlayerIdx + 1 : playerNumber;
		playerTitle.textContent = 'Your Board' + (playerNumber ? ' (Player '+playerNumber+')' : '');
		app.appendChild(playerTitle);
		const playerBoardDiv = renderBoard(playerBoard, true);
		app.appendChild(playerBoardDiv);

		// Opponent board
		const oppTitle = document.createElement('h2');
		oppTitle.textContent = 'Opponent Board';
		app.appendChild(oppTitle);
		const oppBoardDiv = renderBoard(opponentBoard, false);
		app.appendChild(oppBoardDiv);

		// Controls
		const controls = document.createElement('div');
		controls.id = 'controls';
		if (gamePhase === 'placement') {
			controls.innerHTML = `<b>Placing:</b> ${SHIPS[placingShipIdx].name} (${SHIPS[placingShipIdx].size} cells)`;
			const rotateBtn = document.createElement('button');
			rotateBtn.textContent = 'Rotate Ship';
			rotateBtn.onclick = () => {
				placingHorizontal = !placingHorizontal;
				renderBoards();
			};
			controls.appendChild(rotateBtn);
		}
		app.appendChild(controls);
		updateStatus();
	}

	function renderBoard(board, isPlayer) {
		const boardDiv = document.createElement('div');
		boardDiv.className = 'board';
		for (let y = 0; y < BOARD_SIZE; y++) {
			for (let x = 0; x < BOARD_SIZE; x++) {
				const cell = document.createElement('div');
				cell.className = 'cell';
				if (board.grid[y][x] === 'ship' && isPlayer) cell.classList.add('ship');
				if (board.grid[y][x] === 'hit') cell.classList.add('hit');
				if (board.grid[y][x] === 'miss') cell.classList.add('miss');
				if (!isPlayer && board.grid[y][x] === 'bomb') cell.classList.add('bomb');
				cell.onclick = () => {
					if (gamePhase === 'placement' && isPlayer) {
						placeShipAt(x, y);
					} else if (gamePhase === 'play' && !isPlayer && myTurn) {
						shootBomb(x, y);
					}
				};
				boardDiv.appendChild(cell);
			}
		}
		return boardDiv;
	}

	function placeShipAt(x, y) {
		const ship = SHIPS[placingShipIdx];
		if (playerBoard.placeShip(x, y, ship.size, placingHorizontal)) {
			placingShipIdx++;
			if (placingShipIdx >= SHIPS.length) {
				// Send ship placement to server
				ws.send(JSON.stringify({ type: 'placeShips', board: playerBoard.grid }));
				gamePhase = 'waiting';
			}
		}
		renderBoards();
	}

	function shootBomb(x, y) {
		if (!opponentBoard.grid[y][x]) {
			ws.send(JSON.stringify({ type: 'bomb', x, y }));
		}
	}

	function updateStatus() {
		if (gamePhase === 'placement') {
			statusDiv.textContent = `Place your ships on your board.`;
		} else if (gamePhase === 'waiting') {
			statusDiv.textContent = `Waiting for opponent...`;
		} else if (gamePhase === 'play') {
			statusDiv.textContent = myTurn ? `Your turn! Click opponent's board to shoot.` : `Opponent's turn. Please wait.`;
		} else if (gamePhase === 'gameover') {
			statusDiv.textContent = `Game over!`;
		}
	}

	connectWebSocket();
	renderBoards();
});
