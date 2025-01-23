from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
import json
from PIL import Image, ImageDraw, ImageFont
from io import BytesIO

app = FastAPI()

@app.post("/process-points/")
async def process_points(image: UploadFile = File(...), points: str = File(...)):
    # Cargar la imagen utilizando Pillow
    image_data = await image.read()
    img = Image.open(BytesIO(image_data))

    # Cargar los puntos de la solicitud
    try:
        points_data = json.loads(points)  # Cargar los puntos desde el JSON
    except json.JSONDecodeError:
        return JSONResponse(content={"error": "Invalid JSON for points."}, status_code=400)

    # Dibujar los puntos en la imagen
    draw = ImageDraw.Draw(img)
    font = ImageFont.load_default()  # Usar font por defecto (puedes cambiarlo si lo deseas)

    for point in points_data:
        point_id = point["id"]
        x = point['x']
        y = point['y']

        # Dibujar el punto (círculo azul) y el id
        draw.ellipse([(x-5, y-5), (x+5, y+5)], outline="blue", fill="blue")  # Dibujar el punto
        draw.text((x+7, y-5), str(point_id), fill="white", font=font)  # Dibujar el ID

    # Guardar la imagen modificada
    output_image_path = "puntos.png"
    img.save(output_image_path)

    # Imprimir las coordenadas de los puntos en la consola
    for point in points_data:
        point_id = point["id"]
        x = point['x']
        y = point['y']
        print(f"Punto: {point_id}, Coordenadas: (X: {x}, Y: {y})")

    return JSONResponse(content={"message": "Image processed and saved successfully.", "output_image": output_image_path})

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="localhost", port=8000)