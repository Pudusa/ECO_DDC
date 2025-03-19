// Manejador de selección de archivos
document.getElementById('loadImageBtn').addEventListener('click', async () => {
    const input = document.getElementById('imageUpload');
    input.click(); // Abrir diálogo de selección de archivos

    input.onchange = async () => {
        const file = input.files[0]; // Obtener el primer archivo de la selección
        if (file) {
            const img = document.getElementById('image');
            const closeBtn = document.getElementById('closeBtn');
            const reader = new FileReader();

            reader.onload = function (e) {
                img.src = e.target.result; // Mostrar la imagen seleccionada
                img.style.display = 'block'; // Mostrar la imagen
                img.style.maxWidth = '100%'; // Establecer ancho máximo para mantener proporciones
                img.style.height = 'auto'; // Mantener la proporción de altura
                closeBtn.style.display = 'block'; // Mostrar el botón de cerrar
                document.getElementById('loadPrompt').style.display = 'none'; // Ocultar el texto de carga
                document.getElementById('loadImageBtn').style.display = 'none'; // Ocultar el botón de seleccionar imagen

                enablePointButtons(); // Habilitar los botones de puntos
            };

            reader.readAsDataURL(file); // Leer el archivo como Data URL
        }
    };
});

document.getElementById('closeBtn').addEventListener('click', () => {
    const img = document.getElementById('image');
    const closeBtn = document.getElementById('closeBtn');
    img.style.display = 'none'; // Ocultar la imagen
    closeBtn.style.display = 'none'; // Ocultar el botón de cerrar
    document.getElementById('loadPrompt').style.display = 'block'; // Mostrar el texto de carga
    document.getElementById('loadImageBtn').style.display = 'block'; // Mostrar el botón de seleccionar imagen
    resetPointButtons(); // Resetear los botones de puntos al cerrar la imagen
});

// Variables para manejo de puntos
let availablePoints = [1, 2, 3, 4, 5, 6]; // Puntos disponibles
const points = {};

// Función para habilitar botones de puntos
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
    const y = event.clientY - rect.top; // Ajustar posición del clic

    // Crear y colocar el punto
    const point = document.createElement('div');
    point.className = 'point'; // Clase para estilo
    point.style.position = 'absolute';
    point.style.left = `${x}px`;
    point.style.top = `${y}px`;

    // Crear el tooltip para mostrar el nombre del punto
    const tooltip = document.createElement('span');
    tooltip.className = 'tooltip';

    // Obtener el nombre del punto desde customButtonNames
    tooltip.textContent = customButtonNames[pointNumber]; // Usar el nombre del botón
    point.appendChild(tooltip);

    point.onmouseover = () => {
        tooltip.style.display = 'block'; // Mostrar tooltip al pasar el mouse
    };

    point.onmouseleave = () => {
        tooltip.style.display = 'none'; // Ocultar tooltip al salir
    };

    // Resto del código para habilitar arrastrar el punto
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

        // Mueve el punto cuando se arrastra
        const mouseMoveHandler = (event) => moveAt(event.pageX, event.pageY);
        document.addEventListener('mousemove', mouseMoveHandler);

        // Deja de mover el punto al soltar el mouse
        point.onmouseup = () => {
            document.removeEventListener('mousemove', mouseMoveHandler);
            point.onmouseup = null; // Limpiar el evento
        };
        img.parentElement.appendChild(point);
        points[pointNumber] = point;
        availablePoints = availablePoints.filter(num => num !== pointNumber);
        document.getElementById(`pointBtn${pointNumber}`).disabled = true;

        if(availablePoints.length === 0) {
            document.getElementById('sendPointsBtn').disabled = false;
        }
    };

    img.parentElement.appendChild(point); // Añadir punto a la imagen
    points[pointNumber] = point; // Guardar referencia del punto
    availablePoints = availablePoints.filter(num => num !== pointNumber); // Eliminar del disponible
    document.getElementById(`pointBtn${pointNumber}`).disabled = true; // Deshabilitar botón
}

// Agregar los botones de punto a la barra lateral izquierda
const buttonContainer = document.getElementById('buttonContainer');
const customButtonNames = {
    1: 'Superior del Ilion',
    2: 'Inferior del Ilion',
    3: 'Superior Cartilaginoso',
    4: 'Inferior Cartilaginoso',
    5: 'Borde Externo de la Cabeza',
    6: 'Borde Interno de la Cabeza',
};

for (let i = 1; i <= 6; i++) {
    const button = document.createElement('button');
    button.textContent = customButtonNames[i]; // Cambian los nombres
    button.id = `pointBtn${i}`;
    button.className = 'point-button';
    button.disabled = true; // Deshabilitar inicialmente
    button.addEventListener('click', (e) => {
        // Colocar el punto sólo después de hacer clic en la imagen
        document.getElementById('image').addEventListener('click', (event) => placePoint(event, i), { once: true });
    });
    buttonContainer.appendChild(button);
}
// Función para enviar puntos y la imagen al backend
async function sendPointsToBackend(pointsArray, imageFile) {
    const formData = new FormData();

    // Añadir la imagen como Blob
    if (imageFile) {
        formData.append('image', imageFile, imageFile.name);
    }

    // Añadir puntos como JSON
    console.log("Puntos a enviar:", pointsArray);
    formData.append('points', JSON.stringify(pointsArray));

    try {
        const response = await fetch('http://localhost:8000/api/process-points/', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Error en la respuesta del servidor');
        }

        const data = await response.json();
        console.log('Respuesta del servidor:', data);
    } catch (error) {
        console.error('Error al enviar los datos al backend:', error);
    }
}

// Llama a esta función para enviar los puntos y la imagen al backend
document.getElementById('sendPointsBtn').addEventListener('click', () => {
    const img = document.getElementById('image');
    const pointsArray = Object.keys(points).map(num => {
        const point = points[num];
        const rect = point.getBoundingClientRect();
        console.log("Hola")
        return {
            name: customButtonNames[num], // Cambiar id por name
            x: rect.left + (point.offsetWidth / 2) - img.getBoundingClientRect().left,
            y: rect.top + (point.offsetHeight / 2) - img.getBoundingClientRect().top
        };
    });

    // Obtener el archivo de imagen
    const input = document.getElementById('imageUpload');
    const imageFile = input.files[0];

    sendPointsToBackend(pointsArray, imageFile);
});