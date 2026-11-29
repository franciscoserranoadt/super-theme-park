# Super Theme Park 🎢

Constructor de montañas rusas en 3D para Android (motor three.js r187, licencia MIT).

## Tipos de montaña rusa
- **Acero con loopings** · **Madera** (estructura en celosía y traqueteo) · **Invertida / colgada** (pies colgando)
- **Voladora / tumbada** (boca abajo, como Superman) · **Hiper / Giga** · **Lanzada** (motores lineales)
- **Lanzadera de ida y vuelta**: vía abierta, el tren vuelve marcha atrás por todo el recorrido (varias pasadas)

## Piezas
- Básicas: recta, curva (con peralte automático y pendiente), subir/bajar (hasta 120°), nivelar
- Colinas: subida de cadena, caída (también "más allá de la vertical"), colinas de airtime (y valles), top hat
- Inversiones: looping, sacacorchos, tonel cero G, Immelmann, vuelta en picado, ala de murciélago, hélice
- Especiales: lanzador (adelante o marcha atrás), frenos, propulsores, túnel, pico final, lanzador de retorno
- Cierre automático del circuito con frenos, deshacer/rehacer, editar cualquier pieza tocándola
- Opción de asientos mirando hacia atrás

## Física y valoración
Simulación real del tren (gravedad, rozamiento, aire, cadena, lanzadores, frenos), fuerzas G vertical y lateral,
airtime, y valoración de **emoción, intensidad y náuseas** con avisos si la atracción es demasiado bestia.

## Gráficos
Cielo con nubes procedurales, día y noche con luces y bloom, sombras, reflejos, lago con agua animada,
noria, tiovivo, torre de caída, pasajeros que levantan los brazos y 4 cámaras (primera fila, persecución, TV y libre).

## Código
El juego está en `src/` (un archivo por parte). `python3 src/build.py` genera `app/src/main/assets/game.js`.

## Actualización automática
La app descarga sola `index.html` y `game.js` de este repositorio cuando sube `version.txt`,
así que los cambios llegan sin instalar otra APK. Cada cambio en `main` compila la APK firmada
(siempre con la misma firma) en **Releases → "Super Theme Park (última versión)"**.
