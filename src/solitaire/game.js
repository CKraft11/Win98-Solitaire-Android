import spritesheetUrl from "./spritesheet.png";
import {
    recordGameStart,
    recordWin,
    recordPlayerAction,
} from "./stats.js";
import {
    playDeal,
    playPlace,
    playSelect,
} from "./audio.js";

const gameEl = document.getElementById("js-solitaire");
const dealPileEl = document.getElementById("js-deck-pile");
const dealEl = document.getElementById("js-deck-deal");
const upperContainerEl = document.getElementById("js-upper");
const deskContainerEl = document.getElementById("js-board");
const deckPileEl = document.getElementById("js-deck-pile");
const scoreLabelEl = document.getElementById("js-score");
const timerLabelEl = document.getElementById("js-timer");

const SPRITE_CARD_WIDTH = 71;
const SPRITE_CARD_HEIGHT = 96;
const CARD_BACK_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);
const SNAP_OVERLAP_THRESHOLD = 0.28; // minimum card overlap ratio required for snapping

const gameConfig = {
    guideEnabled: false,
    drawMode: 'draw3',
    drawCount: 3,
    scoring: 'standard',
    timedGame: false,
};

const runtimeState = {
    timerInterval: null,
    startTime: null,
    elapsedMs: 0,
};

const cardMetrics = {
    spriteWidth: SPRITE_CARD_WIDTH,
    spriteHeight: SPRITE_CARD_HEIGHT,
    displayWidth: SPRITE_CARD_WIDTH,
    displayHeight: SPRITE_CARD_HEIGHT,
};
const state = {
    // clubs (♣), diamonds (♦), hearts (♥) and spades (♠)
    types: ['c', 'd', 'h', 's'],
    // 0 (black), 1 (red)
    colors: {'c': 0, 'd': 1, 'h': 1, 's': 0},
    cards: [
        // { el: null, type: 's', number: 0, facingUp: false }, {...}
    ],
    cardBack: {
        index: null,
    },
    // dealer deck
    deal: {
        pile: {
            el: null,
            cards: [/* 0, 1, ... */]
        },
        deal: {
            el: null,
            cards: [/* 0, 1, ... */]
        },
    },
    // finish deck
    finish: [
        // { el: null, cards: [ 0, 1, ... ] }, {...}
    ],
    // playing desk
    desk: [
        // { el: null, cards: [ 0, 1, ... ]}, {...}
    ],
    score: 0,
    // move target
    target: null,
    // moving
    moving: {
        card: {},
        element: null,
        index: -1,
        capture: false,
        container: {
            cards: [/* 0, 1, ... */]
        },
        target: null,
        origin: {},
        offset: {
            x: 0,
            y: 0,
        },
        destinations: [],
        pointerId: null,
        lastPointerPosition: {
            x: 0,
            y: 0,
        },
        returnParent: null,
        returnNextSibling: null,
    }
};

const updateCardMetrics = () => {
    if (!gameEl) {
        return;
    }
    const styles = getComputedStyle(gameEl);
    const width = parseFloat(styles.getPropertyValue("--card-width")) || SPRITE_CARD_WIDTH;
    const height = parseFloat(styles.getPropertyValue("--card-height")) || SPRITE_CARD_HEIGHT;
    cardMetrics.displayWidth = width;
    cardMetrics.displayHeight = height;
};

const formatElapsedTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const updateTimerLabel = () => {
    if (!timerLabelEl) return;
    timerLabelEl.textContent = `Time: ${formatElapsedTime(runtimeState.elapsedMs)}`;
};

const stopTimer = () => {
    if (runtimeState.timerInterval) {
        clearInterval(runtimeState.timerInterval);
        runtimeState.timerInterval = null;
    }
};

const startTimer = () => {
    stopTimer();
    runtimeState.startTime = Date.now();
    runtimeState.elapsedMs = 0;
    updateTimerLabel();
    runtimeState.timerInterval = setInterval(() => {
        runtimeState.elapsedMs = Date.now() - runtimeState.startTime;
        updateTimerLabel();
    }, 1000);
};

const pauseTimer = () => {
    if (runtimeState.timerInterval) {
        clearInterval(runtimeState.timerInterval);
        runtimeState.timerInterval = null;
    }
};

