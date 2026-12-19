const SVG_NS = 'http://www.w3.org/2000/svg';

// Pozicii-nacertanie cifier (arabskych)

const DIGIT_SLOTS = {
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
    'I': ['vert'], // 1
    'V': ['left-midle', 'right-midle'], // 5
    'X': ['right-left', 'left-right'], // 10
}

const DIGIT_OPERATORS = {
    '+': ['op-vert', 'op-horiz'],
    '-': ['op-horiz']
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
    { name: 'vert', short: 'vert' },
    { name: 'left-midle', short: 'lm' },
    { name: 'right-midle', short: 'rm' },
    { name: 'right-left', short: 'rl' },
    { name: 'left-right', short: 'lr' }
]

const ALL_SLOTS_OP = [
    { name: 'op-vert', short: 'opvert'},
    { name: 'op-horiz', short: 'ophor'}
];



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

    const categoryNames = new Map([
        ['arab', 'Arabské číslice'],
        ['rim', 'Rímske číslice'],
        ['logic', 'Logický brainstorm']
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

        const index = Math.floor(Math.random() * categoryLevels.length);
        const level = categoryLevels[index];

        categoryLabel.textContent = categoryNames.get(category);
        heading.textContent = `Rieš úlohu`;
        prompt.textContent = level.prompt;
        hint.textContent = level.hint;
        

        if (level.equation && playground) {
            renderEquation(level.equation);
            initDragAndDrop(playground);
        }

        hintButton.addEventListener('click', () => {
            hint.hidden = !hint.hidden;
            hintButton.setAttribute('aria-expanded', String(!hint.hidden));    
        });

        resetButton.addEventListener('click', () => {
            hint.hidden = true;
            hintButton.setAttribute('aria-expanded', 'false');

            // Docasne obnovi text rovnice, ak ho zobrazujes v #playground.
            if (level.equation) {
                renderEquation(level.equation);
            }
        });

        checkButton.addEventListener('click', () => {
            // Overi ulohu   
        });

    } catch (error) {
        heading.textContent = 'Úlohu sa nepodarilo načítať.';
        console.error(error);
    }
}

if (document.querySelector('#number_of_level')) {
    loadLevel();
}


function renderEquation(equation) {
    const playground = document.getElementById('playground');
    if (!playground) return;

    playground.innerHTML = '';
    let digitCounter = 0;

    for (const char of equation) {
        if (char === ' ') continue;

        if (DIGIT_SLOTS[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;

            const activeSlots = DIGIT_SLOTS[char];

            ALL_SLOTS.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);

                slotDiv.className = `slot ${slot.name} ${isFilled ? 'filled' : 'empty'}`;
                slotDiv.dataset.id = `d${digitCounter}-${slot.short}`;

                if (isFilled) {
                    slotDiv.setAttribute('draggable', 'true');
                }

                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (DIGIT_SLOTS_RIM[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;

            const activeSlots = DIGIT_SLOTS_RIM[char];

            ALL_SLOTS_RIM.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);

                slotDiv.className = `slot ${slot.name} ${isFilled ? 'filled' : 'empty'}`;
                slotDiv.dataset.id = `d${digitCounter}-${slot.short}`;

                if (isFilled) {
                    slotDiv.setAttribute('draggable', 'true');
                }

                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (DIGIT_OPERATORS[char]) {
            digitCounter++;
            const symbolDiv = document.createElement('div');
            symbolDiv.className = 'symbol';
            symbolDiv.dataset.symbol = `digit${digitCounter}`;

            const activeSlots = DIGIT_OPERATORS[char];

            ALL_SLOTS_OP.forEach(slot => {
                const slotDiv = document.createElement('div');
                const isFilled = activeSlots.includes(slot.name);

                slotDiv.className = `slot ${slot.name} ${isFilled ? 'filled' : 'empty'} op`;
                slotDiv.dataset.id = `d${digitCounter}-${slot.short} op`;

                if (isFilled) {
                    slotDiv.setAttribute('draggable', 'true');
                }

                symbolDiv.appendChild(slotDiv);
            });

            playground.appendChild(symbolDiv);
        }
        else if (['='].includes(char)) {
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
}

function initDragAndDrop(playground) {
    let sourceSlot = null;

    const dragMatchImg = new Image();
    dragMatchImg.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='16' viewBox='0 0 100 20'><rect x='2' y='6' width='78' height='8' rx='2' fill='%23e0a96d'/><ellipse cx='86' cy='10' rx='12' ry='7' fill='%23c1121f'/></svg>";

    playground.addEventListener('dragstart', (e) => {
        const slot = e.target.closest('.slot');
        if (!slot || !slot.classList.contains('filled') || !slot.hasAttribute('draggable')) {
            e.preventDefault();
            return;
        }

        sourceSlot = slot;
        e.dataTransfer.setDragImage(dragMatchImg, 40, 8);
        setTimeout(() => playground.classList.add('dragging-active'), 0);
    });

    playground.addEventListener('dragend', () => {
        playground.classList.remove('dragging-active');
        playground.querySelectorAll('.slot.hovered').forEach(s => s.classList.remove('hovered'));
        sourceSlot = null;
    });

    playground.addEventListener('dragover', (e) => {
        const slot = e.target.closest('.slot');
        if (slot && slot.classList.contains('empty')) {
            e.preventDefault();
            slot.classList.add('hovered');
        }
    });

    playground.addEventListener('dragleave', (e) => {
        const slot = e.target.closest('.slot');
        if (slot) {
            slot.classList.remove('hovered');
        }
    });

    playground.addEventListener('drop', (e) => {
        const slot = e.target.closest('.slot');
        if (slot && slot.classList.contains('empty') && sourceSlot) {
            e.preventDefault();

            sourceSlot.classList.remove('filled');
            sourceSlot.classList.add('empty');
            sourceSlot.removeAttribute('draggable');

            slot.classList.remove('empty', 'hovered');
            slot.classList.add('filled');
            slot.setAttribute('draggable', 'true');
        }
    });
}