const SVG_NS = 'http://www.w3.org/2000/svg';

// Pozicii-nacertanie cifier (arabskych)
const DIGIT_SEGMENTS = {
    a: [[0, 0], [1, 0]],
    b: [[1, 0], [1, 1]],
    c: [[1, 1], [1, 2]],
    d: [[0, 2], [1, 2]],
    e: [[0, 1], [0, 2]],
    f: [[0, 0], [0, 1]],
    g: [[0, 1], [1, 1]]
};

const DIGITS = {
    '0': 'abcdef',
    '1': 'bc',
    '2': 'abdeg',
    '3': 'abcdg',
    '4': 'bcfg',
    '5': 'acdfg',
    '6': 'acdefg',
    '7': 'abc',
    '8': 'abcdefg',
    '9': 'abcdfg'
};

const OTHER_SYMBOLS = {
    '+': [[[0, 1], [1, 1]], [[0.5, 0.5], [0.5, 1.5]]],
    '-': [[[0, 1], [1, 1]]],
    '=': [[[0, 0.75], [1, 0.75]], [[0, 1.25], [1, 1.25]]],
    'I': [[[0.5, 0.5], [0.5, 1.5]]],
    'V': [[[0, 0.6], [0.5, 1.466]], [[1, 0.6], [0.5, 1.466]]],
    'X': [[[0.2, 0.6], [0.8, 1.4]], [[0.8, 0.6], [0.2, 1.4]]]
};






async function loadLevel() {
    const heading = document.getElementById('number_of_level');
    const prompt = document.getElementById('level_prompt');
    const categoryLabel = document.getElementById('category_name');
    const category = new URLSearchParams(window.location.search).get('cat');
    const resetButton = document.getElementById('reset_level');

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
        const hintButton = document.getElementById('show_hint');
        const hint = document.getElementById('level_hint');

        hintButton.addEventListener('click', () => {
            hint.hidden = !hint.hidden;
            hintButton.setAttribute('aria-expanded', String(!hint.hidden));    
        });

        resetButton.addEventListener('click', () => {
            hint.hidden = true;
            hintButton.setAttribute('aria-expanded', 'false');

            // Docasne obnovi text rovnice, ak ho zobrazujes v #playground.
            if (level.equation) {
                document.getElementById('playground').textContent = level.equation;
            }
        });

    } catch (error) {
        heading.textContent = 'Úlohu sa nepodarilo načítať.';
        console.error(error);
    }
}

if (document.querySelector('#number_of_level')) {
    loadLevel();
}