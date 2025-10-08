// --- Estado Global ---
let isAIMode = false;
let currentImageFile = null; // <-- NUEVA VARIABLE para mantener el archivo en memoria

const pointsByMode = {
    manual: {},
    ia: {}
};

let availablePointsByMode = {
    manual: [1, 2, 3, 4, 5, 6],
    ia: [1, 2, 3, 4, 5, 6]
};

const customButtonNames = {
    1: 'Superior del Ilion',
    2: 'Inferior del Ilion',
    3: 'Superior Cartilaginoso',
    4: 'Inferior Oseo',
    5: 'Borde Externo de la Cabeza',
    6: 'Borde Interno de la Cabeza',
};

let originalWidth = 0;
let originalHeight = 0;
let currentScale = 1;
let currentPointHandler = null;
const API_BASE_URL = 'http://127.0.0.1:8001/api';

// --- Estado para los Trazados ---
let currentViewMode = 'puntos';
let canvas, ctx;


// --- Inicialización de Eventos ---
document.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('drawingCanvas');
    ctx = canvas.getContext('2d');
    initModeToggleButton();
    initFileLoader();
    initPointButtons();
    initCloseButton();
    initSendButton();
    initNavButtons();
});

// --- Funciones de Inicialización ---

function initModeToggleButton() {
    const modoIABtn = document.getElementById('modoIABtn');
    modoIABtn.addEventListener('click', () => {
        const previousMode = isAIMode ? 'ia' : 'manual';
        togglePointsVisibility(previousMode, false);
        isAIMode = !isAIMode;
        const currentMode = isAIMode ? 'ia' : 'manual';
        togglePointsVisibility(currentMode, true);

        modoIABtn.textContent = isAIMode ? 'Modo IA' : 'Modo Manual';
        modoIABtn.classList.toggle('btn-success', isAIMode);
        modoIABtn.classList.toggle('btn-secondary', !isAIMode);
        updateUIMode();
        redrawAuxiliaryLines();

        document.getElementById('sendPointsBtn').textContent = 'Procesar Imagen';

        const img = document.getElementById('image');
        // MODIFICADO: Usar la variable global 'currentImageFile'
        if (isAIMode && img.src && currentImageFile && Object.keys(pointsByMode.ia).length === 0) {
            runAIAnalysis(currentImageFile);
        }
    });
}

