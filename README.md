# Analizador de Radiografías de Cadera

Este proyecto es una aplicación de escritorio multiplataforma construida con Electron y Django para el análisis de radiografías de cadera pediátricas. La aplicación permite a los usuarios cargar una imagen de una radiografía y realizar un análisis de displasia de cadera de dos maneras:

1.  **Análisis Asistido por IA:** Utiliza un modelo de visión por computadora (YOLOv8) para detectar automáticamente 6 puntos anatómicos clave en la radiografía.
2.  **Análisis Manual:** Permite al usuario colocar manualmente los 6 puntos clave en la imagen.

Una vez que los puntos están definidos, la aplicación calcula métricas diagnósticas importantes, como los ángulos de Graff (alfa y beta), el índice acetabular y la cobertura de la cabeza femoral, y proporciona una clasificación basada en estos valores.

## Core Technologies

-   **Frontend (Aplicación de Escritorio):**
    -   [Electron](https://www.electronjs.org/)
    -   HTML5, CSS3, JavaScript
    -   [Bootstrap](https://getbootstrap.com/) (para la interfaz de usuario)

-   **Backend (Servidor y API):**
    -   [Django](https://www.djangoproject.com/)
    -   [Django REST Framework](https://www.django-rest-framework.org/)

-   **Inteligencia Artificial (Visión por Computadora):**
    -   [PyTorch](https://pytorch.org/)
    -   [Ultralytics YOLOv8](https://ultralytics.com/)

## Flujo de Trabajo del Desarrollo

1.  El usuario inicia la aplicación Electron (ej. `npm start`).
2.  El proceso principal de Electron (`src/js/main.js`) inicia el servidor de backend de Django en segundo plano usando el entorno virtual del proyecto (`venv/Scripts/python manage.py runserver`).
3.  La interfaz de usuario (`src/index.html` y `src/js/script.js`) se carga en la ventana de Electron.
4.  El usuario carga una imagen y la edad del paciente.
5.  Dependiendo del modo (IA o Manual), el frontend realiza una petición `fetch` a la API de Django:
    -   **Modo IA:** Envía la imagen al endpoint `/api/analyze-ia/`.
    -   **Modo Manual/Corrección:** Envía la imagen y las coordenadas de los puntos al endpoint `/api/process-points/`.
6.  El backend de Django (`puntos_api/views.py`) recibe la petición.
    -   Para el análisis de IA, utiliza el modelo `yolov8_hip_model.pt` para predecir los puntos.
    -   Usa los puntos (predichos o manuales) para realizar los cálculos geométricos (`puntos_api/calculations.py`).
7.  El backend responde con un JSON que contiene los puntos predichos (si aplica) y los resultados del análisis.
8.  El frontend recibe la respuesta y actualiza la interfaz para mostrar los resultados y los trazados de los ángulos sobre la imagen.

## Guía de Instalación y Ejecución

Siga estos pasos para configurar y ejecutar el proyecto en un entorno de desarrollo.

### Prerrequisitos

-   [Python](https://www.python.org/downloads/) (versión 3.9 o superior recomendada)
-   [Node.js](https://nodejs.org/) (incluye npm)

### 1. Clonar el Repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd <NOMBRE_DEL_DIRECTORIO>
```

### 2. Configurar el Backend (Python)

Cree y active un entorno virtual. En Windows:

```bash
python -m venv venv
venv\Scripts\activate
```

Instale las dependencias de Python:

```bash
pip install -r requirements.txt
```

### 3. Configurar el Frontend (Node.js)

Instale las dependencias de Node.js:

```bash
npm install
```

### 4. Ejecutar la Aplicación

Inicie la aplicación en modo de desarrollo:

```bash
npm start
```

Este comando ejecutará el script definido en `package.json`, que a su vez inicia Electron. La aplicación se abrirá y el servidor de Django se iniciará automáticamente en segundo plano.

## Estructura del Proyecto

A continuación se detalla la estructura de los archivos y carpetas relevantes para el desarrollo.

-   **`manage.py`**: Script de línea de comandos para interactuar con el backend de Django.
-   **`requirements.txt`**: Lista de dependencias de Python.
-   **`package.json`**: Define las dependencias y scripts de Node.js.
-   **`myproject/`**: Carpeta de configuración del proyecto Django.
    -   `settings.py`: Configuración principal (apps, base de datos, etc.).
    -   `urls.py`: Enrutador de URL principal de Django.
-   **`puntos_api/`**: Aplicación Django que contiene la lógica de la API.
    -   `views.py`: Maneja las peticiones HTTP para el análisis.
    -   `urls.py`: Define los endpoints de la API (`/analyze-ia/`, `/process-points/`).
    -   `serializers.py`: Valida los datos de entrada de la API.
    -   `ia_utils_yolov8.py`: Carga el modelo YOLOv8 y realiza las predicciones.
    -   `calculations.py`: Contiene la lógica para los cálculos geométricos.
    -   `yolov8_hip_model.pt`: **Archivo del modelo de IA entrenado.**
-   **`src/`**: Código fuente del frontend de Electron.
    -   `index.html`: Estructura de la interfaz de usuario.
    -   `js/main.js`: Proceso principal de Electron. Inicia la ventana y el servidor Django.
    -   `js/script.js`: Lógica del frontend. Maneja la interacción del usuario y la comunicación con la API.
    -   `preload.js`: Script para exponer APIs de Node.js de forma segura.
