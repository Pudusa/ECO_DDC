import numpy as np
import math as m

def calculate_graf_angles(points):
    punto_interseccion = points[1]
    punto_recta1_alpha = points[2]
    punto_recta1_beta = points[3]
    punto_recta2 = (points[0]['x'] + 100, points[1]['y'])
    vector1_alpha = [punto_recta1_alpha['x'] - punto_interseccion['x'], punto_recta1_alpha['y'] - punto_interseccion['y']]

    vector2_alpha = [punto_recta2[0] - punto_interseccion['x'], punto_recta2[1] - punto_interseccion['y']]

    # Calcular los ángulos de los vectores respecto al eje x
    angulo1_alpha = m.atan2(vector1_alpha[1], vector1_alpha[0])
    angulo2_alpha = m.atan2(vector2_alpha[1], vector2_alpha[0])

    # Calcular la diferencia de ángulos para obtener el ángulo entre las rectas
    angulo_alpha = abs(angulo1_alpha - angulo2_alpha)

    vector1_beta = [punto_recta1_beta['x'] - punto_interseccion['x'], punto_recta1_beta['y'] - punto_interseccion['y']]
    vector2_beta = [punto_recta2[0] - punto_interseccion['x'], punto_recta2[1] - punto_interseccion['y']]

    # Calcular los ángulos de los vectores respecto al eje x
    angulo1_beta = m.atan2(vector1_beta[1], vector1_beta[0])
    angulo2_beta = m.atan2(vector2_beta[1], vector2_beta[0])

    # Calcular la diferencia de ángulos para obtener el ángulo entre las rectas
    angulo_beta = abs(angulo1_beta - angulo2_beta)
    beta = m.degrees(angulo_alpha)
    alpha = m.degrees(angulo_beta)
    return alpha, beta


def classify_graf(alpha, beta):
    classification = ""
    if alpha > 60 and beta < 55:
        classification = "Normal"
    if alpha <= 59 and alpha >= 50 and beta >= 55 and beta <= 77:
        classification = "Inmaduro"
    if alpha <= 49 and alpha >= 43 and beta >= 55 and beta <= 77:
        classification = "Displasia"
    if alpha <= 49 and alpha >= 43 and beta > 77:
        classification = "Subluxación"
    if alpha < 43 and beta > 77:
        classification = "Luxación"
    return classification


def calculate_acetabular_index(points):
    punto_interseccion = points[3]
    punto_recta1 = points[1]
    punto_recta2 = (points[3]['x'], points[1]['y'])
    vector1 = [punto_recta1['x'] - punto_interseccion['x'], punto_recta1['y'] - punto_interseccion['y']]
    vector2 = [punto_recta2[0] - punto_interseccion['x'], punto_recta2[1] - punto_interseccion['y']]

    angulo1 = m.atan2(vector1[1], vector1[0])
    angulo2 = m.atan2(vector2[1], vector2[0])

    angulo = abs(angulo1 - angulo2)
    # index = 0
    index = m.degrees(angulo)
    return index


def classify_acetabular_index(index):

    if index <= 30:
        classification = "Normal"
    else:
        classification = "Displasia"
    return classification


def calculate_femoral_head_coverage(points):
    recta1 = (points[1]['x'] + 250, points[1]['y'])
    punto_int = (points[4]['x'], points[0]['y'])
    parte_sup = m.sqrt(((points[4]['x'] - punto_int[0]) ** 2) + ((points[4]['y'] - punto_int[1]) ** 2))
    parte_inf = m.sqrt(((points[5]['x'] - punto_int[0]) ** 2) + ((points[5]['y'] - punto_int[1]) ** 2))
    tamanho_total = m.sqrt(((points[4]['x'] - points[5]['x']) ** 2) + ((points[4]['y'] - points[5]['y']) ** 2))
    propor_sup = (parte_sup * 100) / tamanho_total
    print("Proporcion superior: ", propor_sup)
    propor_inf = (parte_inf * 100) / tamanho_total
    print("Proporcion inferior: ", propor_inf)
    coverage = propor_inf
    return coverage


def classify_femoral_head_coverage(coverage,age_months):
    classification = ""
    if coverage >= 50:
        classification = "Normal"
    if coverage >= 40 and coverage <= 49 and age_months <= 4 :
        classification = "Posible Displasia"
    if coverage >= 40 and coverage <= 49 and age_months > 4:
        classification = "Displasia"
    if coverage >= 10 and coverage <= 39:
        classification = "Subluxación"
    if coverage < 10:
        classification = "Dislocación"
    return classification