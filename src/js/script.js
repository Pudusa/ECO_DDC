document.getElementById('loadImageBtn').addEventListener('click', async () => {
    const filePaths = await window.electron.openFileDialog();

    if (filePaths && filePaths.length > 0) {
        const img = document.getElementById('image');
        const closeBtn = document.getElementById('closeBtn');
        img.src = filePaths[0]; // Muestra la primera imagen seleccionada
        img.style.display = 'block'; // Muestra la imagen
        closeBtn.style.display = 'block'; // Muestra el botón de cerrar
        document.getElementById('loadPrompt').style.display = 'none'; // Oculta el texto de carga
        document.getElementById('loadImageBtn').style.display = 'none'; // Oculta el botón de seleccionar imagen

        enablePointButtons(); // Habilita los botones de puntos
    }
});

document.getElementById('closeBtn').addEventListener('click', () => {
    const img = document.getElementById('image');
    const closeBtn = document.getElementById('closeBtn');
    img.style.display = 'none'; // Oculta la imagen
    closeBtn.style.display = 'none'; // Oculta el botón de cerrar
    document.getElementById('loadPrompt').style.display = 'block'; // Muestra el texto de carga
    document.getElementById('loadImageBtn').style.display = 'block'; // Muestra el botón de seleccionar imagen

    resetPointButtons(); // Resetea los botones de puntos al cerrar imagen
});

// Variables para manejo de puntos
let availablePoints = [1, 2, 3, 4, 5, 6]; // Puntos disponibles
const points = {};

// Función para habilitar botones de puntos después de cargar la imagen
function enablePointButtons() {
    availablePoints.forEach(num => {
        const button = document.getElementById(`pointBtn${num}`);
        if (button) button.disabled = false; // Habilitar botones
    });
}

// Función para resetear los puntos y botones al cerrar
function resetPointButtons() {
    availablePoints = [1, 2, 3, 4, 5, 6];
    Object.keys(points).forEach(key => {
        points[key].remove(); // Eliminar puntos visibles
    });
    Object.keys(points).forEach(key => delete points[key]); // Limpiar objetos de puntos
    for (let i = 1; i <= 6; i++) {
        const button = document.getElementById(`pointBtn${i}`);
        if (button) {
            button.style.display = 'block'; // Mostrar botones
            button.disabled = true; // Deshabilitar
        }
    }
}

// Colocar el punto en la imagen
function placePoint(event, pointNumber) {
    if (!availablePoints.includes(pointNumber)) return; // Si el punto ya fue colocado

    const img = document.getElementById('image');
    const rect = img.getBoundingClientRect();

    // Verificar si el clic está dentro de la imagen
    const x = event.clientX - rect.left; // Ajustar posición del clic
    const y = event.clientY - rect.top;

    // Crear y colocar el punto
    const point = document.createElement('div');
    point.className = 'point'; // Clase para estilo
    point.style.position = 'absolute';
    point.style.left = `${x}px`;
    point.style.top = `${y}px`;

    // Tooltip para mostrar el nombre del punto
    const tooltip = document.createElement('span');
    tooltip.className = 'tooltip';
    tooltip.textContent = `Punto ${pointNumber}`; // Texto del tooltip
    point.appendChild(tooltip);

    point.onmouseover = () => {
        tooltip.style.display = 'block'; // Mostrar tooltip al pasar el mouse
    };

    point.onmouseleave = () => {
        tooltip.style.display = 'none'; // Ocultar tooltip al salir
    };

    // Habilitar arrastrar el punto
    point.onmousedown = (event) => {
        event.preventDefault(); // Prevenir comportamiento predeterminado
        let shiftX = event.clientX - point.getBoundingClientRect().left;
        let shiftY = event.clientY - point.getBoundingClientRect().top;

        function moveAt(pageX, pageY) {
            const imgRect = img.getBoundingClientRect();
            let newX = pageX - shiftX - imgRect.left;
            let newY = pageY - shiftY - imgRect.top;

            // Restringir el movimiento del punto dentro de la imagen
            newX = Math.max(0, Math.min(newX, imgRect.width - point.offsetWidth));
            newY = Math.max(0, Math.min(newY, imgRect.height - point.offsetHeight));

            point.style.left = `${newX}px`;
            point.style.top = `${newY}px`;
        }

        function onMouseMove(event) {
            moveAt(event.pageX, event.pageY);
        }

        // Mueve el punto cuando se arrastra
        document.addEventListener('mousemove', onMouseMove);

        // Deja de mover el punto al soltar el mouse
        point.onmouseup = () => {
            document.removeEventListener('mousemove', onMouseMove);
            point.onmouseup = null; // Limpiar el evento
        };
    };

    img.parentElement.appendChild(point); // Añadir punto a la imagen
    points[pointNumber] = point; // Guardar referencia del punto
    availablePoints = availablePoints.filter(num => num !== pointNumber); // Eliminar del disponible
    document.getElementById(`pointBtn${pointNumber}`).disabled = true; // Deshabilitar botón
}

// Agregar los botones de punto a la barra lateral izquierda
const buttonContainer = document.createElement('div');
buttonContainer.style.display = 'flex';
buttonContainer.style.flexDirection = 'column'; // Asegurarse que estén en columna

for (let i = 1; i <= 6; i++) {
    const button = document.createElement('button');
    button.textContent = `Punto ${i}`;
    button.id = `pointBtn${i}`;
    button.disabled = true; // Deshabilitar inicialmente
    button.addEventListener('click', (e) => {
        // Colocar el punto sólo después de hacer clic en la imagen
        document.getElementById('image').addEventListener('click', (event) => placePoint(event, i), { once: true });
    });
    buttonContainer.appendChild(button);
}
document.querySelector('.left').appendChild(buttonContainer); // Añadir los botones al panel izquierdo