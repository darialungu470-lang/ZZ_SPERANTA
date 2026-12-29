const SVG_NS = 'http://www.w3.org/2000/svg';

const DIGIT_SLOTS = {
    // for numbers 0-9
    '0': ['top', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'bottom'],
    '1': ['top-right', 'bottom-right'],
    '2': ['top', 'top-right', 'middle', 'bottom-left', 'bottom'],
    '3': ['top', 'top-right', 'middle', 'bottom-right', 'bottom'],
    '4': ['top-left', 'top-right', 'middle', 'bottom-right'],
    '5': ['top', 'top-left', 'middle', 'bottom-right', 'bottom'],
    '6': ['top', 'top-left', 'middle', 'bottom-left', 'bottom-right', 'bottom'],
    '7': ['top', 'top-right', 'bottom-right'],
    '8': ['top', 'top-left', 'top-right', 'middle', 'bottom-left', 'bottom-right', 'bottom'],
    '9': ['top', 'top-left', 'top-right', 'middle', 'bottom-right', 'bottom']
};

const DIGIT_SLOTS_RIM = {
    'I': ['vert'],
    '_': []
    // 'V', 'X', 'L', 'C' Their implementation can also be added in the future
};

const DIGIT_OPERATORS = {
    '+': ['op-vert', 'op-horiz'],
    '-': ['op-horiz']
    // '×', '÷' Their implementation can also be added in the future
};

const ALL_SLOTS = [
    { name: 'top', short: 'top' },
    { name: 'top-left', short: 'tl' },
    { name: 'top-right', short: 'tr' },
    { name: 'middle', short: 'mid' },
    { name: 'bottom-left', short: 'bl' },
    { name: 'bottom-right', short: 'br' },
    { name: 'bottom', short: 'bot' }
];

const ALL_SLOTS_RIM = [
    { name: 'vert', short: 'vert' }
    // for X, V, L, C - Their implementation can also be added in the future
];

const ALL_SLOTS_OP = [
    { name: 'op-vert', short: 'opvert' },
    { name: 'op-horiz', short: 'ophor' }
    // for ×, ÷ - Their implementation can also be added in the future
];


const printPage = document.getElementById('print_instructions_page');
const rules = document.getElementById('game_rules');
const levelPrompt = document.getElementById('level_prompt');
const printButton = document.getElementById('print_level');
const printPrompt = document.getElementById('print_level_prompt');
const printRules = document.getElementById('print_rules');

const instructionsDialog = document.getElementById('instructions_dialog');
const instructionstButton = document.getElementById('show_instructions');


