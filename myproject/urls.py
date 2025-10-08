# ==============================================================================
# Archivo de URLs Principal (myproject/urls.py)
# ==============================================================================

from django.contrib import admin
from django.urls import path, include  # <-- ¡Asegúrate de que 'include' esté aquí!
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),

    # Esta es la línea clave.
    # Le dice a Django: "Para cualquier URL que empiece con 'api/',
    # busca las instrucciones en el archivo urls.py de la aplicación puntos_api".
    path('api/', include('puntos_api.urls')),
]

# Esto se mantiene igual para servir archivos de medios en desarrollo.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
