# ==============================================================================
# 5_views.py (para la carpeta puntos_api/)
# ==============================================================================
# PROPÓSITO:
# Versión final del archivo de vistas que maneja las peticiones de la API
# e interactúa con el modelo YOLOv8 cargado.
# ==============================================================================

import os
import json
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from django.conf import settings

# --- Importaciones de la Lógica de la Aplicación ---
from .serializers import AnalisisManualSerializer, AnalisisIASerializer
from .ia_utils_yolov8 import predecir_puntos_yolov8, yolo_model
from .calculations import (
    calculate_graf_angles, classify_graf,
    calculate_acetabular_index, classify_acetabular_index,
    calculate_femoral_head_coverage, classify_femoral_head_coverage
)

MEDIA_DIR = settings.MEDIA_ROOT if hasattr(settings, 'MEDIA_ROOT') else 'media'
RADIOGRAFIAS_DIR = os.path.join(MEDIA_DIR, 'radiografias')
PUNTOS_JSON_DIR = os.path.join(MEDIA_DIR, 'puntos_json')


def save_analysis_files(image_file, points_data):
    try:
        os.makedirs(RADIOGRAFIAS_DIR, exist_ok=True)
        os.makedirs(PUNTOS_JSON_DIR, exist_ok=True)
        image_filename = image_file.name
        image_save_path = os.path.join(RADIOGRAFIAS_DIR, image_filename)
        with open(image_save_path, 'wb+') as destination:
            for chunk in image_file.chunks():
                destination.write(chunk)
        image_file.seek(0)
        base_filename = os.path.splitext(image_filename)[0]
        json_filename = f"{base_filename}.json"
        json_save_path = os.path.join(PUNTOS_JSON_DIR, json_filename)
        with open(json_save_path, 'w', encoding='utf-8') as f:
            json.dump(points_data, f, ensure_ascii=False, indent=4)
    except Exception as e:
        print(f"Error al guardar los archivos de análisis: {e}")


def perform_analysis(points_dict, age_months):
    try:
        alpha, beta = calculate_graf_angles(points_dict)
        graf_classification = classify_graf(alpha, beta)
        acetabular_index = calculate_acetabular_index(points_dict)
        index_classification = classify_acetabular_index(acetabular_index)
        head_coverage = calculate_femoral_head_coverage(points_dict)
        cabeza_classification = classify_femoral_head_coverage(head_coverage, age_months)
        return {
            'graff_alpha': round(alpha, 2), 'graff_beta': round(beta, 2),
            'graf_classification': graf_classification, 'acetabular_index': round(acetabular_index, 2),
            'index_classification': index_classification, 'head_coverage_percentage': round(head_coverage, 2),
            'cabeza_classification': cabeza_classification,
        }
    except Exception as e:
        print(f"Error durante los cálculos del análisis: {e}")
        return None


class AnalisisIAView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        if yolo_model is None:
            return Response({
                "error": "El servicio de IA no está disponible.",
                "detail": "El modelo de IA no pudo ser cargado. Revise los logs del servidor."
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        serializer = AnalisisIASerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        image_file, age_months = validated_data['image'], validated_data['edad']

        try:
            predicted_points = predecir_puntos_yolov8(image_file)

            if not predicted_points:
                return Response({
                    "error": "El modelo no pudo detectar los puntos clave.",
                    "detail": "La imagen es válida, pero el modelo no pudo identificar los hitos. Pruebe con otra imagen o realice el análisis manual."
                }, status=status.HTTP_422_UNPROCESSABLE_ENTITY)

            save_analysis_files(image_file, predicted_points)
            points_for_analysis = {p['point_num'] - 1: {'x': p['x'], 'y': p['y']} for p in predicted_points}
            analysis_results = perform_analysis(points_for_analysis, age_months)

            return Response({
                "predicted_points": predicted_points,
                "analysis_results": analysis_results
            }, status=status.HTTP_200_OK)
        except Exception as e:
            print(f"Error inesperado en AnalisisIAView: {e}")
            return Response({"error": "Ocurrió un error inesperado durante la predicción."},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AnalisisManualView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        serializer = AnalisisManualSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        image_file, manual_points, age_months = validated_data['image'], validated_data['points'], validated_data[
            'edad']

        save_analysis_files(image_file, manual_points)

        try:
            points_for_analysis = {i: {'x': float(p['x']), 'y': float(p['y'])} for i, p in enumerate(manual_points)}
        except (ValueError, TypeError, KeyError) as e:
            return Response({"error": f"Formato de puntos manuales inválido: {e}"}, status=status.HTTP_400_BAD_REQUEST)

        analysis_results = perform_analysis(points_for_analysis, age_months)
        if not analysis_results:
            return Response({"error": "Fallo al calcular las métricas desde los puntos manuales."},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response(analysis_results, status=status.HTTP_200_OK)