const resumeTimer = () => {
    if (runtimeState.timerInterval || runtimeState.startTime === null) return;
    const resumeStart = Date.now() - runtimeState.elapsedMs;
    runtimeState.startTime = resumeStart;
    runtimeState.timerInterval = setInterval(() => {
        runtimeState.elapsedMs = Date.now() - runtimeState.startTime;
        updateTimerLabel();
    }, 1000);
};

const resetTimer = () => {
    stopTimer();
    runtimeState.startTime = null;
    runtimeState.elapsedMs = 0;
    updateTimerLabel();
};

const updateScoreLabel = () => {
    if (!scoreLabelEl) return;
    scoreLabelEl.textContent = `Score: ${state.score}`;
};

const resetScore = () => {
    if (gameConfig.scoring === 'vegas') {
        state.score = -52;
    } else {
        state.score = 0;
    }
    updateScoreLabel();
};

const applyScoreDelta = (delta) => {
    if (gameConfig.scoring === 'none') {
        state.score = 0;
        updateScoreLabel();
        return;
    }
    state.score += delta;
    updateScoreLabel();
};

const configureGame = (options = {}) => {
    if (typeof options.showGuide === 'boolean') {
        gameConfig.guideEnabled = options.showGuide;
    }

    if (options.drawMode === 'draw1') {
        gameConfig.drawMode = 'draw1';
        gameConfig.drawCount = 1;
    } else {
        gameConfig.drawMode = 'draw3';
        gameConfig.drawCount = 3;
    }

    if (['standard', 'vegas', 'none'].includes(options.scoring)) {
        gameConfig.scoring = options.scoring;
    } else {
        gameConfig.scoring = 'standard';
    }

    if (typeof options.timedGame === 'boolean') {
        gameConfig.timedGame = options.timedGame;
    }

    if (typeof options.cardBackIndex === 'number') {
        setCardBackIndex(options.cardBackIndex, { silent: true });
    }

    if (!gameConfig.guideEnabled) {
        document.querySelectorAll('.finish-dest, .finish-dest-active').forEach((el) => {
            el.classList.remove('finish-dest', 'finish-dest-active');
        });
    }

    if (dealEl) {
        if (gameConfig.drawCount === 1) {
            dealEl.classList.add('draw-one');
        } else {
            dealEl.classList.remove('draw-one');
        }
    }

    resetScore();
    updateTimerLabel();
};

const dispatchCardBackChange = (index) => {
    document.dispatchEvent(new CustomEvent("solitaire:cardBackChange", { detail: { index } }));
};

const normalizeCardBackIndex = (index) => (
    CARD_BACK_OPTIONS.includes(index) ? index : CARD_BACK_OPTIONS[0]
);

const setCardBackIndex = (index, { silent = false } = {}) => {
    const normalized = normalizeCardBackIndex(index);
    state.cardBack.index = normalized;
    document.body.style.setProperty("--card-back-index", String(normalized));
    if (!silent) {
        dispatchCardBackChange(normalized);
    }
    return normalized;
};

const getCardBackIndex = () => state.cardBack.index ?? CARD_BACK_OPTIONS[0];

const getCardBackOptions = () => CARD_BACK_OPTIONS.slice();

const getCard = index => state.cards[index];

const faceUp = card => {
    state.cards[card].facingUp = true;
    requestAnimationFrame(() => {
        state.cards[card].el.classList.add('card--front');
        state.cards[card].el.classList.remove('card--back');
    });
};

const faceDown = card => {
    state.cards[card].facingUp = false;
    state.cards[card].el.classList.remove('card--front');
    state.cards[card].el.classList.add('card--back');
};

const faceUpLastOnDesk = index => {
    const card = getLastOnDesk(index);
    if (card !== null) {
        if (!state.cards[card].facingUp && gameConfig.scoring === 'standard') {
            applyScoreDelta(5);
        }
        faceUp(card);
    }
};

const appendToCard = (target, card) => {
    state.cards[target].el.appendChild(
        state.cards[card].el
    )
};

const appendToDesk = (desk, card) => {
    state.desk[desk].el.appendChild(
        state.cards[card].el
    )
};

const getLastOnDesk = desk => {
    const l = state.desk[desk].cards.length;
    if (l > 0) {
        return state.desk[desk].cards[l - 1];
    }
    return null;
};

