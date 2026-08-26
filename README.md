# Cielo ◐

Una app del tiempo minimalista donde el fondo respira el clima real: el degradado y las partículas (lluvia, nieve, niebla, luz) cambian según la condición meteorológica y la hora del lugar consultado.

**[Ver demo](#)** · HTML / CSS / JS puro, sin dependencias ni build.

## Características

- Búsqueda de ciudades y detección de ubicación (geolocalización del navegador)
- Condición actual con temperatura, sensación térmica y una franja de datos estilo METAR (viento, humedad, presión, UV, visibilidad)
- Pronóstico por horas (24h) y por 7 días con rango de temperaturas
- Fondo dinámico: degradado y partículas animadas que cambian con la condición real y la hora del día
- Totalmente responsive, con soporte de `prefers-reduced-motion`

## Datos

Usa la API gratuita de [Open-Meteo](https://open-meteo.com/) (pronóstico + geocodificación), que no requiere clave de API ni registro.

## Uso local

No hace falta instalar nada. Basta con abrir `index.html` en el navegador, o servirlo con cualquier servidor estático:

```bash
python3 -m http.server 8000
# luego visita http://localhost:8000
```

## Desplegar en GitHub Pages

1. Sube este repositorio a GitHub.
2. Ve a **Settings → Pages**.
3. En "Source", selecciona la rama `main` y la carpeta `/ (root)`.
4. Guarda y espera unos minutos: tu app estará en `https://tu-usuario.github.io/tu-repo/`.

## Estructura

```
├── index.html
├── style.css
├── script.js
└── README.md
```

## Licencia

MIT
