from django.db import models

class ProcesamientoImagen(models.Model):
    image = models.ImageField(upload_to='radiografias/')
    points = models.JSONField()
    creado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Procesamiento {self.id}"