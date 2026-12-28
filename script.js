"use strict";

const board = document.querySelector("#board");
const turnMessage = document.querySelector("#turn-message");
const turnIndicator = document.querySelector("#turn-indicator");
const remainingCount = document.querySelector("#remaining-count");
const moveHint = document.querySelector("#move-hint");
const announcer = document.querySelector("#announcer");
const removeButton = document.querySelector("#remove-button");
const clearButton = document.querySelector("#clear-button");
const restartButton = document.querySelector("#restart-button");
const setupButton = document.querySelector("#setup-button");
const playButton = document.querySelector("#play-button");
const coverScreen = document.querySelector("#cover-screen");
const setupScreen = document.querySelector("#setup-screen");
const gameScreen = document.querySelector("#game-screen");
const rulesSection = document.querySelector(".rules");
const footer = document.querySelector("footer");
const setupForm = document.querySelector("#setup-form");
const playerOneInput = document.querySelector("#player-one");
const playerTwoInput = document.querySelector("#player-two");
const playerOneLabel = document.querySelector("#player-one-label");
const playerTwoField = document.querySelector("#player-two-field");
const gameModeSelect = document.querySelector("#game-mode");
const difficultySelect = document.querySelector("#difficulty");
const boardShapeSelect = document.querySelector("#board-shape");
const difficultyLabel = document.querySelector("#difficulty-label");
const playerOneScoreName = document.querySelector("#player-one-score-name");
const playerTwoScoreName = document.querySelector("#player-two-score-name");
const playerOneScore = document.querySelector("#player-one-score");
const playerTwoScore = document.querySelector("#player-two-score");

const MAX_PEGS_PER_MOVE = 3;

let rows = [];
let selected = [];
let playerNames = ["Jogador 1", "Jogador 2"];
let scores = [0, 0];
let difficulty = 4;
let boardShape = "triangle";
let gameMode = "two-player";
let currentPlayer = 0;
let gameOver = false;
let computerMoveTimer = null;

function updateScoreboard() {
    playerOneScoreName.textContent = playerNames[0];
    playerTwoScoreName.textContent = playerNames[1];
    playerOneScore.textContent = String(scores[0]);
    playerTwoScore.textContent = String(scores[1]);
}

function renderBoard() {
    board.replaceChildren();
    board.setAttribute("aria-label", `Pinos organizados em ${rows.length} filas`);
    const computerTurn = gameMode === "computer" && currentPlayer === 1;

    rows.forEach((row, rowIndex) => {
        const rowElement = document.createElement("div");
        rowElement.className = "peg-row";
        rowElement.setAttribute("role", "group");
        rowElement.setAttribute("aria-label", `Fila ${rowIndex + 1}`);

        row.forEach((isPresent, pegIndex) => {
            const button = document.createElement("button");
            const isSelected = selected.some(
                (peg) => peg.row === rowIndex && peg.index === pegIndex
            );

            button.className = "peg";
            button.type = "button";
            button.setAttribute(
                "aria-label",
                `Pino ${pegIndex + 1} da fila ${rowIndex + 1}${isSelected ? ", selecionado" : ""}`
            );
            button.setAttribute("aria-pressed", String(isSelected));
            button.disabled = !isPresent || gameOver || computerTurn;

            if (!isPresent) {
                button.classList.add("is-removed");
                button.setAttribute("aria-hidden", "true");
            } else if (isSelected) {
                button.classList.add("is-selected");
            }

            button.addEventListener("click", () => selectPeg(rowIndex, pegIndex));
            rowElement.append(button);
        });

        board.append(rowElement);
    });

    const remaining = rows.reduce(
        (total, row) => total + row.filter(Boolean).length,
        0
    );
    remainingCount.textContent = `${remaining} ${remaining === 1 ? "pino restante" : "pinos restantes"}`;
    removeButton.disabled = selected.length === 0 || gameOver || computerTurn;
    clearButton.disabled = selected.length === 0 || gameOver || computerTurn;
}

