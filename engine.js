/**
 * CHICKENVERSE ENGINE v2.0
 * Logic ported from Count Your Chickens & GridAid UI
 */

// --- CORE TRANSFORMATIONS (From original engine.js) ---

function S2M(stringa) {
    let side = Math.sqrt(stringa.length);
    let matrix = [];
    for (let i = 0; i < side; i++) {
        let row = [];
        for (let j = 0; j < side; j++) {
            row.push(Number(stringa[i * side + j]));
        }
        matrix.push(row);
    }
    return matrix;
}

function M2S(matrix) {
    return matrix.map(row => row.join('')).join('');
}

function r90(matrix) {
    let n = matrix.length;
    let res = [];
    for (let i = 0; i < n; i++) {
        res[i] = [];
        for (let j = 0; j < n; j++) {
            res[i][j] = matrix[n - j - 1][i];
        }
    }
    return res;
}
function r180(matrix) { return r90(r90(matrix)); }
function r270(matrix) { return r90(r90(r90(matrix))); }

function mY(matrix) { return matrix.map(row => row.slice().reverse()); }
function mX(matrix) { return matrix.slice().reverse(); }
function d1(matrix) { return mY(r90(matrix)); } // Main diag
function d2(matrix) { return mY(r270(matrix)); } // Secondary diag

function ne(matrix) {
    return matrix.map(row => row.map(cell => cell === 0 ? 1 : 0));
}

// Shifting (for Node manipulation)
function ph(matrix) { // Shift Right
    const res = [];
    for(let i=0; i<4; i++) {
        res[i] = [];
        for(let j=0; j<4; j++) res[i][(j+1)%4] = matrix[i][j];
    }
    return res;
}
function nh(matrix) { // Shift Left
    const res = [];
    for(let i=0; i<4; i++) {
        res[i] = [];
        for(let j=0; j<4; j++) res[i][(j-1+4)%4] = matrix[i][j];
    }
    return res;
}
function pv(matrix) { // Shift Up
    const res = [];
    for(let i=0; i<4; i++) res[(i+1)%4] = [...matrix[i]];
    return res;
}
function nv(matrix) { // Shift Down
    const res = [];
    for(let i=0; i<4; i++) res[(i-1+4)%4] = [...matrix[i]];
    return res;
}

// Concatenation
function concH(...matrices) {
    let result = [];
    let rows = matrices[0].length;
    for (let i = 0; i < rows; i++) {
        let row = [];
        for (let m = 0; m < matrices.length; m++) row = row.concat(matrices[m][i]);
        result.push(row);
    }
    return result;
}
function concV(...matrices) {
    let result = [];
    for (let m = 0; m < matrices.length; m++) {
        for (let i = 0; i < matrices[m].length; i++) result.push(matrices[m][i]);
    }
    return result;
}