const getLastOnPile = (pile, index) => {
    const l = state[pile][index].cards.length;
    if (l > 0) {
        const card = state[pile][index].cards[l - 1];
        return state.cards[card];
    }
    return {};
};

const getCardLocation = card => {
    for (let i = 0; i < 7; i++) {
        const index = state.desk[i].cards.indexOf(card);
        if (index > -1) {
            return {
                location: 'desk',
                pile: i,
                index: index
            }
        }
    }

    for (let i = 0; i < 4; i++) {
        const index = state.finish[i].cards.indexOf(card);
        if (index > -1) {
            return {
                location: 'finish',
                pile: i,
                index: index
            }
        }
    }

    for (let i of ['deal', 'pile']) {
        const index = state.deal[i].cards.indexOf(card);
        if (index > -1) {
            return {
                location: 'deal',
                pile: i,
                index: index
            }
        }
    }
    // debugger;
    // 'Card not found!';
};

const getSubCards = card => {
    const { location, pile, index } = getCardLocation(card);

    return state[location][pile].cards.filter(
        (elem, i, array) => array.indexOf(elem) > index
    );
};

const getPile = (pile, index) => {
    return state[pile][index];
};

const moveCardTo = (dest, i, card) => {
    const {
        location,
        pile,
        index
    } = getCardLocation(card);

    const moving = state[location][pile].cards.filter(
        (elem, i, array) => array.indexOf(elem) >= index
    );

    // remove from source
    state[location][pile].cards = state[location][pile].cards.filter(
        (elem, i, array) => moving.indexOf(elem) === -1
    );

    // append to destination
    state[dest][i].cards = state[dest][i].cards.concat(moving);

    // console.log(state);
};

const canBePlacedOnCard = (child, parent) => {
    const { type, number } = getCard(child);
    const {
        type: parentType,
        number: parentNumber
    } = getCard(parent);
    return (
        (parentNumber - 1) === number &&
        state.colors[parentType] !== state.colors[type]
    );
};

const placeCardTo = (dest, index, card) => {
    function remove(array, element) {
        const index = array.indexOf(element);

        if (index !== -1) {
            array.splice(index, 1);
        }
    }
    state[dest][index].cards.push(card);
    remove(state.deal.pile.cards, card);
};

function dealCards() {
    let card = 0;
    for (let i = 0; i < 7; i++) {
        for (let j = i; j < 7; j++) {
            const last = getLastOnDesk(j);
            if (last !== null) {
                appendToCard(last, card)
            } else {
                appendToDesk(j, card);
            }

            placeCardTo('desk', j, card);

            if (j === i) {
                faceUp(card);
            }
            card++;
        }
    }
}

function shuffleInPlace(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
}

function resetGame() {
    if (dealEl) {
        dealEl.classList.toggle('draw-one', gameConfig.drawCount === 1);
        dealEl.replaceChildren();
    }
    // clear decks
    for (let i = 0; i < 7; i++) {
        state.desk[i].cards = [];
    }
    for (let i = 0; i < 4; i++) {
        state.finish[i].cards = [];
    }
    state.deal.pile.cards = [];
    state.deal.deal.cards = [];

    // shuffle cards
    shuffleInPlace(state.cards);

    // re-assign indexes
    for (let i = 0, l = state.cards.length; i < l; i++) {
        const card = state.cards[i];
        const { el } = card;

        state.deal.pile.cards.push(i);

        el.onpointerdown = captureMove(i);
        el.onpointerup = releaseMove;
        el.onclick = handleClick(i);

        card.facingUp = false;
        el.classList.remove('card--front');
        el.classList.add('card--back');
        dealPileEl.appendChild(el);
    }

    dealCards();
    resetScore();
    resetTimer();
    if (gameConfig.timedGame) {
        startTimer();
    }
    recordGameStart();
}