function selectPeg(rowIndex, pegIndex) {
    if (gameOver || (gameMode === "computer" && currentPlayer === 1)) return;

    const alreadySelected = selected.some((peg) => peg.row === rowIndex && peg.index === pegIndex);

    if (alreadySelected) {
        const remainingSelection = selected.filter(
            (peg) => !(peg.row === rowIndex && peg.index === pegIndex)
        );
        if (!hasContiguousIndexes(remainingSelection.map((peg) => peg.index))) {
            moveHint.textContent = "A seleção tem de continuar seguida. Limpa-a para escolher outros pinos.";
            moveHint.classList.add("is-error");
            return;
        }
        selected = remainingSelection;
        moveHint.textContent = selected.length
            ? "Pinos selecionados. Escolhe até três pinos seguidos."
            : "Escolhe de um a três pinos seguidos na mesma fila.";
        moveHint.classList.remove("is-error");
        renderBoard();
        return;
    }

    if (selected.length && selected[0].row !== rowIndex) {
        moveHint.textContent = "Só podes escolher pinos da mesma fila. Limpa a seleção para mudar.";
        moveHint.classList.add("is-error");
        return;
    }

    if (selected.length >= MAX_PEGS_PER_MOVE) {
        moveHint.textContent = "Só podes apagar até três pinos por jogada.";
        moveHint.classList.add("is-error");
        return;
    }

    const selectedIndexes = selected.map((peg) => peg.index);
    const proposedIndexes = [...selectedIndexes, pegIndex].sort((a, b) => a - b);

    if (!hasContiguousIndexes(proposedIndexes)) {
        moveHint.textContent = "Os pinos têm de estar seguidos. Escolhe um pino ao lado da seleção.";
        moveHint.classList.add("is-error");
        return;
    }

    selected.push({ row: rowIndex, index: pegIndex });
    moveHint.textContent = `${selected.length} ${selected.length === 1 ? "pino selecionado" : "pinos selecionados"} — confirma a jogada.`;
    moveHint.classList.remove("is-error", "is-result");
    renderBoard();
}

function hasContiguousIndexes(indexes) {
    const sortedIndexes = [...indexes].sort((a, b) => a - b);
    return sortedIndexes.every(
        (index, position) => position === 0 || index === sortedIndexes[position - 1] + 1
    );
}

function clearSelection() {
    selected = [];
    moveHint.textContent = "Escolhe de um a três pinos seguidos na mesma fila.";
    moveHint.classList.remove("is-error", "is-result");
    renderBoard();
}

function takeTurn() {
    if (!selected.length || gameOver) return;

    applyMove(selected);
}

function applyMove(move) {
    move.forEach(({ row, index }) => {
        rows[row][index] = false;
    });
    selected = [];

    const remaining = rows.reduce(
        (total, row) => total + row.filter(Boolean).length,
        0
    );

    if (remaining === 0) {
        finishGame(
            currentPlayer,
            `${playerNames[currentPlayer]} apagou o último pino. ${playerNames[1 - currentPlayer]} ganhou!`
        );
    } else if (remaining === 1) {
        currentPlayer = 1 - currentPlayer;
        finishGame(
            currentPlayer,
            `Resta um pino. ${playerNames[currentPlayer]} teria de apagar o último e perde. ${playerNames[1 - currentPlayer]} ganhou!`
        );
    } else {
        currentPlayer = 1 - currentPlayer;
        turnMessage.textContent = `Vez de ${playerNames[currentPlayer]}`;
        moveHint.textContent = "Escolhe de um a três pinos seguidos na mesma fila.";
        announcer.textContent = `Jogada concluída. Vez de ${playerNames[currentPlayer]}. ${remaining} pinos restantes.`;
    }

    moveHint.classList.remove("is-error");
    renderBoard();

    if (!gameOver && gameMode === "computer" && currentPlayer === 1) {
        scheduleComputerMove();
    }
}

function finishGame(loser, resultMessage) {
    const winner = 1 - loser;
    gameOver = true;
    scores[winner]++;
    turnIndicator.classList.add("is-over");
    turnMessage.textContent = `${playerNames[loser]} perdeu`;
    moveHint.textContent = resultMessage;
    moveHint.classList.remove("is-error");
    moveHint.classList.add("is-result");
    announcer.textContent = `Fim do jogo. ${playerNames[loser]} perdeu. ${playerNames[winner]} ganhou. Marcador: ${playerNames[0]}, ${scores[0]} vitórias; ${playerNames[1]}, ${scores[1]} vitórias.`;
    updateScoreboard();
}

function getSegmentCounts() {
    // Each contiguous run is a component, so the position depends only on run lengths.
    const counts = Array(difficulty + 1).fill(0);

    rows.forEach((row) => {
        let segmentLength = 0;
        row.forEach((isPresent) => {
            if (isPresent) {
                segmentLength++;
            } else if (segmentLength) {
                counts[segmentLength]++;
                segmentLength = 0;
            }
        });
        if (segmentLength) counts[segmentLength]++;
    });

    return counts;
}

function canForceWin(segments, memo) {
    const total = segments.reduce((sum, count, size) => sum + count * size, 0);
    if (total === 0) return true;

    const key = segments.join(",");
    if (memo.has(key)) return memo.get(key);

    for (let size = 1; size < segments.length; size++) {
        if (!segments[size]) continue;

        const nextPositions = new Set();
        for (let left = 0; left < size; left++) {
            for (let right = 0; right < size - left; right++) {
                if (size - left - right > MAX_PEGS_PER_MOVE) continue;

                const next = segments.slice();
                next[size]--;
                if (left) next[left]++;
                if (right) next[right]++;

                const nextKey = next.join(",");
                if (nextPositions.has(nextKey)) continue;
                nextPositions.add(nextKey);

                if (!canForceWin(next, memo)) {
                    memo.set(key, true);
                    return true;
                }
            }
        }
    }

    memo.set(key, false);
    return false;
}

