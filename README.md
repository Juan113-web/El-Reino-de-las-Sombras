# ⚔️ El Reino de las Sombras

Videojuego de acción en tercera persona · **Noche 1: El Bosque del Miedo** · Jefe: **El Vigilante**.

**▶ Jugar en el navegador:** https://juan113-web.github.io/El-Reino-de-las-Sombras/

El proyecto tiene dos partes:

| Carpeta | Qué es |
|---|---|
| `docs/` | **Versión jugable en el navegador** (Three.js, sin instalar nada). Usa los modelos reales de Ian y El Vigilante del proyecto y las animaciones de El Vigilante (carrera, ataque, muerte). |
| `unity/` | **Proyecto original de Unity 3D** (Unity 2022.3.62f1 LTS), entrega académica de la Guía 9: scripts en C#, editor de escena, documentación y diseño (GDD). |

## Controles (versión web)
| Acción | Teclado y ratón | Mando |
|---|---|---|
| Mover | W A S D | Stick izquierdo |
| Cámara | Ratón (clic para capturar) | Stick derecho |
| Atacar | Clic izquierdo / J | X |
| Esquivar (invulnerable un instante) | Espacio | A |
| Parry | Q | B |
| Interactuar | E | Y |
| Pausa · Sonido | Esc · M | Start |

En celular aparecen un joystick y botones en pantalla.

## Cómo se juega
- Sigue el sendero de piedra hasta la arena. **El Vigilante** despierta al acercarte.
- Cuando se prepara (brilla en rojo) puedes **esquivar** el golpe o hacer **parry** en el momento justo: lo aturdes y le haces daño extra.
- Al 50 % de vida entra en **fase 2**: es más rápido y ataca antes.
- Rompe **cajas** (por contacto o con la espada): a veces sueltan vidas.
- Abre el **cofre** con E para conseguir el **Fragmento de Recuerdo**.
- Los **portales** violetas te teletransportan entre la entrada y la arena.
- Tienes 5 corazones. Si caes, pulsa R para reintentar.

Si el juego va lento en tu equipo, abre la página con `?lite` al final de la dirección (sin sombras y con menor resolución).

## Versión web: detalles técnicos
- Three.js (incluido en `docs/lib`, no depende de ningún CDN) con carga de modelos `.glb`.
- Los modelos FBX del proyecto de Unity se convirtieron a GLB y se optimizaron (de 6,8 MB × 3 animaciones a un solo archivo de 6 MB).
- Ian se anima de forma procedural (el modelo base es una malla rígida); El Vigilante usa sus animaciones originales.
- Mundo generado por código: bosque de pinos, ruinas, braseros con partículas y luz, lluvia, portales, cajas destructibles, cofre y efectos de combate.
- IA del jefe por estados: dormido → persecución → preparación (aviso) → ataque → recuperación / aturdido → muerte.
- Soporte de teclado, ratón, mando (Gamepad API) y pantalla táctil; sonidos generados con Web Audio.

## Proyecto de Unity
Abre `unity/` con Unity Hub y la versión **2022.3.62f1 LTS** (consulta `unity/README_ES.md` para los pasos completos y la lista de pruebas de la Guía 9).

### Archivos grandes que no están en este repositorio
GitHub no admite archivos de más de 100 MB (y el navegador, más de 25 MB), por lo que estos no se subieron:
- `ArtSource/base1juego.blend` (125 MB, escenario original de Blender).
- `Assets/Art/Animations/Hero/Jump.fbx`, `HeroDefend.fbx` y `HeroDeath.fbx` (26 MB c/u, animaciones de Ian).

Para recuperarlos usa **Git LFS** o una carpeta de Drive y colócalos en las mismas rutas antes de abrir el proyecto en Unity.

## Créditos
Animaciones tipo Mixamo y modelo de El Vigilante generado con Meshy AI; sujetos a los términos de cada servicio. Proyecto académico de Juan Sebastian Gutierrez Mayorga, Universidad Manuela Beltrán.
