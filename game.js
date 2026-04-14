const MEMORY_KEY = "salmon_memory_best";
const SYMBOLS = ["🤖", "🧠", "☁️", "📊", "⚙️", "🛰️", "🧪", "🔐"];

const boardNode = document.getElementById("memory-board");
const movesNode = document.getElementById("moves");
const timerNode = document.getElementById("timer");
const bestNode = document.getElementById("best-score");
const messageNode = document.getElementById("game-message");
const restartBtn = document.getElementById("restart-btn");

if (boardNode && movesNode && timerNode && bestNode && messageNode && restartBtn) {
  let deck = [];
  let firstPick = null;
  let secondPick = null;
  let lockBoard = false;
  let moves = 0;
  let matchedPairs = 0;
  let elapsedSeconds = 0;
  let timerId = null;
  let bestScore = null;
  let timerStarted = false;

  const shuffle = (values) => {
    const shuffled = [...values];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  };

  const parseBestScore = () => {
    const rawValue = localStorage.getItem(MEMORY_KEY);
    if (!rawValue) {
      return null;
    }

    const parsedValue = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsedValue) || parsedValue <= 0) {
      localStorage.removeItem(MEMORY_KEY);
      return null;
    }

    return parsedValue;
  };

  const getScore = () => elapsedSeconds + moves * 2;

  const formatScore = (score) => `${score} pts`;

  const updateStats = () => {
    movesNode.textContent = String(moves);
    timerNode.textContent = `${elapsedSeconds}s`;
    bestNode.textContent = bestScore ? formatScore(bestScore) : "--";
  };

  const stopTimer = () => {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const startTimer = () => {
    if (timerStarted) {
      return;
    }
    timerStarted = true;
    timerId = window.setInterval(() => {
      elapsedSeconds += 1;
      updateStats();
    }, 1000);
  };

  const setMessage = (text) => {
    messageNode.textContent = text;
  };

  const renderBoard = () => {
    boardNode.innerHTML = "";

    deck.forEach((card, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "memory-card";
      button.dataset.index = String(index);
      button.dataset.symbol = card.symbol;
      button.setAttribute("aria-label", "Hidden card");

      const inner = document.createElement("span");
      inner.className = "memory-card-inner";

      const front = document.createElement("span");
      front.className = "memory-card-front";
      front.setAttribute("aria-hidden", "true");
      front.textContent = "?";

      const back = document.createElement("span");
      back.className = "memory-card-back";
      back.setAttribute("aria-hidden", "true");
      back.textContent = card.symbol;

      inner.append(front, back);
      button.appendChild(inner);
      boardNode.appendChild(button);
    });
  };

  const applyCardState = (index) => {
    const cardNode = boardNode.querySelector(`[data-index="${index}"]`);
    if (!cardNode) {
      return;
    }

    const card = deck[index];
    if (card.matched) {
      cardNode.classList.add("matched");
      cardNode.setAttribute("aria-label", `Matched card ${card.symbol}`);
      cardNode.disabled = true;
      return;
    }

    if (card.flipped) {
      cardNode.classList.add("flipped");
      cardNode.setAttribute("aria-label", `Visible card ${card.symbol}`);
    } else {
      cardNode.classList.remove("flipped");
      cardNode.setAttribute("aria-label", "Hidden card");
    }
  };

  const checkWin = () => {
    if (matchedPairs !== SYMBOLS.length) {
      return;
    }

    stopTimer();
    const score = getScore();

    if (!bestScore || score < bestScore) {
      bestScore = score;
      localStorage.setItem(MEMORY_KEY, String(score));
      setMessage(`You won in ${moves} moves and ${elapsedSeconds}s. New best score!`);
    } else {
      setMessage(`You won in ${moves} moves and ${elapsedSeconds}s. Try to beat ${bestScore} pts.`);
    }

    updateStats();
  };

  const resetTurn = () => {
    firstPick = null;
    secondPick = null;
    lockBoard = false;
  };

  const evaluatePick = () => {
    if (firstPick === null || secondPick === null) {
      return;
    }

    const firstCard = deck[firstPick];
    const secondCard = deck[secondPick];

    if (firstCard.symbol === secondCard.symbol) {
      firstCard.matched = true;
      secondCard.matched = true;
      matchedPairs += 1;
      applyCardState(firstPick);
      applyCardState(secondPick);
      resetTurn();
      checkWin();
      return;
    }

    lockBoard = true;
    window.setTimeout(() => {
      firstCard.flipped = false;
      secondCard.flipped = false;
      applyCardState(firstPick);
      applyCardState(secondPick);
      resetTurn();
    }, 650);
  };

  const handleCardClick = (event) => {
    const cardNode = event.target.closest(".memory-card");
    if (!cardNode || lockBoard) {
      return;
    }

    const cardIndex = Number.parseInt(cardNode.dataset.index || "", 10);
    if (Number.isNaN(cardIndex)) {
      return;
    }

    const card = deck[cardIndex];
    if (card.flipped || card.matched) {
      return;
    }

    startTimer();
    card.flipped = true;
    applyCardState(cardIndex);

    if (firstPick === null) {
      firstPick = cardIndex;
      return;
    }

    secondPick = cardIndex;
    moves += 1;
    updateStats();
    evaluatePick();
  };

  const initializeGame = () => {
    stopTimer();
    timerStarted = false;
    elapsedSeconds = 0;
    moves = 0;
    matchedPairs = 0;
    firstPick = null;
    secondPick = null;
    lockBoard = false;
    setMessage("");

    deck = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol) => ({
      symbol,
      flipped: false,
      matched: false,
    }));

    renderBoard();
    updateStats();
  };

  bestScore = parseBestScore();
  updateStats();

  boardNode.addEventListener("click", handleCardClick);
  restartBtn.addEventListener("click", initializeGame);
  initializeGame();
}
