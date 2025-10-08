# ==============================================================================
# 4_ia_utils_yolov8.py (para la carpeta puntos_api/)
# ==============================================================================
# PROPÓSITO:
# Cargar el modelo YOLOv8 entrenado y proporcionar una función de predicción
# compatible con el backend de Django.
# ==============================================================================

import os
import torch
from ultralytics import YOLO
from PIL import Image
from django.conf import settings

# --- 1. Carga del Modelo YOLOv8 ---
# ¡IMPORTANTE! Copia el archivo 'best.pt' generado en el entrenamiento
# a la carpeta 'puntos_api/' y renómbralo a 'yolov8_hip_model.pt'.
MODEL_FILENAME = 'yolov8_hip_model.pt'
MODEL_PATH = os.path.join(settings.BASE_DIR, 'puntos_api', MODEL_FILENAME)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

def load_yolo_model():
    """Carga el modelo YOLOv8 entrenado y maneja posibles errores."""
    if not os.path.exists(MODEL_PATH):
        print(f"\n--- ERROR CRÍTICO ---")
        print(f"El archivo del modelo '{MODEL_FILENAME}' no se encuentra en la ruta esperada:")
        print(MODEL_PATH)
        print("Asegúrate de copiar el 'best.pt' del entrenamiento a la carpeta 'puntos_api/' y renombrarlo.")
        return None
    try:
        model = YOLO(MODEL_PATH)
        model.to(DEVICE)
        print(f"Modelo YOLOv8 ('{MODEL_FILENAME}') cargado exitosamente en {DEVICE}.")
        return model
    except Exception as e:
        print(f"Ocurrió un error crítico al cargar el modelo YOLOv8: {e}")
        return None

# Cargar el modelo globalmente
yolo_model = load_yolo_model()

# --- 2. Función de Predicción ---
def predecir_puntos_yolov8(image_file):
    """Predice los 6 puntos clave en una imagen usando el modelo YOLOv8."""
    if yolo_model is None:
        raise RuntimeError("El modelo de IA no ha sido cargado. El servicio no está disponible.")

    image = Image.open(image_file)
    with torch.no_grad():
        results = yolo_model.predict(image, verbose=False, conf=0.25) # Umbral de confianza estándar

    custom_button_names = {
        1: 'Superior del Ilion', 2: 'Inferior del Ilion',
        3: 'Superior Cartilaginoso', 4: 'Inferior Oseo',
        5: 'Borde Externo de la Cabeza', 6: 'Borde Interno de la Cabeza',
    }

    predicted_points_list = []
    if results and results[0].keypoints is not None and len(results[0].keypoints.xy) > 0:
        keypoints_tensor = results[0].keypoints.xy[0]
        keypoints = keypoints_tensor.cpu().numpy().tolist()

        for i, (x, y) in enumerate(keypoints):
            predicted_points_list.append({
                'point_num': i + 1,
                'name': custom_button_names.get(i + 1, f'Punto {i+1}'),
                'x': round(float(x), 2),
                'y': round(float(y), 2)
            })
    return predicted_points_list