// --- CANON DEFINITIONS ---
// Mapping names and transformation arrays exactly as requested
const canons = {
    '0': { name: 'repetition', data: ['n','n','n','n'], fn: (m) => { let a = concH(m,m); return concV(a,a); } },
    '1': { name: 'neg. repetition', data: ['ne','ne','ne','ne'], fn: (m) => { let a = concH(ne(m),ne(m)); return concV(a,a); } },
    '2': { name: 'alt. repetition', data: ['n','ne','ne','n'], fn: (m) => { let a = concH(m, ne(m)); let b = concH(ne(m), m); return concV(a,b); } },
    '3': { name: 'horiz. mirror', data: ['n','n','mX','mX'], fn: (m) => { let a = concH(m,m); let b = concH(mX(m), mX(m)); return concV(a,b); } },
    '4': { name: 'vert. mirror', data: ['n','mY','n','mY'], fn: (m) => { let a = concH(m, mY(m)); return concV(a,a); } }, // Note: c4 logic in original engine seemed to reuse 'b=concH(m,mY)' which is same as a. 
    '5': { name: 'diag. mirror', data: ['n','d2','d2','n'], fn: (m) => { let a = concH(m, d2(m)); let b = concH(d2(m), m); return concV(a,b); } },
    '6': { name: 'alt. hor. mirror', data: ['ne','ne','mX','mX'], fn: (m) => { let a = concH(m, m); let b = concH(ne(mX(m)), ne(mX(m))); return concV(a,b); } }, // Based on c6 logic
    '7': { name: 'alt. ver. mirror', data: ['n','ne(mY)','n','ne(mY)'], fn: (m) => { let a = concH(m, ne(mY(m))); let b = concH(m, ne(mY(m))); return concV(a,b); } },
    '8': { name: 'alt. diag. mirror', data: ['n','ne(d2)','ne(d2)','n'], fn: (m) => { let a = concH(m, ne(d2(m))); let b = concH(ne(d2(m)), m); return concV(a,b); } },
    '9': { name: 'double mirror', data: ['n','mY','mX','r180'], fn: (m) => { let a = concH(m, mY(m)); let b = concH(mX(m), r180(m)); return concV(a,b); } },
    '10': { name: 'alt. orthogonal', data: ['n','ne(mY)','ne(mX)','r180'], fn: (m) => { let a = concH(m, ne(mY(m))); let b = concH(ne(mX(m)), r180(m)); return concV(a,b); } },
    '11': { name: 'rotation', data: ['n','r90','r270','r180'], fn: (m) => { let a = concH(m, r90(m)); let b = concH(r270(m), r180(m)); return concV(a,b); } },
    '12': { name: 'alt. skip. rot.', data: ['ne','ne(r90)','ne(r270)','ne(r180)'], fn: (m) => { let a = concH(ne(m), ne(r270(m))); let b = concH(ne(r90(m)), ne(r180(m))); return concV(a,b); } }
};

// --- APP STATE ---

// --- APP STATE ---
const MAX_HISTORY = 10;
let historyStack = [];
let historyIndex = -1;
let isHistoryNavigating = false; // Flag per evitare loop infiniti

let state = {
    seed: 20338,
    activeCanons: ['0', '0', '0'],
    zoom: 1.0,
    pan: { x: 0, y: 0 },
    isDragging: false,
    lastMouse: { x:0, y:0 }
};

// --- INITIALIZATION ---
$(document).ready(function() {
    
    initFromURL();
    //renderSidebar();
    //hatch();
    
    // Sidebar Toggles
    $('.accordion-header').on('click', function(e) {
        if ($(this).hasClass('conrandom')){
            var exception = $(this).find('.randomizer');
            if(exception.is(':hover')) {return;}    
            $(this).parent().toggleClass('open');
        } else {
            $(this).parent().toggleClass('open');
        }
    });

    // Dark Mode
    $('#theme-switch').on('click', function() {
        const body = $('body');
        const isDark = body.attr('data-theme') === 'dark';
        body.attr('data-theme', isDark ? 'light' : 'dark');
    });

    // Randomize Global
    $('#demtitle').on('click', randomizeAll);
    $('#randonodo').on('click', randomizeNodo);
    $('#randocanon').on('click', randomizeCanon);

    // Add Canon Button
    $('#add-canon-btn').on('click', function() {
        state.activeCanons.push('0');
        renderSidebar();
        hatch();
        pushHistory();
    });

    // Pan & Zoom Events
    const viewport = document.getElementById('viewport');
    viewport.addEventListener('mousedown', e => { state.isDragging = true; state.lastMouse = {x: e.clientX, y: e.clientY}; viewport.style.cursor='grabbing'; });
    window.addEventListener('mouseup', () => { state.isDragging = false; viewport.style.cursor='grab'; });
    viewport.addEventListener('mousemove', e => {
        if(!state.isDragging) return;
        const dx = e.clientX - state.lastMouse.x;
        const dy = e.clientY - state.lastMouse.y;
        state.pan.x += dx;
        state.pan.y += dy;
        state.lastMouse = {x: e.clientX, y: e.clientY};
        applyTransformStyle();
    });
    viewport.addEventListener('wheel', e => {
        e.preventDefault();
        adjustZoom(e.deltaY * -0.001);
    });
});

