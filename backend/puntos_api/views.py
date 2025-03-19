from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from django.views.decorators.csrf import csrf_exempt
import json
from .models import ProcesamientoImagen


@csrf_exempt
@api_view(['POST'])
@parser_classes([MultiPartParser])

def procesar_puntos(request):
    try:
        # Obtener archivo y puntos
        imagen = request.FILES.get('image')
        puntos_str = request.data.get('points')

        if not imagen or not puntos_str:
            return Response({'error': 'Faltan imagen o puntos'}, status=400)

        # Convertir puntos a JSON
        try:
            puntos = json.loads(puntos_str)
        except json.JSONDecodeError:
            return Response({'error': 'Formato de puntos inválido'}, status=400)

        # Crear y guardar instancia
        procesamiento = ProcesamientoImagen(
            image=imagen,
            points=puntos
        )
        procesamiento.save()

        return Response({
            'mensaje': 'Datos guardados exitosamente',
            'id': procesamiento.id,
            'imagen_url': procesamiento.image.url,
            'puntos': procesamiento.points
        }, status=201)

    except Exception as e:
        return Response({'error': str(e)}, status=500)