// Loads a random unplayed level of the chosen category and connects the level buttons
async function loadLevel() {
    const heading = document.getElementById('number_of_level');
    const prompt = document.getElementById('level_prompt');
    const categoryLabel = document.getElementById('category_name');
    const category = new URLSearchParams(window.location.search).get('cat');
    const resetButton = document.getElementById('reset_level');
    const checkButton = document.getElementById('check_level');
    const playground = document.getElementById('playground');
    const hintButton = document.getElementById('show_hint');
    const hint = document.getElementById('level_hint');
    const resultButton = document.getElementById('show_result');
    const result = document.getElementById('level_result');
    const nextLevelButton = document.getElementById('next_level');
    const successDialog = document.getElementById('success_dialog');
    const unsuccessDialog = document.getElementById('unsuccess_dialog');
    const hintDialog = document.getElementById('hint_dialog');
    const instructionsDialog = document.getElementById('instructions_dialog');
    const instructionstButton = document.getElementById('show_instructions');

    const categoryNames = new Map([
        ['arab', 'Arabské číslice'],
        ['rim', 'Rímske číslice'],
        ['logic', 'Logický brainstorm']
        // for new categories - Their implementation can also be added in the future
    ]);

    if (!categoryNames.has(category)) {
        heading.textContent = 'Vyber kategóriu v hlavnom menu.';
        return;
    }

    try {
        const response = await fetch('../data/levels.json');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const levels = await response.json();
        const categoryLevels = levels.filter(level => level.category === category);

        if (categoryLevels.length === 0) {
            heading.textContent = categoryNames.get(category);
            prompt.textContent = 'V tejto kategórii zatiaľ nie sú žiadne úlohy.';
            return;
        }

        const progressKey = `played-levels-${category}`;
        let playedIds = new Set(
            JSON.parse(localStorage.getItem(progressKey) ?? '[]')
        );


        let availableLevels = categoryLevels.filter(
            level => !playedIds.has(level.id)
        );

        if (availableLevels.length === 0) {
            playedIds = new Set();
            availableLevels = categoryLevels;
        }

        const index = Math.floor(Math.random() * availableLevels.length);
        const level = availableLevels[index];


        categoryLabel.textContent = categoryNames.get(category);
        heading.textContent = level.title || 'Rieš úlohu';
        prompt.textContent = level.prompt;
        hint.textContent = level.hint;

        prompt.dataset.equation = level.equation ?? '';

        // Draws the level in its initial state and saves a copy for printing
        function renderCurrentLevel() {
            if (!playground) {
                return;
            }
            if (level.category === 'logic') {
                renderLogicFromJSON(level, playground);
            } 
            else if (level.equation) {
                renderEquation(level.equation);
            }
            savePrintTemplate(level);
        }

        renderCurrentLevel();

        playedIds.add(level.id);
        localStorage.setItem(progressKey, JSON.stringify([...playedIds]));

        if (playground) {
            initDragAndDrop(playground);
            initMobileSensors({
                onTiltLeft: () => showSolution(level, playground),
                onDoubleShake: () => resetCurrentLevel(hint, result, hintButton, renderCurrentLevel)
            });
        }

        hintButton.addEventListener('click', () => {
            if (!hintDialog.open) {
                hintDialog.showModal();
            }
        });

        let isSolutionShown = false;
        resultButton.addEventListener('click', () => {
            if (!isSolutionShown) {
                showSolution(level, playground);
                isSolutionShown = true;
            }
            else {
                resetCurrentLevel(hint, result, hintButton, renderCurrentLevel);
                isSolutionShown = false;
            }
            
        });

        resetButton.addEventListener('click', () => {
            isSolutionShown = false;
            resetCurrentLevel(hint, result, hintButton, renderCurrentLevel);
        });

        checkButton.addEventListener('click', () => {
            const isCorrect = checkSolution(level, playground);
            if (isCorrect) {
                
                if (!successDialog.open) {
                    successDialog.showModal();
                }
            } 
            else {
                if (!unsuccessDialog.open) {
                    unsuccessDialog.showModal();
                }
            }
        });

        nextLevelButton.addEventListener('click', async () => {
            await stopRecording();
            window.location.reload();
        });

        instructionstButton.addEventListener('click', () => {
            if (!instructionsDialog.open) {
                instructionsDialog.showModal();
            }
        });


    } 
    catch (error) {
        heading.textContent = 'Úlohu sa nepodarilo načítať.';
        console.error(error);
    }
}




let printTemplate;
let printSolution = '';

// Saves a copy of the initial layout and the solution text for the printed worksheet
function savePrintTemplate(level) {
    printTemplate = document.getElementById('playground').cloneNode(true);
    printTemplate.removeAttribute('id');
    printTemplate.className = 'print-board';

    const solutions = level.solutions || [];

    if (level.category !== 'logic') {
        printSolution = solutions
            .map(s => s.replace(/_/g, '').replace(/\s+/g, ' ').trim())
            .join(' / ');
        return;
    }

    const svg = printTemplate.querySelector('svg');


    level.initialMatches.forEach(m => {
        addLabel(svg, m.from, m.to, m.id.replace('m', ''));
    });


    const letter = i => String.fromCharCode(65 + i);
    level.emptySlots.forEach((s, i) => addLabel(svg, s.from, s.to, letter(i)));

    const key = (a, b) => [String(a), String(b)].sort().join('|');

    printSolution = solutions.map(solution =>
        solution.moves.map(move => {
            const i = level.emptySlots.findIndex(
                s => key(s.from, s.to) === key(move.from, move.to)
            );
            return `${move.id.replace('m', '')}>${i === -1 ? '?' : letter(i)}`;
        }).join(', ')
    ).join(' / ');
}