// --- CORE FUNCTIONS ---

function intToBinArray(n) {
    return n.toString(2).padStart(16, '0').split('').map(Number);
}

function binArrayToInt(arr) {
    return parseInt(arr.join(''), 2);
}

// The main render loop
function hatch() {
    // 1. Start from Seed
    let currentMatrix = S2M(intToBinArray(state.seed).join(''));

    // 2. Apply Canons sequentially
    state.activeCanons.forEach(cKey => {
        if(canons[cKey]) {
            currentMatrix = canons[cKey].fn(currentMatrix);
        }
    });

    // 3. Convert to String
    const text = M2S(currentMatrix);
    
    // 4. Format for display (add newlines)
    const side = Math.sqrt(text.length);
    let output = "";
    for(let i=0; i<side; i++) {
        output += text.substr(i*side, side) + "\n";
    }

    // 5. Update DOM
    const coop = $('#chicken-coop');
    coop.text(output);

    // 6. Auto-Scale Font
    // Base logic: 100cqi divided by cells. 
    // Original logic used font-size approx 100/count cqi.
    // We double font size for removed canons, halve for added.
    // Let's set a base relative to 3 canons (default).
    // 3 canons = 4 (base) * 2 * 2 * 2 = 32 side.
    // Let's define base font for 1 canon (8x8) as ~40px.
    // 2 canons (16x16) = 20px.
    // 3 canons (32x32) = 10px.
    
    // Formula: baseSize / (2 ^ activeCanons.length)
    // Adjust baseSize manually to fit your preference.
    const baseFontSize = 160; // Arbitrary large number
    const calculatedSize = baseFontSize / Math.pow(2, state.activeCanons.length);
    
    coop.css({
        'font-size': calculatedSize + 'px',
        'line-height': calculatedSize + 'px' // Square proportions
    });

    applyTransformStyle();
}

// --- UI RENDERING ---

function renderSidebar() {
    // Node Grid
    const arr = intToBinArray(state.seed);
    const grid = $('#node-grid');
    grid.empty();
    arr.forEach((val, idx) => {
        const cell = $('<div class="cell">').text(val);
        cell.on('click', () => {
            arr[idx] = val === 0 ? 1 : 0;
            state.seed = binArrayToInt(arr);
            renderSidebar();
            hatch();
        });
        grid.append(cell);
    });

    // Inputs
    $('#chicken-input').val(state.seed).off('change').on('change', function() {
        let val = parseInt($(this).val());
        if (val < 0) val = 0; 
        if (val > 65535) val = 65535;
        state.seed = val;
        renderSidebar();
        hatch();
    });

    // Binary Strip (Aligned columns)
    const strip = $('#binary-strip');
    strip.empty();
    arr.forEach(val => {
        const col = $('<div class="bit-col">');
        col.append($('<span class="bit-val">').text(val));
        // The visual square below
        col.append($('<span class="bit-viz">').text(val)); 
        strip.append(col);
    });

    // Canons List
    const list = $('#canon-list');
    list.empty();
    state.activeCanons.forEach((cKey, index) => {
        const def = canons[cKey];
        
        const row = $('<div class="canon-row">');
        
        // Red Box (Select)
        const selectWrap = $('<div class="canon-select-wrap">');
        const prevBtn = $('<div class="canon-nav prev">‹</div>');
        const nextBtn = $('<div class="canon-nav next">›</div>');
        const select = $('<select>');
        
        // Populate options
        Object.keys(canons).forEach(k => {
            const opt = $('<option>').val(k).text(canons[k].name);
            if(k === cKey) opt.attr('selected', true);
            select.append(opt);
        });

        // Events
        select.on('change', function() {
            state.activeCanons[index] = $(this).val();
            renderSidebar();
            hatch();
        });
        
        // Double click to open (handled natively by browser usually, 
        // but we can simulate focus if needed. For now standard click works).
        
        prevBtn.on('click', (e) => {
            e.stopPropagation();
            cycleCanon(index, -1);
        });
        nextBtn.on('click', (e) => {
            e.stopPropagation();
            cycleCanon(index, 1);
        });

        selectWrap.append(prevBtn, select, nextBtn);

        // Black Box (Info)
        const infoBox = $('<div class="trasfo-box">');
        def.data.forEach(t => infoBox.append($('<span>').text(t)));

        // Remove Button
        const removeBtn = $('<button class="canon-remove">×</button>');
        removeBtn.on('click', () => {
            state.activeCanons.splice(index, 1);
            renderSidebar();
            hatch();
            pushHistory();
        });

        row.append(selectWrap, infoBox, removeBtn);
        list.append(row);
    });
}

