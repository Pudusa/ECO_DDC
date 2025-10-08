# ==============================================================================
# serializers.py (Corregido)
# ==============================================================================
# PROPÓSITO:
# Define los serializadores de Django REST Framework para validar los datos
# de entrada de la API. Esta versión incluye tanto el serializador para el
# análisis manual como para el análisis con IA.
# ==============================================================================

from rest_framework import serializers
import json

class PointField(serializers.Field):
    """Campo de serializador personalizado para manejar la cadena JSON de los puntos."""
    def to_internal_value(self, data):
        try:
            # Asumimos que los puntos vienen como una cadena JSON del frontend
            return json.loads(data)
        except (json.JSONDecodeError, TypeError):
            # Si ya es un objeto Python (como en algunas pruebas de API), simplemente lo devolvemos
            if isinstance(data, (list, dict)):
                return data
            raise serializers.ValidationError("Formato JSON inválido para los puntos.")

    def to_representation(self, value):
        return value

class AnalisisManualSerializer(serializers.Serializer):
    """Serializador para el endpoint de análisis manual."""
    image = serializers.ImageField(required=True)
    points = PointField(required=True)
    edad = serializers.IntegerField(required=True, min_value=0, max_value=200) # Edad en meses

# --- INICIO DE LA CORRECCIÓN ---
# Esta es la clase que faltaba y que causaba el error de importación.
# Define los campos que se esperan para la petición de análisis con IA.
class AnalisisIASerializer(serializers.Serializer):
    """Serializador para el endpoint de análisis con IA."""
    image = serializers.ImageField(required=True)
    edad = serializers.IntegerField(required=True, min_value=0, max_value=200) # Edad en meses
# --- FIN DE LA CORRECCIÓN ---