const handleClick = index => event => {
    event.stopPropagation();
    const { el, facingUp } = getCard(index);

    if (state.moving.capture) return;
    releaseMove();

    if (facingUp) {
        const { location, pile } = getCardLocation(index);

        if (location === 'deal' && pile === 'deal') {
            const {
                el: lastEl
            } = getLastOnPile('deal', 'deal');
            if (el !== lastEl) return;
        }

        const destinations = getAvailableDestinations(index, true);

        if (destinations.length > 0) {
            const {
                target,
                el: targetEl
            } = destinations[0];

            const {
                dest: destTarget,
                pile: pileTarget,
                card: cardTarget
            } = target;

            recordPlayerAction();
            const originSnapshot = { location, pile };
            moveCardTo(destTarget, pileTarget, cardTarget);
            applyMoveScoring(originSnapshot, target, cardTarget);

            // face up last cards on desk
            if (location === 'desk') {
                faceUpLastOnDesk(pile);
            }
            targetEl.appendChild(el);
            playPlace();
        } else {
            return;
        }
        gameFinish();
    } else {
        // is on deal deck
        const { location, pile } = getCardLocation(index);
        if (location === 'deal' && pile === 'pile') {
            const drawCount = gameConfig.drawCount;
            const max = state.deal.pile.cards.length - 1;
            const min = Math.max(-1, max - drawCount);
            let moved = false;

            for (let i = max; i > min; i--) {
                const card = state.deal.pile.cards[i];
                const { el } = getCard(card);
                faceUp(card);
                moveCardTo('deal', 'deal', card);
                dealEl.appendChild(el);
                el.style.left = '';
                el.style.top = '';
                moved = true;
            }
            if (moved) {
                recordPlayerAction();
                playDeal();
            }
        }
    }
};

function restartDeal() {
    if (state.deal.deal.cards.length === 0) {
        return;
    }
    recordPlayerAction();
    state.deal.pile.cards = state.deal.deal.cards;
    state.deal.deal.cards = [];

    for (const card of state.deal.pile.cards) {
        const { el } = getCard(card);
        faceDown(card);
        deckPileEl.appendChild(el);
    }
}

const computeOverlapArea = (rectA, rectB) => {
    const left = Math.max(rectA.left, rectB.left);
    const right = Math.min(rectA.right, rectB.right);
    const top = Math.max(rectA.top, rectB.top);
    const bottom = Math.min(rectA.bottom, rectB.bottom);
    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);
    return width * height;
};

const applyMoveScoring = (origin, destination, cardIndex) => {
    const scoringMode = gameConfig.scoring;
    if (scoringMode === 'none') {
        return;
    }

    if (destination.dest === 'finish') {
        if (scoringMode === 'vegas') {
            applyScoreDelta(5);
        } else if (scoringMode === 'standard') {
            applyScoreDelta(10);
        }
        return;
    }

    if (scoringMode === 'standard') {
        if (origin.location === 'deal' && origin.pile === 'deal' && destination.dest === 'desk') {
            applyScoreDelta(5);
        } else if (origin.location === 'finish' && destination.dest === 'desk') {
            applyScoreDelta(-15);
        }
    }
};

const findBestDestinationOverlap = () => {
    if (!state.moving.capture || !state.moving.element) {
        return null;
    }
    const movingRect = state.moving.element.getBoundingClientRect();
    const movingArea = movingRect.width * movingRect.height;
    if (!movingArea) {
        return null;
    }
    let best = null;
    let bestRatio = 0;
    for (const destination of state.moving.destinations) {
        const rect = destination.el.getBoundingClientRect();
        const overlapArea = computeOverlapArea(movingRect, rect);
        const ratio = overlapArea / movingArea;
        if (ratio > bestRatio) {
            bestRatio = ratio;
            best = { destination, ratio };
        }
    }
    if (!best) {
        return null;
    }
    return { ...best, ratio: best.ratio };
};

const updateDestinationHighlight = () => {
    const best = findBestDestinationOverlap();
    for (const destination of state.moving.destinations) {
        destination.el.classList.remove('finish-dest-active');
    }
    if (gameConfig.guideEnabled && best && best.ratio >= SNAP_OVERLAP_THRESHOLD) {
        best.destination.el.classList.add('finish-dest-active');
    }
    return best;
};

const resolveDestinationForDrop = (x, y) => {
    const best = findBestDestinationOverlap();
    if (best && best.ratio >= SNAP_OVERLAP_THRESHOLD) {
        return best.destination;
    }
    for (const destination of state.moving.destinations) {
        const rect = destination.el.getBoundingClientRect();
        if (x > rect.left && x < rect.right && y > rect.top && y < rect.bottom) {
            return destination;
        }
    }
    return null;
};

