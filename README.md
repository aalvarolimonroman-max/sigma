# Cara a cara

App web gratuita en español. Mide las proporciones de la cara con una foto, propone cortes de pelo y barba, y prepara un plan de entreno y comida con seguimiento.

- Las fotos y los datos se quedan en el navegador de cada persona. No hay cuentas ni servidor.
- Se puede instalar en el móvil y abrir sin conexión.
- Para mayores de 18 años. Las notas y los planes son estimaciones, no consejo médico.

## Abrirla en local

No necesita compilar nada:

```bash
python3 -m http.server 8000
```

Después abre `http://localhost:8000`.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `index.html`, `app.js` | Página, escáner de cara, plan y progreso |
| `measure.js` | Medidas y notas de la cara |
| `cuts.js` | Cortes de pelo y barbas |
| `plan.js`, `fig.js` | Rutinas y ejemplos animados |
| `body.js`, `fisico.js` | Modo Físico: cálculos y pantallas |
| `avatar.js` | Figura dibujada con otro peso |
| `sw.js`, `app.webmanifest` | Instalación y uso sin conexión |
| `vision.js`, `wasm.*`, `*.task` | MediaPipe y sus modelos (ver `LICENCIAS.txt`) |
