# Servicio ML de Municipalidad Yau

La API FastAPI recibe documentos en `POST /classify/pdf` como campo multipart `file`. Extrae el texto con PyMuPDF y aplica OCR a las páginas con imágenes que carecen de texto nativo. La respuesta mantiene `paginas` y `extracto` e incluye `paginas_ocr`.

## Configurar OCR

Instala los datos de idioma de Tesseract en el entorno del servicio. En PowerShell, ajusta la ruta antes de iniciar el servicio:

```powershell
$env:TESSDATA_PREFIX = 'C:\tesseract\tessdata'
$env:ML_OCR_LANGUAGE = 'spa'
```

La ruta debe apuntar a la carpeta que contiene `spa.traineddata`. El idioma predeterminado es español. Los PDF con texto nativo pueden procesarse sin configurar OCR.

El servicio admite hasta 10 MB y 30 páginas por PDF. Devuelve 422 si el documento está protegido, supera el límite de páginas o no tiene texto legible. Devuelve 503 si una página escaneada requiere OCR y este no puede ejecutarse.