// --- INTERACTIONS ---

function applyTransform(type) {
    let matrix = S2M(intToBinArray(state.seed).join(''));
    let newMat;

    // Mapping button IDs to functions
    switch(type) {
        case 'turnclock': newMat = r90(matrix); break;
        case 'turnanticlock': newMat = r270(matrix); break;
        case 'mirH': newMat = mX(matrix); break;
        case 'mirV': newMat = mY(matrix); break;
        case 'neg': newMat = ne(matrix); break;
        case 'fd1': newMat = d1(matrix); break;
        case 'fd2': newMat = d2(matrix); break;
        // Shifters
        case 'ipv': newMat = pv(matrix); break; // Up
        case 'inv': newMat = nv(matrix); break; // Down
        case 'iph': newMat = ph(matrix); break; // Right
        case 'inh': newMat = nh(matrix); break; // Left
        default: newMat = matrix;
    }

    state.seed = binArrayToInt(newMat.flat());
    renderSidebar();
    hatch();
    pushHistory();
}

function cycleCanon(index, dir) {
    const keys = Object.keys(canons); // ['0', '1', ...]
    let currentIdx = keys.indexOf(state.activeCanons[index]);
    let newIdx = (currentIdx + dir + keys.length) % keys.length;
    state.activeCanons[index] = keys[newIdx];
    renderSidebar();
    hatch();
    pushHistory();
}

function update(){
    renderSidebar();
    hatch();
    pushHistory();
}

function randoSeed(){
    state.seed = Math.floor(Math.random() * 65535);
}

function randoCanon(){
    const keys = Object.keys(canons);
    state.activeCanons = state.activeCanons.map(() => {
        return keys[Math.floor(Math.random() * keys.length)];
    });
}

function randomizeNodo(){
    randoSeed();
    update();
}

function randomizeCanon(){
    randoCanon();
    update();
}

function randomizeAll() {
    randoSeed();
    randoCanon();
    update();
}


function adjustZoom(delta) {
    state.zoom += delta;
    if(state.zoom < 0.1) state.zoom = 0.1;
    applyTransformStyle();
}

function applyTransformStyle() {
    $('#chicken-coop').css('transform', 
        `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.zoom})`
    );
    $('#zoom-level').text(Math.round(state.zoom * 100) + '%');
}

// --- HISTORY SYSTEM ---

function pushHistory() {
    if (isHistoryNavigating) return;

    // Se siamo nel mezzo della storia e facciamo una modifica, tagliamo il futuro
    if (historyIndex < historyStack.length - 1) {
        historyStack = historyStack.slice(0, historyIndex + 1);
    }

    // Crea snapshot dello stato
    const snapshot = {
        seed: state.seed,
        activeCanons: [...state.activeCanons] // copia array
    };

    historyStack.push(snapshot);

    // Mantieni max 10 elementi
    if (historyStack.length > MAX_HISTORY) {
        historyStack.shift();
    } else {
        historyIndex++; // Incrementa solo se non shiftiamo, altrimenti l'indice relativo resta uguale (ultimo)
    }
    
    // Se abbiamo shiftato, l'indice deve puntare sempre all'ultimo
    historyIndex = historyStack.length - 1;

    updateHistoryUI();
    updateURL();
}