function getPointerPosition(event) {
    return {
        x: event.pageX,
        y: event.pageY
    };
}

const handleMove = event => {
    if (state.moving.capture) {
        const el = state.moving.element;
        const { x, y } = getPointerPosition(event);

        el.style.left = `${x - state.moving.offset.x}px`;
        el.style.top = `${y - state.moving.offset.y}px`;
        state.moving.lastPointerPosition = { x, y };
        updateDestinationHighlight();
    }
};

const startMovingPosition = event => {
    const el = state.moving.element;
    const { x, y } = getPointerPosition(event);
    const { top, left } = el.getBoundingClientRect();
    el.classList.add('card--moving');

    state.moving.pointerId = typeof event.pointerId === 'number' ? event.pointerId : null;
    if (state.moving.pointerId !== null && typeof el.setPointerCapture === 'function') {
        try {
            el.setPointerCapture(state.moving.pointerId);
        } catch (error) {
            // ignore inability to capture pointer
        }
    }

    state.moving.offset = {
        x: x - left,
        y: y - top,
    };

    state.moving.lastPointerPosition = { x, y };

    el.style.left = `${x - state.moving.offset.x}px`;
    el.style.top = `${y - state.moving.offset.y}px`;
};

let moving;
const captureMove = index => event => {
    event.preventDefault();
    event.stopPropagation();
    const { el, facingUp } = getCard(index);
    if (facingUp) {
        const { location, pile } = getCardLocation(index);
        if (location === 'deal' && pile === 'deal') {
            const { el: lastEl } = getLastOnPile('deal', 'deal');
            if (el !== lastEl) {
                return false;
            }
        }
        moving = setTimeout(() => {
            const movingEl = state.cards[index].el;
            state.moving.element = movingEl;
            state.moving.capture = true;
            state.moving.index = index;
            state.moving.card = getCard(index);
            state.moving.origin = getCardLocation(index);
            state.moving.returnParent = movingEl.parentElement;
            state.moving.returnNextSibling = movingEl.nextElementSibling;

            startMovingPosition(event);
            playSelect();

            const destinations = getAvailableDestinations(index);
            state.moving.destinations = destinations;

            for (const dest of destinations) {
                if (gameConfig.guideEnabled) {
                    dest.el.classList.add('finish-dest');
                }
            }

            for (let i = 0, l = destinations.length; i < l; i++) {
                const { top, left, width, height } = destinations[i].el.getBoundingClientRect();
                state.moving.destinations[i].offset = {
                    top: top,
                    left: left,
                    width: width,
                    height: height,
                }
            }

            // console.log(state.moving.destinations);
            updateDestinationHighlight();
        }, 80);
    }
};

const dropCard = (x, y) => {
    const destination = resolveDestinationForDrop(x, y);
    for (const dest of state.moving.destinations) {
        dest.el.classList.remove('finish-dest');
        dest.el.classList.remove('finish-dest-active');
    }

    if (!destination) {
        state.moving.destinations = [];
        return null;
    }

    const {
        dest: destTarget,
        pile: pileTarget,
        card: cardTarget
    } = destination.target;
    recordPlayerAction();
    moveCardTo(destTarget, pileTarget, cardTarget);
    applyMoveScoring(state.moving.origin, destination.target, cardTarget);

    destination.el.appendChild(state.moving.element);

    gameFinish();

    const {
        location: originLocation,
        pile: originPile
    } = state.moving.origin;

    if (originLocation === 'desk') {
        faceUpLastOnDesk(originPile);
    }
    state.moving.destinations = [];
    return destination;
};

