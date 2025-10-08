# C:\Users\User\WebstormProjects\Tesis\puntos_api\models.py

from django.db import models
from django.contrib.auth.models import User

# --- Modelo para almacenar las radiografías ---
# Guarda la imagen de la radiografía y la información del paciente.
class Radiografia(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.CASCADE)
    # Campo para almacenar el archivo de imagen.
    imagen = models.ImageField(upload_to='radiografias/')
    # Nombre del paciente, para identificación.
    nombre_paciente = models.CharField(max_length=100)
    # Fecha en que se subió el registro.
    fecha_subida = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Radiografía de {self.nombre_paciente} ({self.id})"

# --- Modelo para el Análisis Cefalométrico ---
# Almacena los resultados de un análisis, ya sea manual o automático.
class Analisis(models.Model):
    # Define los tipos de análisis posibles.
    # Se eliminó la opción 'IA' para simplificar el modelo a solo análisis manual.
    TIPO_CHOICES = [
        ('Manual', 'Manual'),
    ]

    # Relación con la radiografía que se está analizando.
    radiografia = models.ForeignKey(Radiografia, on_delete=models.CASCADE, related_name='analisis')
    # Tipo de análisis realizado.
    tipo_analisis = models.CharField(max_length=10, choices=TIPO_CHOICES)
    # Resultados del análisis en formato JSON (distancias, ángulos, etc.).
    resultados = models.JSONField()
    # Fecha en que se creó el análisis.
    fecha_analisis = models.DateTimeField(auto_now_add=True)
    # Campo para notas o comentarios adicionales del especialista.
    notas = models.TextField(blank=True, null=True)

    # El campo 'resultados_ia' fue eliminado porque era específico
    # para la funcionalidad de inteligencia artificial que se está retirando.

    def __str__(self):
        return f"Análisis {self.tipo_analisis} de {self.radiografia.nombre_paciente} ({self.id})"

# --- Modelo para los Puntos Cefalométricos ---
# Almacena las coordenadas de cada punto marcado en un análisis.
class Punto(models.Model):
    # Relación con el análisis al que pertenece el punto.
    analisis = models.ForeignKey(Analisis, on_delete=models.CASCADE, related_name='puntos')
    # Nombre o etiqueta del punto (ej. 'N', 'S', 'A').
    nombre = models.CharField(max_length=10)
    # Coordenada X del punto en la imagen.
    x = models.FloatField()
    # Coordenada Y del punto en la imagen.
    y = models.FloatField()

    def __str__(self):
        return f"Punto {self.nombre} ({self.x}, {self.y}) para Análisis {self.analisis.id}"