function undo() {
    if (historyIndex > 0) {
        isHistoryNavigating = true;
        historyIndex--;
        restoreState(historyStack[historyIndex]);
        isHistoryNavigating = false;
        updateHistoryUI();
        updateURL();
    }
}

function redo() {
    if (historyIndex < historyStack.length - 1) {
        isHistoryNavigating = true;
        historyIndex++;
        restoreState(historyStack[historyIndex]);
        isHistoryNavigating = false;
        updateHistoryUI();
        updateURL();
    }
}

function restoreState(snapshot) {
    state.seed = snapshot.seed;
    state.activeCanons = [...snapshot.activeCanons];
    renderSidebar();
    hatch();
}

function updateHistoryUI() {
    // Sinistra (Undo): Attiva se index > 0
    if (historyIndex > 0) {
        $('#undo-btn').removeClass('disabled');
    } else {
        $('#undo-btn').addClass('disabled');
    }

    // Destra (Redo): Attiva se index < length - 1
    if (historyIndex < historyStack.length - 1) {
        $('#redo-btn').removeClass('disabled');
    } else {
        $('#redo-btn').addClass('disabled');
    }
}

// --- URL DEEP LINKING ---

function updateURL() {
    if (history.pushState) {
        const params = new URLSearchParams();
        params.set('seed', state.seed);
        params.set('canons', state.activeCanons.join(','));
        
        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?' + params.toString();
        window.history.replaceState({path:newUrl},'',newUrl);
    }
}

function initFromURL() {
    const params = new URLSearchParams(window.location.search);
    const urlSeed = params.get('seed');
    const urlCanons = params.get('canons');

    if (urlSeed && urlCanons) {
        state.seed = parseInt(urlSeed);
        // Filtra per assicurarsi che i canoni esistano
        const loadedCanons = urlCanons.split(',');
        state.activeCanons = loadedCanons.filter(k => canons[k] !== undefined);
    }
    
    pushHistory();
    renderSidebar();
    hatch();
}


function copyToClipboard() {
    const text = $('#chicken-coop').text();
    navigator.clipboard.writeText(text).then(() => {
        alert("Copied to clipboard!");
    });
}

function saveSimpleImage() {
    if (typeof createGraphics === 'function') {
        const txt = $('#chicken-coop').text();
        const lines = txt.split('\n');
        const side = lines.length > 0 ? lines[0].length : 0;
        if(side === 0) return;

        const scale = 20; // px per carattere
        const pg = createGraphics(side * scale, lines.length * scale);
        const chifont = loadFont("resources/ChickenPixel-Regular.otf");
        pg.background(255);
        pg.fill(0);
        pg.noStroke();
        pg.textFont(chifont); // Fallback font o caricare quello custom
        pg.textSize(scale);
        pg.textAlign(LEFT, TOP);
        pg.textLeading(scale);
        pg.text(txt, 0, 0);
        save(pg, 'chicken-pattern.png');
    } else {
        alert("P5.js not loaded properly.");
    }
}

function generateChicken() {
    // Chiama la funzione definita in chickenp5.js
    if(typeof salvaComposizione === 'function') {
        // Recupera i nomi leggibili dei canoni attivi
        let activeCanonNames = state.activeCanons.map(key => canons[key].name);
        // Il binario originale formattato
        let binaryString = intToBinArray(state.seed).join('');
        
        salvaComposizione(state.seed, binaryString, activeCanonNames);
    } else {
        console.error("chickenp5.js not loaded");
    }
}