let release;
const releaseMove = event => {
    clearTimeout(moving);
    clearTimeout(release);
    if (state.moving.capture) {
        release = setTimeout(() => {
            const position = event ? getPointerPosition(event) : state.moving.lastPointerPosition;
            const x = position?.x ?? 0;
            const y = position?.y ?? 0;
            requestAnimationFrame(() => {
                const movingElement = state.moving.element;
                const destination = dropCard(x, y);

                if (movingElement) {
                    movingElement.classList.remove('card--moving');
                    movingElement.style.left = '';
                    movingElement.style.top = '';
                    if (state.moving.pointerId !== null && typeof movingElement.releasePointerCapture === 'function') {
                        try {
                            movingElement.releasePointerCapture(state.moving.pointerId);
                        } catch (error) {
                            // ignore inability to release capture
                        }
                    }
                    if (!destination) {
                        const parent = state.moving.returnParent;
                        const nextSibling = state.moving.returnNextSibling;
                        if (parent) {
                            parent.insertBefore(movingElement, nextSibling);
                        }
                    }
                }
                playPlace();
                state.moving.element = null;
                state.moving.capture = false;
                state.moving.pointerId = null;
                state.moving.lastPointerPosition = { x: 0, y: 0 };
                state.moving.returnParent = null;
                state.moving.returnNextSibling = null;
                // console.log('release');
            });
        }, 0);
    }
};

const getAvailableDestinations = (index, first = false) => {
    const { type, number } = getCard(index);
    const destinations = [];
    if (number === 1) { // aces
        // finish pile
        for (let i = 0; i < 4; i++) {
            const { cards, el} = getPile('finish', i);
            if (cards.length === 0) {
                destinations.push({
                    el: el,
                    target: {
                        dest: 'finish',
                        pile: i,
                        card: index
                    }
                });

                if (first) return destinations;
            }
        }
    }
    // other cards
    // move to finish pile
    const subCards = getSubCards(index);
    if (!subCards.length > 0) {
        for (let i = 0; i < 4; i++) {
            const l = state.finish[i].cards.length;
            if (l + 1 === number) {
                const {
                    type: lastType
                } = getLastOnPile('finish', i);

                if (lastType === type) {
                    destinations.push({
                        el: state.finish[i].el,
                        target: {
                            dest: 'finish',
                            pile: i,
                            card: index
                        }
                    });
                    if (first) return destinations;
                    break;
                }
            }
        }
    }
    // desk pile
    for (let i = 0; i < 7; i++) {
        const last = getLastOnDesk(i);
        if (last !== null) {
            if (canBePlacedOnCard(index, last)) {
                destinations.push({
                    el: state.cards[last].el,
                    target: {
                        dest: 'desk',
                        pile: i,
                        card: index
                    }
                });
                if (first) return destinations;
            }
        } else { // empty desk, accepts only kings
            if (number === 13) { // kings
                destinations.push({
                    el: state.desk[i].el,
                    target: {
                        dest: 'desk',
                        pile: i,
                        card: index
                    }
                });
                if (first) return destinations;
            }
        }
    }
    return destinations;
};


const gameFinish = () => {
    // game finish check
    for (let i = 3; i >= 0; i--) {
        const l = state.finish[i].cards.length;
        if (l < 13) return;
    }

    win();
};

const spritesheetImage = new Image();
spritesheetImage.decoding = "async";
spritesheetImage.src = spritesheetUrl;

