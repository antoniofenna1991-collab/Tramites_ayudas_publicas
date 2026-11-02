"""Genera apps/web/public/municipios.json a partir del diccionario de municipios del INE.

Uso: python -I scripts/generar-municipios.py diccionarioAA.xlsx apps/web/public/municipios.json
Fuente: https://www.ine.es/daco/daco42/codmun/diccionarioAA.xlsx
"""

import json
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
MINIMO_MUNICIPIOS = 8000


def filas(ruta):
    with zipfile.ZipFile(ruta) as xlsx:
        compartidas = []
        if "xl/sharedStrings.xml" in xlsx.namelist():
            raiz = ET.fromstring(xlsx.read("xl/sharedStrings.xml"))
            for si in raiz.findall("m:si", NS):
                compartidas.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
        hoja = ET.fromstring(xlsx.read("xl/worksheets/sheet1.xml"))
        for fila in hoja.iter(f"{{{NS['m']}}}row"):
            celdas = {}
            for celda in fila.findall("m:c", NS):
                columna = re.match(r"[A-Z]+", celda.get("r")).group()
                valor = celda.find("m:v", NS)
                en_linea = celda.find("m:is", NS)
                if en_linea is not None:
                    texto = "".join(t.text or "" for t in en_linea.iter(f"{{{NS['m']}}}t"))
                elif valor is None:
                    continue
                elif celda.get("t") == "s":
                    texto = compartidas[int(valor.text)]
                else:
                    texto = valor.text
                celdas[columna] = texto.strip()
            yield celdas


def nombre_natural(nombre):
    """Convierte "Hospitalet de Llobregat, L'" en "L'Hospitalet de Llobregat"."""
    resultado = []
    for parte in nombre.split("/"):
        base, separador, articulo = parte.rpartition(", ")
        if separador and len(articulo) <= 4:
            union = "" if articulo.endswith("'") else " "
            parte = f"{articulo}{union}{base}"
        resultado.append(parte)
    return "/".join(resultado)


def main(entrada, salida):
    columnas = None
    municipios = []
    for fila in filas(entrada):
        if columnas is None:
            valores = {v.upper(): k for k, v in fila.items()}
            if {"CPRO", "CMUN", "NOMBRE"} <= valores.keys():
                columnas = valores
            continue
        provincia = fila.get(columnas["CPRO"], "")
        municipio = fila.get(columnas["CMUN"], "")
        nombre = fila.get(columnas["NOMBRE"], "")
        if provincia and municipio and nombre:
            codigo = provincia.zfill(2) + municipio.zfill(3)
            municipios.append([codigo, nombre_natural(nombre)])

    if len(municipios) < MINIMO_MUNICIPIOS:
        sys.exit(f"Solo se han leído {len(municipios)} municipios: revisa el archivo.")
    if len({codigo for codigo, _ in municipios}) != len(municipios):
        sys.exit("Hay códigos de municipio repetidos: revisa el archivo.")

    municipios.sort(key=lambda m: m[0])
    with open(salida, "w", encoding="utf-8", newline="\n") as archivo:
        json.dump(municipios, archivo, ensure_ascii=False, separators=(",", ":"))
        archivo.write("\n")
    print(f"{len(municipios)} municipios escritos en {salida}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
