# ==============================================================================
# Archivo de URLs de la Aplicación (puntos_api/urls.py)
# ==============================================================================

from django.urls import path
from .views import AnalisisIAView, AnalisisManualView

# El archivo principal ya añadió el prefijo 'api/', así que aquí
# solo definimos las partes finales de la URL.
urlpatterns = [

    # Esta ruta corresponde a la URL final: /api/process-points/
    path('process-points/', AnalisisManualView.as_view(), name='process-points-manual'),

    # Esta ruta corresponde a la URL final: /api/analyze-ia/
    path('analyze-ia/', AnalisisIAView.as_view(), name='analyze-ia'),
]