function initFileLoader() {
    const input = document.getElementById('imageUpload');
    const loadImageBtn = document.getElementById('loadImageBtn');
    loadImageBtn.addEventListener('click', () => input.click());

    input.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        resetAll(); // Llama a resetAll para limpiar el estado anterior

        currentImageFile = file; // <-- MODIFICADO: Guardar el archivo en la variable global

        const img = document.getElementById('image');
        const reader = new FileReader();
        reader.onload = (e) => {
            const tempImg = new Image();
            tempImg.onload = () => {
                originalWidth = tempImg.naturalWidth;
                originalHeight = tempImg.naturalHeight;
                img.src = e.target.result;
                img.style.width = originalWidth + 'px';
                img.style.height = originalHeight + 'px';
                showImageContainer(true);
                if (isAIMode) {
                    runAIAnalysis(currentImageFile); // Usar la variable global
                } else {
                    updateUIMode();
                }
            };
            tempImg.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function initPointButtons() {
    const buttonContainer = document.getElementById('buttonContainer');
    const img = document.getElementById('image');
    for (let i = 1; i <= 6; i++) {
        const button = document.createElement('button');
        button.textContent = customButtonNames[i];
        button.id = `pointBtn${i}`;
        button.className = 'btn w-75 mb-3 text-black fw-semibold';
        button.disabled = true;
        button.addEventListener('click', () => {
            if (currentPointHandler) img.removeEventListener('click', currentPointHandler);
            currentPointHandler = (event) => placePoint(event, i, false);
            img.addEventListener('click', currentPointHandler, { once: true });
        });
        buttonContainer.appendChild(button);
    }
}

function initCloseButton() {
    document.getElementById('closeBtn').addEventListener('click', () => {
        showImageContainer(false);
        resetAll();
    });
}

function initSendButton() {
    document.getElementById('sendPointsBtn').addEventListener('click', () => {
        // MODIFICADO: Usar la variable global
        if (!currentImageFile) {
            alert('Por favor, selecciona una imagen primero.');
            return;
        }

        let pointsArray;
        const currentPoints = pointsByMode[isAIMode ? 'ia' : 'manual'];

        if (Object.keys(currentPoints).length < 6) {
             alert('Por favor, espera a que todos los puntos estén en la imagen.');
             return;
        }

        pointsArray = Object.values(currentPoints).map(point => ({
            name: customButtonNames[point.dataset.pointNumber],
            x: parseFloat(point.dataset.originalX),
            y: parseFloat(point.dataset.originalY)
        })).sort((a, b) => parseInt(Object.keys(customButtonNames).find(key => customButtonNames[key] === a.name)) - parseInt(Object.keys(customButtonNames).find(key => customButtonNames[key] === b.name)));

        sendManualPointsToBackend(pointsArray, currentImageFile);
    });
}

function initNavButtons() {
    const navButtons = {
        puntos: 'puntosBtn',
        graff: 'graffBtn',
        proporcion: 'coberturaBtn',
        indice: 'indiceBtn'
    };

    Object.entries(navButtons).forEach(([mode, btnId]) => {
        const button = document.getElementById(btnId);
        button.addEventListener('click', () => {
            if(button.disabled) return;
            currentViewMode = mode;
            Object.values(navButtons).forEach(id => {
                document.getElementById(id).style.backgroundColor = '#e0e0e0';
            });
            button.style.backgroundColor = '#7cc7e3';
            redrawAuxiliaryLines();
        });
    });
}

// --- Funciones de Lógica Principal ---

async function runAIAnalysis(imageFile) {
    const sendButton = document.getElementById('sendPointsBtn');
    sendButton.textContent = 'Analizando con IA...';
    sendButton.disabled = true;

    Object.values(pointsByMode.ia).forEach(p => p.remove());
    for (const key in pointsByMode.ia) delete pointsByMode.ia[key];
    availablePointsByMode.ia = [1, 2, 3, 4, 5, 6];

    updateUIMode();

    const edad = document.getElementById('edad').value;
    if (edad === "" || parseInt(edad) < 0) {
        alert("Por favor, introduce una edad válida en meses.");
        sendButton.textContent = 'Procesar Imagen';
        return;
    }

    const formData = new FormData();
    formData.append('image', imageFile, imageFile.name);
    formData.append('edad', edad);

    try {
        const response = await fetch(`${API_BASE_URL}/analyze-ia/`, { method: 'POST', body: formData });
        if (!response.ok) throw new Error(`Error del servidor: ${response.status}`);
        const data = await response.json();

        const analysisData = data.analysis_results || data;

        if (data.predicted_points) {
            data.predicted_points.forEach(p => {
                placePoint(null, p.point_num, true, { x: p.x, y: p.y });
            });
        }
        displayResults(analysisData);
        alert('Análisis con IA completado con éxito!');
        redrawAuxiliaryLines();
    } catch (error) {
        console.error('Error en el análisis con IA:', error);
        alert('Error al procesar la imagen con IA. Detalles: ' + error.message);
    } finally {
        sendButton.textContent = 'Procesar Imagen';
        sendButton.disabled = true;
    }
}

async function sendManualPointsToBackend(pointsArray, imageFile) {
    const sendButton = document.getElementById('sendPointsBtn');
    sendButton.textContent = isAIMode ? 'Corrigiendo...' : 'Procesando...';
    sendButton.disabled = true;
    const edad = document.getElementById('edad').value;
    const formData = new FormData();
    formData.append('image', imageFile, imageFile.name);
    formData.append('points', JSON.stringify(pointsArray));
    formData.append('edad', edad);
    try {
        const response = await fetch(`${API_BASE_URL}/process-points/`, { method: 'POST', body: formData });
        if (!response.ok) throw new Error(`Error del servidor: ${response.status}`);
        const data = await response.json();
        displayResults(data);
        alert('Análisis completado con éxito!');
        redrawAuxiliaryLines();
    } catch (error) {
        console.error('Error al enviar puntos:', error);
        alert('Error al procesar la imagen. Detalles: ' + error.message);
    } finally {
        if (isAIMode) {
            sendButton.textContent = 'Corregir Análisis';
            sendButton.disabled = true;
        } else {
            sendButton.textContent = 'Procesar Imagen';
            sendButton.disabled = (Object.keys(pointsByMode.manual).length < 6);
        }
    }
}

function placePoint(event, pointNumber, isAI = false, coords = null) {
    const img = document.getElementById('image');
    const rect = img.getBoundingClientRect();
    currentScale = rect.width / originalWidth;
    let relativeCoords;
    if (isAI && coords) {
        relativeCoords = coords;
    } else if (event) {
        relativeCoords = {
            x: (event.clientX - rect.left) / currentScale,
            y: (event.clientY - rect.top) / currentScale
        };
    } else { return; }

    const currentMode = isAI ? 'ia' : 'manual';
    const points = pointsByMode[currentMode];
    if (points[pointNumber]) points[pointNumber].remove();

    const point = document.createElement('div');
    point.className = isAI ? 'point point-ai' : 'point';
    point.style.left = `${relativeCoords.x * currentScale}px`;
    point.style.top = `${relativeCoords.y * currentScale}px`;
    point.dataset.originalX = relativeCoords.x.toFixed(2);
    point.dataset.originalY = relativeCoords.y.toFixed(2);
    point.dataset.pointNumber = pointNumber;
    point.style.display = (isAIMode === isAI) ? 'block' : 'none';

    point.addEventListener('mousedown', createDragHandler(point, img));
    const pointName = customButtonNames[pointNumber];
    const tooltip = document.createElement('div');
    tooltip.className = 'point-tooltip';
    tooltip.textContent = pointName;
    point.appendChild(tooltip);

    if (!isAI) {
        const button = document.getElementById(`pointBtn${pointNumber}`);
        if (button) {
            button.disabled = true;
            button.style.backgroundColor = '#e0e0e0';
        }
    }

    img.parentElement.appendChild(point);
    points[pointNumber] = point;
    let availablePoints = availablePointsByMode[currentMode];
    availablePoints = availablePoints.filter(num => num !== pointNumber);
    availablePointsByMode[currentMode] = availablePoints;

    if (availablePoints.length === 0 && !isAIMode) {
        document.getElementById('sendPointsBtn').disabled = false;
    }

    redrawAuxiliaryLines();
    currentPointHandler = null;
}

// --- Función de Dibujo ---
function redrawAuxiliaryLines() {
    const img = document.getElementById('image');
    if (!img.src) return;

    currentScale = img.clientWidth / originalWidth;
    canvas.width = img.clientWidth;
    canvas.height = img.clientHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const points = pointsByMode[isAIMode ? 'ia' : 'manual'];
    if (Object.keys(points).length < 6) return;

    // --- INICIO DE LA CORRECCIÓN ---
    const p = {};
    for (let i = 1; i <= 6; i++) {
        const pointElement = points[i];
        if (!pointElement) return; // Medida de seguridad por si falta un punto

        // Se calcula la posición central del punto añadiendo la mitad de sus dimensiones
        p[i] = {
            x: (parseFloat(pointElement.dataset.originalX) * currentScale) + (pointElement.offsetWidth / 2),
            y: (parseFloat(pointElement.dataset.originalY) * currentScale) + (pointElement.offsetHeight / 2)
        };
    }
    // --- FIN DE LA CORRECCIÓN ---

    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);

    const drawBaseline = () => {
        ctx.beginPath();
        // La línea base ahora usará la coordenada Y central del punto 2
        ctx.moveTo(0, p[2].y);
        ctx.lineTo(canvas.width, p[2].y);
        ctx.stroke();
    };

    switch (currentViewMode) {
        case 'graff':
            ctx.beginPath();
            ctx.moveTo(p[2].x, p[2].y);
            ctx.lineTo(p[3].x, p[3].y);
            ctx.moveTo(p[2].x, p[2].y);
            ctx.lineTo(p[4].x, p[4].y);
            ctx.stroke();
            drawBaseline();
            break;

        case 'proporcion':
            ctx.beginPath();
            ctx.moveTo(p[5].x, p[5].y);
            ctx.lineTo(p[6].x, p[6].y);
            ctx.stroke();
            drawBaseline();
            break;

        case 'indice':
            drawBaseline();
            ctx.beginPath();
            ctx.moveTo(p[2].x, p[2].y);
            ctx.lineTo(p[4].x, p[4].y);
            ctx.moveTo(p[4].x, p[4].y);
            ctx.lineTo(p[4].x, p[2].y);
            ctx.stroke();
            break;

        case 'puntos':
        default:
            break;
    }
}


// --- Funciones de UI y Gestión de Estado ---

function onPointMoved() {
    const sendBtn = document.getElementById('sendPointsBtn');
    if (isAIMode) {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Corregir Análisis';
    } else {
        if (Object.keys(pointsByMode.manual).length === 6) {
            sendBtn.disabled = false;
        }
    }
    redrawAuxiliaryLines();
}

function togglePointsVisibility(mode, show) {
    const points = pointsByMode[mode];
    Object.values(points).forEach(pointElement => {
        pointElement.style.display = show ? 'block' : 'none';
    });
}

function showImageContainer(show) {
    document.getElementById('image').classList.toggle('d-none', !show);
    document.getElementById('closeBtn').classList.toggle('d-none', !show);
    document.getElementById('loadPrompt').classList.toggle('d-none', show);
    document.getElementById('loadImageBtn').classList.toggle('d-none', show);
    document.getElementById('listBtn').classList.toggle('d-none', !show);
    document.getElementById('listBtn').classList.toggle('d-flex', show);
    document.getElementById('edad').classList.toggle('d-none', !show);

    if (show) {
        document.getElementById('puntosBtn').style.backgroundColor = '#7cc7e3';
        ['graffBtn', 'coberturaBtn', 'indiceBtn'].forEach(id => {
            document.getElementById(id).style.backgroundColor = '#e0e0e0';
        });
        currentViewMode = 'puntos';
    }
}

function updateUIMode() {
    const isManual = !isAIMode;
    const availablePoints = availablePointsByMode.manual;
    for (let i = 1; i <= 6; i++) {
        const button = document.getElementById(`pointBtn${i}`);
        if (button) {
            const pointNotPlaced = availablePoints.includes(i);
            button.disabled = !isManual || !pointNotPlaced;
            button.style.backgroundColor = (isManual && pointNotPlaced) ? '#d1ecff' : '#e0e0e0';
        }
    }
    const sendBtn = document.getElementById('sendPointsBtn');
    if (!isAIMode) {
        sendBtn.disabled = availablePoints.length !== 0;
    } else {
        sendBtn.disabled = true;
    }
}

function displayResults(data) {
    const resultsMap = {
        'graff_alpha': { value: data.graff_alpha, suffix: '°' },
        'graff_beta': { value: data.graff_beta, suffix: '°' },
        'graff_clasificacion': { text: data.graf_classification },
        'cabeza': { value: data.head_coverage_percentage, suffix: '%' },
        'cabeza_clasificacion': { text: data.cabeza_classification },
        'indice': { value: data.acetabular_index, suffix: '°' },
        'indice_clasificacion': { text: data.index_classification }
    };

    for (const id in resultsMap) {
        const el = document.getElementById(id);
        const info = resultsMap[id];
        if (el) {
            if (info.value !== undefined && info.value !== null) {
                el.textContent = `${info.value.toFixed(2)}${info.suffix || ''}`;
            } else {
                el.textContent = info.text || '-';
                if (info.text) {
                    if (info.text.includes("Normal")) el.className = 'text-success fw-bold';
                    else if (info.text.includes("Inmaduro") || info.text.includes("Posible") || info.text.includes("Leve")) el.className = 'text-warning fw-bold';
                    else el.className = 'text-danger fw-bold';
                } else { el.className = ''; }
            }
        }
    }
    document.getElementById('graffBtn').disabled = false;
    document.getElementById('coberturaBtn').disabled = false;
    document.getElementById('indiceBtn').disabled = false;
}

function resetAll() {
    clearAllPoints();
    document.getElementById('edad').value = '0';
    document.getElementById('image').src = '';

    document.getElementById('imageUpload').value = null;
    currentImageFile = null; // <-- MODIFICADO: Limpiar la variable global

    if(ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

    ['graff_alpha', 'graff_beta', 'graff_clasificacion', 'cabeza', 'cabeza_clasificacion', 'indice', 'indice_clasificacion'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = '-';
            el.className = '';
        }
    });
    ['graffBtn', 'coberturaBtn', 'indiceBtn'].forEach(id => {
        const btn = document.getElementById(id);
        if(btn) btn.disabled = true;
    });
    updateUIMode();
}