const win = () => {
    recordWin();
    stopTimer();
    const boundingRect = gameEl.getBoundingClientRect();
    const frameEl = gameEl.querySelector('.size-limit') || gameEl;
    const frameRect = frameEl.getBoundingClientRect();
    const offsetLeft = frameRect.left - boundingRect.left;
    const offsetTop = frameRect.top - boundingRect.top;

    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.left = `${offsetLeft}px`;
    canvas.style.top = `${offsetTop}px`;
    canvas.width = frameRect.width;
    canvas.height = frameRect.height;
    gameEl.appendChild(canvas);

    const context = canvas.getContext('2d');
    let card = 52;
    const particles = [];

    const drawCard = (x, y, spriteX, spriteY) => {
        context.drawImage(
            spritesheetImage,
            spriteX,
            spriteY,
            SPRITE_CARD_WIDTH,
            SPRITE_CARD_HEIGHT,
            x,
            y,
            cardMetrics.displayWidth,
            cardMetrics.displayHeight
        );
    };

    const Particle = function (id, x, y, sx, sy) {
        if (sx === 0) sx = 2;
        const spriteX = Math.floor(id / 4) * SPRITE_CARD_WIDTH;
        const spriteY = ( id % 4 ) * SPRITE_CARD_HEIGHT;

        // initial position of the card
        drawCard(x, y, spriteX, spriteY);

        this.update = () => {
            x += sx;
            y += sy;

            // bounce off side walls (respecting the canvas bounds within the grey frame)
            if (x < 0) {
                x = 0;
                sx = -sx * 0.9;
            } else if (x > canvas.width - cardMetrics.displayWidth) {
                x = canvas.width - cardMetrics.displayWidth;
                sx = -sx * 0.9;
            }

            // bounce off top
            if (y < 0) {
                y = 0;
                sy = Math.abs(sy) * 0.9;
            }

            // bounce from floor
            if (y > canvas.height - cardMetrics.displayHeight) {
                y = canvas.height - cardMetrics.displayHeight;
                sy = -sy * 0.85;
            }
            sy += 0.98;

            drawCard(
                Math.floor(x),
                Math.floor(y),
                spriteX,
                spriteY
            );
            return true;
        };
    };

    const throwCard = (x, y) => {
        if (card < 1) return;
        card--;
        const particle = new Particle(
            card,
            x,
            y,
            Math.floor(Math.random() * 6 - 3) * 2,
            -Math.random() * 16
        );

        // const particle = new Particle(card, x, y, 0, 0);
        particles.push(particle);
    };

    let throwInterval = [];
    for (let i = 0; i < 4; i++) {
        const { left, top } = state.finish[i].el.getBoundingClientRect();
        throwInterval[i] = setInterval(function () {
            throwCard(left - frameRect.left, top - frameRect.top);
        }, 1000);
        // throwCard(left - frameRect.left, top - frameRect.top);
    }

    const updateInterval = setInterval(function () {
        let i = 0, l = particles.length;
        while (i < l) {
            particles[i].update() ? i++ : l--;
        }
        // clearInterval(updateInterval)
    }, 1000 / 60);

    function removeAnimation(event) {
        event.preventDefault();
        clearInterval(updateInterval);
        for (let i = 0; i < 4; i++) {
            clearInterval(throwInterval[i]);
        }
        canvas.parentNode.removeChild(canvas);
        document.removeEventListener('click', removeAnimation)
    }
    document.addEventListener('click', removeAnimation, false);
};

function initSolitaire(options = {}) {
    configureGame(options);
    updateCardMetrics();

    const desiredBackIndex = typeof options.cardBackIndex === "number"
        ? options.cardBackIndex
        : state.cardBack.index;

    if (typeof desiredBackIndex === "number") {
        setCardBackIndex(desiredBackIndex, { silent: true });
    } else {
        const randomIndex = CARD_BACK_OPTIONS[Math.floor(Math.random() * CARD_BACK_OPTIONS.length)];
        setCardBackIndex(randomIndex, { silent: true });
    }

    if (state.cards.length === 0) {
        for (let i = 0; i < 4; i++) {
            for (let j = 1; j <= 13; j++) {
                const el = document.createElement('div');
                el.classList.add(
                    'card',
                    `card--${state.types[i]}-${j}`,
                    'card--back'
                );
                const faceCol = j - 1;
                const faceRow = i;
                el.style.setProperty('--face-col', faceCol);
                el.style.setProperty('--face-row', faceRow);

                state.cards.push({
                    el: el,
                    type: state.types[i],
                    number: j,
                    facingUp: false,
                    faceCol,
                    faceRow,
                });
            }
        }
    }

    if (state.finish.length === 0) {
        for (let i = 0; i < 4; i++) {
            const el = document.createElement('div');
            el.classList.add(
                'aces',
                `aces--${i}`
            );
            state.finish.push({
                el: el,
                cards: []
            });
            upperContainerEl.appendChild(el);
        }
    }

    if (state.desk.length === 0) {
        for (let i = 0; i < 7; i++) {
            const el = document.createElement('div');
            el.classList.add(
                'seven',
                `seven--${i}`
            );
            state.desk.push({
                el: el,
                cards: []
            });
            deskContainerEl.appendChild(el);
        }
    }

    dealPileEl.onclick = restartDeal;
    window.onpointermove = handleMove;
    window.onpointerup = releaseMove;

    resetGame();
}

window.addEventListener('resize', () => updateCardMetrics());
window.addEventListener('orientationchange', () => updateCardMetrics());

export {
    initSolitaire,
    resetGame,
    state,
    setCardBackIndex,
    getCardBackIndex,
    getCardBackOptions,
    updateCardMetrics,
    configureGame,
    SPRITE_CARD_WIDTH,
    SPRITE_CARD_HEIGHT,
};