// Adds a number or letter label in the middle of a match position in the SVG
function addLabel(svg, from, to, content) {
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', (from[0] + to[0]) / 2 * 55);
    text.setAttribute('y', (from[1] + to[1]) / 2 * 55);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'central');
    text.setAttribute('font-size', '11');
    text.setAttribute('fill', '#555');
    text.setAttribute('stroke', '#fff');
    text.setAttribute('stroke-width', '3');
    text.setAttribute('paint-order', 'stroke');
    text.textContent = content;
    svg.appendChild(text);
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+-=';
const SHIFT = 7;

// Encrypts the text with a Caesar cipher over the ABC alphabet (diacritics are removed)
function encrypt(text) {
    return [...text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()]
        .map(ch => {
            const i = ABC.indexOf(ch);
            return i === -1 ? ch : ABC[(i + SHIFT) % ABC.length];
        })
        .join('');
}

// Fills the worksheet with the task, match outlines and encrypted solution before printing
function preparePrintPage() {
    if (!printTemplate || !levelPrompt || !printPrompt) return;

    printPrompt.textContent = [levelPrompt.textContent, levelPrompt.dataset.equation]
        .filter(Boolean).join('\n').replace(/_/g, '');

    const board = printTemplate.cloneNode(true);
    document.getElementById('print_count').textContent =
        board.querySelectorAll('.slot.filled').length;
    document.getElementById('print_board').replaceChildren(board);

    const svg = board.querySelector('svg');
    if (svg) {
        const match = svg.querySelector('.match-img');
        const [, , vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number);
        const mm = Math.min(44 / match.width.baseVal.value || 0.4, 260 / vw, 130 / vh);
        svg.style.width = `${vw * mm}mm`;
        svg.style.maxWidth = '100%';
        board.style.width = '100%';
    } else {
        const symbols = [...board.children];
        const width = symbols.reduce((sum, el) =>
            sum + (el.matches('.operator') ? 80 : el.matches('.symbol_rim') ? 40 : 100), 0)
            + 25 * (symbols.length - 1) + 40;

        board.style.cssText = '';
        board.style.setProperty('--zoom-portrait', Math.min(2.1, 650 / width));
        board.style.setProperty('--zoom-landscape', Math.min(2.1, 960 / width));
    }

    document.getElementById('print_cipher').textContent = printSolution
        ? `Šifra: ${encrypt(printSolution)}\nKľúč: každý znak posuň o ${SHIFT} miest doľava v rade ${ABC}`
        : '';
}

// Also prepare the worksheet when printing from the browser menu
window.addEventListener('beforeprint', preparePrintPage);


printButton.addEventListener('click', () => {
    preparePrintPage();
    window.print();
});


// Load a level only on the level page
if (document.querySelector('#number_of_level')) {
    loadLevel();
}