function findComputerMove() {
    const segments = getSegmentCounts();
    const memo = new Map();
    let fallbackMove = null;

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex];
        let segmentStart = 0;

        while (segmentStart < row.length) {
            if (!row[segmentStart]) {
                segmentStart++;
                continue;
            }

            let segmentEnd = segmentStart;
            while (segmentEnd + 1 < row.length && row[segmentEnd + 1]) segmentEnd++;
            const segmentLength = segmentEnd - segmentStart + 1;

            for (let start = segmentStart; start <= segmentEnd; start++) {
                for (
                    let end = start;
                    end <= Math.min(segmentEnd, start + MAX_PEGS_PER_MOVE - 1);
                    end++
                ) {
                    const move = [];
                    for (let index = start; index <= end; index++) {
                        move.push({ row: rowIndex, index });
                    }
                    if (!fallbackMove) fallbackMove = move;

                    const next = segments.slice();
                    next[segmentLength]--;
                    const left = start - segmentStart;
                    const right = segmentEnd - end;
                    if (left) next[left]++;
                    if (right) next[right]++;

                    if (!canForceWin(next, memo)) return move;
                }
            }

            segmentStart = segmentEnd + 1;
        }
    }

    if (!fallbackMove) throw new Error("O computador não encontrou uma jogada válida.");
    return fallbackMove;
}

function scheduleComputerMove() {
    moveHint.textContent = "O computador está a pensar...";
    announcer.textContent = "Vez do computador.";
    renderBoard();
    computerMoveTimer = window.setTimeout(() => {
        computerMoveTimer = null;
        if (gameOver || gameMode !== "computer" || currentPlayer !== 1) return;
        applyMove(findComputerMove());
    }, 350);
}

function cancelComputerMove() {
    if (computerMoveTimer !== null) {
        window.clearTimeout(computerMoveTimer);
        computerMoveTimer = null;
    }
}

function restartGame() {
    cancelComputerMove();
    rows = Array.from({ length: difficulty }, (_, index) =>
        Array(boardShape === "square" ? difficulty : index + 1).fill(true)
    );
    selected = [];
    currentPlayer = gameMode === "computer" && Math.random() < 0.5 ? 1 : 0;
    gameOver = false;
    turnMessage.textContent = `Vez de ${playerNames[currentPlayer]}`;
    turnIndicator.classList.remove("is-over");
    moveHint.textContent = "Escolhe de um a três pinos seguidos na mesma fila.";
    moveHint.classList.remove("is-error", "is-result");
    announcer.textContent = `Novo jogo. Vez de ${playerNames[currentPlayer]}.`;
    renderBoard();

    if (gameMode === "computer" && currentPlayer === 1) {
        scheduleComputerMove();
    }
}

function startGame(event) {
    event.preventDefault();

    gameMode = gameModeSelect.value;
    const playerOne = playerOneInput.value.trim();
    const playerTwo = playerTwoInput.value.trim();
    playerOneInput.setCustomValidity(playerOne ? "" : "Introduz o nome do Jogador 1.");
    playerTwoInput.setCustomValidity(
        gameMode === "two-player" && !playerTwo ? "Introduz o nome do Jogador 2." : ""
    );
    if (!setupForm.reportValidity()) return;

    playerNames = [playerOne, gameMode === "computer" ? "Computador" : playerTwo];
    scores = [0, 0];
    updateScoreboard();
    difficulty = Number(difficultySelect.value);
    boardShape = boardShapeSelect.value;
    difficultyLabel.textContent = boardShape === "square"
        ? `${difficulty} × ${difficulty} · quadrado`
        : `${difficulty} linhas · triângulo`;
    setupScreen.hidden = true;
    gameScreen.hidden = false;
    restartGame();
}

function showSetup() {
    cancelComputerMove();
    scores = [0, 0];
    updateScoreboard();
    gameScreen.hidden = true;
    setupScreen.hidden = false;
    playerOneInput.focus();
}

function openSetup() {
    coverScreen.hidden = true;
    setupScreen.hidden = false;
    rulesSection.hidden = false;
    footer.hidden = false;
    playerOneInput.focus();
}

function updatePlayerFields() {
    const isComputerMode = gameModeSelect.value === "computer";
    playerTwoField.hidden = isComputerMode;
    playerTwoInput.required = !isComputerMode;
    playerTwoInput.setCustomValidity("");
    playerOneLabel.textContent = isComputerMode ? "O teu nome" : "Nome do Jogador 1";
}

removeButton.addEventListener("click", takeTurn);
clearButton.addEventListener("click", clearSelection);
restartButton.addEventListener("click", restartGame);
setupButton.addEventListener("click", showSetup);
playButton.addEventListener("click", openSetup);
setupForm.addEventListener("submit", startGame);
gameModeSelect.addEventListener("change", updatePlayerFields);
updatePlayerFields();