function clearAllPoints() {
    Object.values(pointsByMode.manual).forEach(p => p.remove());
    Object.values(pointsByMode.ia).forEach(p => p.remove());
    for (const key in pointsByMode.manual) delete pointsByMode.manual[key];
    for (const key in pointsByMode.ia) delete pointsByMode.ia[key];
    availablePointsByMode.manual = [1, 2, 3, 4, 5, 6];
    availablePointsByMode.ia = [1, 2, 3, 4, 5, 6];
}

function createDragHandler(point, img) {
    return function(e) {
        e.preventDefault();
        const rect = img.getBoundingClientRect();
        currentScale = rect.width / originalWidth;
        const initialPointLeftPx = parseFloat(point.style.left);
        const initialPointTopPx = parseFloat(point.style.top);
        const initialMouseXScreen = e.clientX;
        const initialMouseYScreen = e.clientY;

        function moveHandler(moveEvent) {
            const dxScreen = moveEvent.clientX - initialMouseXScreen;
            const dyScreen = moveEvent.clientY - initialMouseYScreen;
            let newLeftPx = Math.max(0, Math.min(initialPointLeftPx + dxScreen, rect.width - point.offsetWidth));
            let newTopPx = Math.max(0, Math.min(initialPointTopPx + dyScreen, rect.height - point.offsetHeight));
            point.style.left = `${newLeftPx}px`;
            point.style.top = `${newTopPx}px`;
            point.dataset.originalX = (newLeftPx / currentScale).toFixed(2);
            point.dataset.originalY = (newTopPx / currentScale).toFixed(2);
            redrawAuxiliaryLines();
        }

        function upHandler() {
            document.removeEventListener('mousemove', moveHandler);
            document.removeEventListener('mouseup', upHandler);
            onPointMoved();
        }
        document.addEventListener('mousemove', moveHandler);
        document.addEventListener('mouseup', upHandler);
    };
}