// for numbers
// The function retrieves the necessary data from the file, renders the slots, 
// and fills in the required images of matches depending on the type of task
// some numbers or operators are processed separately
function renderEquation(equation) {
    const playground = document.getElementById('playground');
    if (!playground) {
        return;
    }

    playground.innerHTML = '';
    let digitCounter = 0;

    for (const char of equation) {
        if (char === ' ') {
            continue;
        }

        if (DIGIT_SLOTS[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;
            symbolDiv.dataset.type = 'arab';

            const activeSlots = DIGIT_SLOTS[char];

            ALL_SLOTS.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);
                if (isFilled) {
                    slotDiv.classList.add('slot', slot.name, 'filled');
                } 
                else {
                    slotDiv.classList.add('slot', slot.name, 'empty');
                }
                slotDiv.dataset.id = `d${digitCounter}-${slot.short}`;
                slotDiv.dataset.slotName = slot.name;
                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (DIGIT_SLOTS_RIM[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol symbol_rim';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;
            symbolDiv.dataset.type = 'rim';

            const activeSlots = DIGIT_SLOTS_RIM[char];

            ALL_SLOTS_RIM.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);
                if (isFilled) {
                    slotDiv.classList.add('slot', slot.name, 'filled');
                } 
                else {
                    slotDiv.classList.add('slot', slot.name, 'empty');
                }
                slotDiv.dataset.id = `d${digitCounter}-${slot.short}`;
                slotDiv.dataset.slotName = slot.name;
                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (char === 'V') {
            const opDiv = document.createElement('div');
            opDiv.className = 'symbol_rim';
            opDiv.dataset.operator = char;
            opDiv.innerHTML = `
                <div class="slot left-midle filled ten_five" data-id="left-five"></div>
                <div class="slot right-midle filled ten_five" data-id="right-five"></div>
            `;
            playground.appendChild(opDiv);
        }
        else if (char === 'X') {
            const opDiv = document.createElement('div');
            opDiv.className = 'symbol_rim';
            opDiv.dataset.operator = char;
            opDiv.innerHTML = `
                <div class="slot right-left filled ten_five" data-id="left-ten"></div>
                <div class="slot left-right filled ten_five" data-id="right-ten"></div>
            `;
            playground.appendChild(opDiv);
        }
        else if (DIGIT_OPERATORS[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol operator';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;
            symbolDiv.dataset.type = 'op';

            const activeSlots = DIGIT_OPERATORS[char];

            ALL_SLOTS_OP.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);
                if (isFilled) {
                    slotDiv.classList.add('slot', slot.name, 'filled', 'op');
                } 
                else {
                    slotDiv.classList.add('slot', slot.name, 'empty', 'op');
                }
                slotDiv.dataset.id = `d${digitCounter}-${slot.short}`;
                slotDiv.dataset.slotName = slot.name;
                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (char === '=') {
            const opDiv = document.createElement('div');
            opDiv.className = 'symbol operator';
            opDiv.dataset.operator = char;
            opDiv.innerHTML = `
                <div class="slot op-top filled rov" data-id="op-top"></div>
                <div class="slot op-bottom filled rov" data-id="op-bottom"></div>
            `;
            playground.appendChild(opDiv);
        }
    }
    fitEquation(playground);
}



// for SVG
// The function extracts the necessary data from the file, renders the slots, 
// and fills them with the required images of matches at the appropriate angle
function renderLogicFromJSON(level, playground) {
    playground.innerHTML = '';

    if (!level || !Array.isArray(level.initialMatches)) {
        console.error('V úrovni chýba pole initialMatches:', level);
        return;
    }

    const scale = 55;
    const padding = 40;

    const allSlots = [
        ...level.initialMatches.map(m => ({ ...m, filled: true })),
        ...(level.emptySlots || []).map((s, i) => ({
            id: `empty-${i}`,
            from: s.from,
            to: s.to,
            filled: false
        }))
    ];

    const xs = allSlots.flatMap(s => [s.from[0], s.to[0]]);
    const ys = allSlots.flatMap(s => [s.from[1], s.to[1]]);
    const minX = Math.min(...xs) * scale - padding;
    const maxX = Math.max(...xs) * scale + padding;
    const minY = Math.min(...ys) * scale - padding;
    const maxY = Math.max(...ys) * scale + padding;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `${minX} ${minY} ${maxX - minX} ${maxY - minY}`);
    svg.classList.add('logic-svg');

    allSlots.forEach(slot => {
        const x1 = slot.from[0] * scale;
        const y1 = slot.from[1] * scale;
        const x2 = slot.to[0] * scale;
        const y2 = slot.to[1] * scale;

        const length = Math.hypot(x2 - x1, y2 - y1);
        const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;

        const g = document.createElementNS(SVG_NS, 'g');
        if (slot.filled) {
            g.classList.add('slot', 'logic-slot', 'filled');
        } 
        else {
            g.classList.add('slot', 'logic-slot', 'empty');
        }
        g.dataset.matchId = slot.id;
        g.dataset.from = slot.from.join(',');
        g.dataset.to = slot.to.join(',');
        g.setAttribute('transform', `translate(${x1}, ${y1}) rotate(${angle})`);

        const hitArea = document.createElementNS(SVG_NS, 'rect');
        hitArea.setAttribute('x', 0);
        hitArea.setAttribute('y', -16);
        hitArea.setAttribute('width', length);
        hitArea.setAttribute('height', 32);
        hitArea.setAttribute('fill', 'transparent');
        g.appendChild(hitArea);

        const placeholder = document.createElementNS(SVG_NS, 'rect');
        placeholder.classList.add('slot-placeholder');
        placeholder.setAttribute('x', 2);
        placeholder.setAttribute('y', -5);
        placeholder.setAttribute('width', length - 4);
        placeholder.setAttribute('height', 10);
        placeholder.setAttribute('rx', 3);
        g.appendChild(placeholder);

        const img = document.createElementNS(SVG_NS, 'image');
        img.classList.add('match-img');
        img.setAttribute('href', '../images/sspicka.png');
        img.setAttribute('x', 0);
        img.setAttribute('y', -10);
        img.setAttribute('width', length);
        img.setAttribute('height', 20);
        img.setAttribute('preserveAspectRatio', 'none');
        g.appendChild(img);

        svg.appendChild(g);
    });

    playground.appendChild(svg);
}





// Implementing the dragging of matches on a phone and a computer consists of 3 stages - 
// lift the match, show the options, and pull it to a new location or return it
function initDragAndDrop(playground) {
    let sourceSlot = null;
    let ghost = null;
    let hoveredSlot = null;

    function getEmptySlotAt(clientX, clientY) {
        const el = document.elementFromPoint(clientX, clientY);
        if (el) {
            return el.closest('.slot.empty');
        }
        return null;
    }

    playground.addEventListener('pointerdown', (e) => {
        const slot = e.target.closest('.slot.filled');
        if (!slot) {
            return;
        }

        if (slot.classList.contains('ten_five') || slot.classList.contains('rov')) {
            return;
        }

        e.preventDefault();
        document.querySelectorAll('.drag-match-ghost').forEach(el => el.remove());
        sourceSlot = slot;
        sourceSlot.classList.add('dragging-source');
        playground.classList.add('dragging-active');

        ghost = document.createElement('div');
        ghost.className = 'drag-match-ghost';
        ghost.style.left = `${e.pageX}px`;;
        ghost.style.top = `${e.pageY}px`;
        document.body.appendChild(ghost);
    });

    document.addEventListener('pointermove', (e) => {
        if (!sourceSlot || !ghost) {
            return;
        }

        e.preventDefault();
        ghost.style.left = `${e.pageX}px`;
        ghost.style.top = `${e.pageY}px`;

        const target = getEmptySlotAt(e.clientX, e.clientY);
        if (hoveredSlot && hoveredSlot !== target) {
            hoveredSlot.classList.remove('hovered');
        }
        if (target) {
            target.classList.add('hovered');
        }
        hoveredSlot = target;
    });

    function endDrag() {
        if (!sourceSlot) {
            return;
        }

        if (hoveredSlot) {
            sourceSlot.classList.remove('filled');
            sourceSlot.classList.add('empty');
            hoveredSlot.classList.remove('empty', 'hovered');
            hoveredSlot.classList.add('filled');
            hoveredSlot = null;
        }

        sourceSlot.classList.remove('dragging-source');
        playground.classList.remove('dragging-active');

        if (ghost) {
            ghost.remove();
            ghost = null;
        }
        sourceSlot = null;
    }

    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
}




// Checking the result - converting back to numbers for Arabic and Roman numerals, 
// comparing by coordinates for logical tasks
function checkSolution(level, playground) {
    if (level.category === 'logic') {
        const filledSlots = [...playground.querySelectorAll('.logic-slot.filled')];
        const currentCoords = filledSlots.map(s => `${s.dataset.from}->${s.dataset.to}`).sort();

        return level.solutions.some(sol => {
            const movedIds = new Set(sol.moves.map(m => m.id));
            const expectedCoords = [
                ...level.initialMatches
                    .filter(m => !movedIds.has(m.id))
                    .map(m => `${m.from.join(',')}->${m.to.join(',')}`),
                ...sol.moves.map(m => `${m.from.join(',')}->${m.to.join(',')}`)
            ].sort();

            return currentCoords.length === expectedCoords.length &&
                   currentCoords.every((val, i) => val === expectedCoords[i]);
        });
    }

    const symbols = [...playground.children];
    let currentEq = '';

    for (const sym of symbols) {
        if (sym.dataset.operator) {
            currentEq += sym.dataset.operator;
            continue;
        }

        const active = [...sym.querySelectorAll('.slot.filled')]
            .map(s => s.dataset.slotName)
            .sort()
            .join(',');

        if (sym.dataset.type === 'arab') {
            const found = Object.entries(DIGIT_SLOTS).find(([, arr]) => [...arr].sort().join(',') === active);
            if (!found) {
                return false;
            }
            currentEq += found[0];
        } 
        else if (sym.dataset.type === 'rim') {
            const found = Object.entries(DIGIT_SLOTS_RIM).find(([, arr]) => [...arr].sort().join(',') === active);
            if (!found) {
                return false;
            }
            currentEq += found[0];
        } 
        else if (sym.dataset.type === 'op') {
            const found = Object.entries(DIGIT_OPERATORS).find(([, arr]) => [...arr].sort().join(',') === active);
            if (!found) {
                return false;
            }
            currentEq += found[0];
        }
    }

    const normalizedCurrent = currentEq.replace(/\s+/g, '');
    return level.solutions.some(sol => sol.replace(/\s+/g, '') === normalizedCurrent);
}



// Displaying the result - filling in empty correct cells
function showSolution(level, playground) {
    if (!playground || !level.solutions || level.solutions.length === 0) {
        return;
    }

    if (level.category === 'logic') {
        const sol = level.solutions[0];
        const movedIds = new Set(sol.moves.map(m => m.id));

        const initialCoords = new Set(
            level.initialMatches.map(m => `${m.from.join(',')}->${m.to.join(',')}`)
        );
        const targetCoords = new Set([
            ...level.initialMatches
                .filter(m => !movedIds.has(m.id))
                .map(m => `${m.from.join(',')}->${m.to.join(',')}`),
            ...sol.moves.map(m => `${m.from.join(',')}->${m.to.join(',')}`)
        ]);

        playground.querySelectorAll('.logic-slot').forEach(slot => {
            const key = `${slot.dataset.from}->${slot.dataset.to}`;
            const wasFilled = initialCoords.has(key);
            const shouldFill = targetCoords.has(key);

            slot.classList.toggle('filled', shouldFill);
            slot.classList.toggle('empty', !shouldFill);

            slot.classList.remove('solution-added', 'solution-removed');
            if (!wasFilled && shouldFill) {
                slot.classList.add('solution-added');
            } else if (wasFilled && !shouldFill) {
                slot.classList.add('solution-removed');
            }
        });
    }
    else {
        const wasFilledIds = new Set(
            [...playground.querySelectorAll('.slot.filled')].map(s => s.dataset.id)
        );

        renderEquation(level.solutions[0]);

        playground.querySelectorAll('.slot').forEach(slot => {
            const id = slot.dataset.id;
            if (!id || slot.classList.contains('ten_five') || slot.classList.contains('rov')) {
                return;
            }
            const wasFilled = wasFilledIds.has(id);
            const isFilled = slot.classList.contains('filled');

            if (!wasFilled && isFilled) {
                slot.classList.add('solution-added');
            } else if (wasFilled && !isFilled) {
                slot.classList.add('solution-removed');
            }
        });
    }
}

// Scales a long equation down so that it fits the width of the game board
function fitEquation(playground) {
    const board = playground.closest('.level-board');
    if (!board) return;

    playground.style.transform = '';
    playground.style.transformOrigin = '';
    board.style.minHeight = '';

    if (playground.querySelector('.logic-svg')) return;

    const availableWidth = board.clientWidth - 32;
    const contentWidth = playground.scrollWidth;

    if (contentWidth > availableWidth) {
        const scale = availableWidth / contentWidth;
        playground.style.transform = `scale(${scale})`;
        playground.style.transformOrigin = 'center center';
    }
}

// Fits the equation again when the window size changes
window.addEventListener('resize', () => {
    const playground = document.getElementById('playground');
    if (playground) {
        fitEquation(playground);
    }
});



// reset
function resetCurrentLevel(hint, result, hintButton, renderCurrentLevel) {
    // hint.hidden = true;
    // result.hidden = true;
    // hintButton.setAttribute('aria-expanded', 'false');
    renderCurrentLevel();
}



// Includes sensors for the phone — tilt to the left and shaking 
//  + solution to the problem with iOS
function initMobileSensors({ onTiltLeft, onDoubleShake }) {
    let lastTiltTime = 0;
    let lastShakeTime = 0;
    let shakeTimes = [];
    let listenersStarted = false;

    // Detects a tilt to the left, at most once every 2 seconds
    function handleOrientation(event) {
        if (event.gamma !== null && event.gamma < -60) {
            const now = Date.now();
            if (now - lastTiltTime > 2000) {
                lastTiltTime = now;
                onTiltLeft();
            }
        }
    }

    // Detects two shakes within 1.2 seconds
    function handleMotion(event) {
        const acc = event.accelerationIncludingGravity;
        if (!acc || acc.x === null) {
            return;
        }

        const totalAcc = Math.hypot(acc.x, acc.y, acc.z);
        const SHAKE_THRESHOLD = 18;
        const now = Date.now();

        if (totalAcc > SHAKE_THRESHOLD && now - lastShakeTime > 250) {
            lastShakeTime = now;
            shakeTimes.push(now);
            shakeTimes = shakeTimes.filter(t => now - t < 1200);

            if (shakeTimes.length >= 2) {
                shakeTimes = [];
                onDoubleShake();
            }
        }
    }

    const btn = document.getElementById('enable_sensors');
    if (!btn) return;

    // Turns the sensor listeners on or off and updates the button style
    function setActive(active) {
        listenersStarted = active;
        const method = active ? 'addEventListener' : 'removeEventListener';
        window[method]('deviceorientation', handleOrientation);
        window[method]('devicemotion', handleMotion);

        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    }

    // Asks for sensor permission where required (iOS); returns true if allowed
    async function requestAccess() {
        const requests = [window.DeviceOrientationEvent, window.DeviceMotionEvent]
            .filter(type => typeof type?.requestPermission === 'function')
            .map(type => type.requestPermission());

        const states = await Promise.all(requests);
        return states.every(state => state === 'granted');
    }

    // Show the button only on touch devices
    btn.hidden = !matchMedia('(pointer: coarse)').matches;

    // Toggle the sensors on each click
    btn.addEventListener('click', async () => {
        if (listenersStarted) {
            setActive(false);
            return;
        }

        try {
            if (await requestAccess()) {
                setActive(true);
            }
        } catch (err) {
            console.error('Chyba prístupu snímača:', err);
        }
    });
}



// Touch devices: a long press on a button shows its tooltip instead of clicking it
if (matchMedia('(hover: none), (pointer: coarse)').matches) {
    document.querySelectorAll('.tooltip-container').forEach(box => {
        const tip = box.querySelector('.tooltip-text');
        let pressTimer;
        let hideTimer;
        let longPressed = false;

        // Cancels the long press if the finger is lifted or moved away
        const cancel = () => clearTimeout(pressTimer);

        // Starts the long-press timer, then shows the tooltip within the screen edges
        box.addEventListener('pointerdown', () => {
            longPressed = false;
            pressTimer = setTimeout(() => {
                longPressed = true;
                clearTimeout(hideTimer);
                box.classList.add('show-tip');

                tip.style.setProperty('--shift', '0px');
                const r = tip.getBoundingClientRect();
                const max = document.documentElement.clientWidth - 8;
                const shift = r.left < 8 ? 8 - r.left : r.right > max ? max - r.right : 0;
                tip.style.setProperty('--shift', `${shift}px`);

                hideTimer = setTimeout(() => box.classList.remove('show-tip'), 1800);
            }, 500);
        });

        ['pointerup', 'pointercancel', 'pointerleave']
            .forEach(type => box.addEventListener(type, cancel));

        // Blocks the button click that follows a long press
        box.addEventListener('click', e => {
            if (!longPressed) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            longPressed = false;
        }, true);

        // Disables the system context menu on long press
        box.addEventListener('contextmenu', e => e.preventDefault());
    });
}


