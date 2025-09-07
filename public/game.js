// Battleship game logic and UI
const BOARD_SIZE = 10;
const SHIPS = [
    { name: 'Carrier', size: 5 },
    { name: 'Battleship', size: 4 },
    { name: 'Cruiser', size: 3 },
    { name: 'Submarine', size: 3 },
    { name: 'Destroyer', size: 2 }
];

class Board {
    constructor() {
        this.grid = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
        this.ships = [];
        this.bombs = [];
    }
    placeShip(x, y, size, horizontal) {
        // Check if ship fits and doesn't overlap
        for (let i = 0; i < size; i++) {
            const nx = horizontal ? x + i : x;
            const ny = horizontal ? y : y + i;
            if (nx >= BOARD_SIZE || ny >= BOARD_SIZE || this.grid[ny][nx]) return false;
        }
        // Place ship
        for (let i = 0; i < size; i++) {
            const nx = horizontal ? x + i : x;
            const ny = horizontal ? y : y + i;
            this.grid[ny][nx] = 'ship';
        }
        this.ships.push({ x, y, size, horizontal, hits: 0 });
        return true;
    }
    receiveBomb(x, y) {
        if (this.grid[y][x] === 'ship') {
            this.grid[y][x] = 'hit';
            this.bombs.push({ x, y, result: 'hit' });
            return 'hit';
        } else if (!this.grid[y][x]) {
            this.grid[y][x] = 'miss';
            this.bombs.push({ x, y, result: 'miss' });
            return 'miss';
        }
        return 'already';
    }
    allShipsSunk() {
        return this.ships.every(ship => {
            let hits = 0;
            for (let i = 0; i < ship.size; i++) {
                const nx = ship.horizontal ? ship.x + i : ship.x;
                const ny = ship.horizontal ? ship.y : ship.y + i;
                if (this.grid[ny][nx] === 'hit') hits++;
            }
            return hits === ship.size;
        });
    }
}

window.Board = Board;
window.SHIPS = SHIPS;
window.BOARD_SIZE = BOARD_SIZE;
