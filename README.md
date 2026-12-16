# Clorofila · Cuidado de plantas

**Demo en línea:** https://valentindg2506.github.io/Clorofila/ · [Wireframes](https://valentindg2506.github.io/Clorofila/docs/wireframes.html)

Aplicación web para organizar el riego y los cuidados de las plantas de casa. Dice qué plantas toca regar hoy, guarda la colección con sus necesidades y lleva un diario de cuidados. Se maneja con ratón, con teclado o **con la voz** («riega la monstera», «¿qué toca regar hoy?»).

Es el proyecto de la **Unidad 4 de Desarrollo de Interfaces (2.º DAM): diseño de interfaces gráficas**. Está pensada para demostrar en la práctica usabilidad (ISO 9241), accesibilidad (WCAG 2.2 AA), medición de la experiencia de usuario, prototipado, estructura, aspecto, elementos interactivos y secuencia de control.

## Cómo ejecutarlo

Los módulos de JavaScript necesitan un servidor local:

```bash
python3 -m http.server 8090
```

Después abre `http://localhost:8090`. Funciona en cualquier navegador actual y no necesita compilar nada ni instalar dependencias. El **control por voz** necesita Chrome o Edge (son los que reconocen voz) y conexión a internet; en otros navegadores las órdenes se pueden escribir. La fuente Atkinson Hyperlegible se carga de Google Fonts; sin conexión se usa la fuente del sistema.

La primera vez se cargan **9 plantas de ejemplo**, con fechas relativas al día de hoy para que siempre haya riegos pendientes. Para volver a ellas: *Archivo › Restablecer datos de ejemplo…*

### Pruebas

```bash
npm test
```

Son 36 pruebas unitarias (`node --test`, sin dependencias) de la lógica pura: cálculo de contraste y validación de temas, reglas del formulario, estados del formulario, riegos, filtros, importación, métricas y el intérprete de órdenes de voz.

## Qué hace

| Pantalla | Para qué sirve |
|---|---|
| **Hoy** | Portada editorial de invernadero, ronda de cuidados y ficha botánica viva. Arrastra la regadera sobre la planta o pulsa el botón accesible; la estimación de hidratación se calcula con el último riego y su frecuencia. Gira el ejemplar, simula la luz del rincón y pulsa un día de la agenda para ver sus cuidados. |
| **Mis plantas** | Herbario visual en tarjetas ilustradas, con buscador y filtros. Desde cada tarjeta se abre la ficha de consulta, se riega o se editan los datos. |
| **Mapa del hogar** | Plano visual por ambientes. Arrastra una planta o usa su selector para cambiarla entre interior, terraza y jardín; el traslado se puede deshacer. |
| **Ficha de planta** | Consulta independiente del formulario: reúne datos, condiciones, cuidados extra, notas e historial reciente. Incluye acceso a editar y un botón para registrar el riego. |
| **Nueva planta / Editar** | Formulario por secciones con validación en tiempo real y protección de cambios sin guardar. La ficha de consulta y el formulario tienen rutas y tareas separadas. |
| **Diario** | Tabla con cada riego, abonado y alta, filtrable por planta y por actividad. |
| **Informe** | Métricas de usabilidad, cuestionario de satisfacción, auditoría de contraste y editor de temas. |
| **Guía de estilos** | El mockup de alta fidelidad dentro de la propia app: tokens, tipografía, iconos y estados de cada control. |
| **Panel de voz** | Se abre con «Hablar» (<kbd>Alt+H</kbd>) desde cualquier pantalla: muestra el estado, lo que ha oído, la confianza y la respuesta. |

## Interfaz natural: control por voz

Además de ratón y teclado, Clorofila se maneja hablando. Se aplican los criterios de la unidad de interfaces naturales:

- **La interfaz, separada de la lógica.** `js/logica/interpreteVoz.js` convierte texto en una *intención* (`REGAR`, `ELIMINAR`, `CONSULTAR_HOY`…) sin saber nada del micrófono ni de la pantalla, así que se prueba con frases escritas (11 pruebas en `tests/voz.test.js`). `js/interfaz/voz.js` solo se ocupa del micrófono, el panel y la voz sintetizada.
- **Órdenes con lenguaje natural.** Se entienden variantes («riega la monstera», «he regado la monstera», «dale agua a la monstera») y la planta se reconoce por su nombre o por su especie. Si la transcripción tiene una errata («monstra»), se encuentra igual, pero baja la confianza.
- **Estados visibles en todo momento**: `INACTIVO` → `ESCUCHANDO` → `PROCESANDO` → `CONFIRMACION` → `EJECUTADO` / `ERROR`. Cada uno tiene su color, icono y texto, y el panel muestra lo que se ha oído y la confianza.
- **Confianza y confirmación.** Si la confianza baja del 80 % (la del reconocedor por la calidad de la coincidencia), no se ejecuta nada: se pregunta «¿Quieres regar «Monstera del salón»?», y se responde con «sí» o «no», por voz o con botones.
- **Lo irreversible se confirma en la pantalla.** «Elimina el limonero» nunca borra solo por voz: abre el diálogo modal de confirmación. La voz sirve para iniciar la acción y la pantalla para confirmarla.
- **Ambigüedad, sin elegir al azar.** Si dos plantas encajan («la monstera» con dos monsteras), pide el nombre completo.
- **Errores recuperables.** No haber oído nada, no tener micrófono, que el permiso esté bloqueado, no tener red, no entender la orden… Cada caso tiene su mensaje y propone qué hacer; el flujo nunca se queda bloqueado.
- **Varias transcripciones.** Se piden 3 alternativas al reconocedor y se queda con la que mejor se entiende, para resistir el ruido.
- **Privacidad.** El micrófono solo se activa al pulsar «Hablar» (pulsar para hablar) y se para al acabar la frase. La primera vez, un aviso explica qué se hace con la voz: no se graba ni se guarda audio, y el reconocimiento lo hace el servicio del navegador. El permiso se puede retirar en Preferencias.
- **Respuesta por varios canales.** Las respuestas se ven en el panel, se anuncian al lector de pantalla y se dicen en voz alta (síntesis de voz, que se puede desactivar).
- **Alternativa accesible.** Todo lo que se hace por voz tiene su botón y su atajo. Además, el panel tiene un campo para **escribir la orden**, que pasa por el mismo intérprete: sirve en navegadores sin reconocimiento de voz, en sitios con ruido o para quien no puede hablar.
- **Medida.** «Dar una orden por voz» es una tarea más en el Informe, con su tasa de éxito, su tiempo y sus errores (órdenes no entendidas).

| Di | Qué hace |
|---|---|
| «Riega la albahaca» / «He regado el helecho» | Anota el riego |
| «Riega todas» | Riega todas las pendientes |
| «¿Qué toca regar hoy?» | Lo dice en voz alta y abre Hoy |
| «Abona la orquídea» | Anota el abonado |
| «Busca aloe» | Filtra Mis plantas |
| «Edita el limonero» · «Nueva planta» · «Guarda» | Formulario |
| «Elimina el aloe» | Pide confirmación en pantalla |
| «Deshaz» | Deshace lo último |
| «Ve al diario» · «Tema oscuro» | Navegación y aspecto |
| «Ayuda» | Lista de órdenes |

## Cómo cumple la unidad

### 1 · Usabilidad y accesibilidad (ISO 9241 y WCAG 2.2)

Los 7 principios del diálogo de ISO 9241-110 se traducen así:

| Principio | En Clorofila |
|---|---|
| Adecuación a la tarea | La pantalla de inicio es la tarea diaria (regar): un clic por planta, o «Regar las 4» de golpe. |
| Autodescripción | Cada campo tiene una ayuda debajo; cada opción desactivada explica por qué lo está. |
| Conformidad con las expectativas | Menús en el orden convencional, Ctrl+S guarda, Ctrl+Z deshace y Esc cierra. |
| Facilidad de aprendizaje | Los atajos aparecen junto a cada comando. Hay un panel de ayuda contextual y una lista de atajos (Ctrl+/). |
| Controlabilidad | Deshacer las acciones reversibles; Cancelar en todo diálogo; los avisos se pueden cerrar y no desaparecen mientras el usuario los está leyendo. |
| Tolerancia a errores | Prevención (campos que no admiten caracteres no válidos, fechas acotadas), mensajes que explican cómo corregir y confirmación de lo irreversible. |
| Personalización | Tres temas, editor de temas, vista cómoda o compacta, tamaño del texto y animaciones reducidas. |

Los criterios WCAG 2.2 concretos que se verifican:

| Criterio | Cómo se cumple | Dónde |
|---|---|---|
| **1.4.3** Contraste de texto 4,5:1 | Cada tema se valida antes de aplicarse; si una combinación no llega, se rechaza. | `js/logica/temas.js` |
| **1.4.11** Contraste no textual 3:1 | Bordes de campos, silueta del botón y anillo de foco frente a los colores que tienen al lado. | `PARES` en `temas.js` |
| **1.4.1** El color no es el único canal | El estado del riego, los errores y la selección llevan icono y texto además del color. | `insigniaRiego()`, `.campo__error` |
| **1.3.1** Información y relaciones | Cada `label` está asociado a su campo; hay `fieldset`/`legend` en los grupos y tablas con `caption` y `scope`. | Vistas |
| **2.1.1** Todo con teclado | Barra de menús, submenús, menú contextual (Mayús+F10), barra de herramientas y diálogos. | `js/interfaz/menu.js` |
| **2.4.7** Foco visible | Anillo de dos tonos con `:focus-visible` (contorno oscuro y sombra clara). | `css/base.css` |
| **2.4.11** Foco no oculto *(nuevo en 2.2)* | `scroll-padding` para que la barra de acciones fija no tape el campo activo. Los avisos se colocan por encima de esa barra. | `css/base.css`, `disposicion.css` |
| **2.5.8** Tamaño del objetivo *(nuevo en 2.2)* | Zonas pulsables de al menos 44 px (`--area-tactil`). | `css/tokens.css` |
| **2.2.1** Tiempo ajustable | El aviso se detiene mientras el ratón está encima o tiene el foco. | `avisar()` en `dialogos.js` |
| **3.3.1 / 3.3.3** Identificar el error y sugerir | «La frecuencia debe estar entre 1 y 60 días. Si la riegas menos a menudo, pon 60.» | `js/logica/validacion.js` |
| **4.1.2** Nombre, función y estado | `aria-pressed` (selección), `aria-checked` (switch y opciones de menú), `aria-expanded`, `aria-disabled` con motivo, `aria-keyshortcuts`. | Interfaz |
| **4.1.3** Mensajes de estado | Una región `aria-live` anuncia los cambios; los fallos de guardado van con `role="alert"`. | `index.html` |

### 2 · Medidas de usabilidad y auditoría

- **Métricas ligadas a tareas** (`js/logica/metricas.js`). Para dar de alta, editar, eliminar y regar se registran la tasa de éxito, el tiempo medio y los errores por intento. Con esos datos el Informe escribe una interpretación automática, por ejemplo «Tasa baja: revisar la navegación o los mensajes». Las métricas se pueden exportar en JSON.
- **Cuestionario breve de satisfacción**: 3 preguntas en escala de 1 a 5, con media por pregunta.
- **Validación de contraste por código**: el equivalente web del `ContrastUtils` de la unidad. `validarTema()` lanza un `ErrorContraste` si algún par no llega a 4,5:1 (texto) o 3:1 (no texto). Se puede probar en *Informe › Editor de temas › Probar el tema «Pastel»*, que se rechaza con la lista de sus 8 fallos.
- **Auditoría automática con axe-core 4.10** sobre las 6 vistas principales en los 3 temas (18 combinaciones; no incluye las nuevas vistas Mapa ni Ficha), con el panel de voz abierto y las reglas `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa` y `best-practice`: **0 infracciones**. Cada tema se audita cargando la página desde cero: si se cambia el tema y se audita en el mismo momento, axe mide colores a mitad de la transición. La auditoría encontró cuatro problemas que se corrigieron:
  1. La barra de herramientas estaba fuera de una región (*landmark*).
  2. Dos regiones de la guía de estilos tenían el mismo nombre.
  3. `aria-checked` y `aria-pressed` quedaban vacíos cuando valían `false`.
  4. Un fallo de contraste en la vista previa del tema «Pastel». Este es intencionado: es el tema que se muestra para enseñar el rechazo.
- **Revisión manual** con teclado y pantalla de móvil. La herramienta automática no puede juzgar si un texto se entiende; por eso cada mensaje se redactó para que diga qué falla y qué hacer.

### 3 · Wireframes y mockups

- **Wireframes** en [`docs/wireframes.html`](docs/wireframes.html): baja fidelidad en grises con anotaciones numeradas. Hay cuatro: estructura común y Hoy, Mis plantas, formulario y móvil.
- **Mockup de alta fidelidad**: la **Guía de estilos** (`#/estilos`). Muestra la paleta con sus ratios, la escala tipográfica, los iconos, los 8 estados de un botón, los 4 estados de un campo, la tabla de selección de controles y la escala de espaciado. Se pinta con el tema activo, así que sirve de mockup de los tres temas. La portada Hoy utiliza fotografía botánica propia, riego por arrastre con alternativa de botón, simulador de luz, medidor de hidratación y agenda seleccionable de siete días.
- **Diseño adaptable**: puntos de corte en `rem` (crecen con el tamaño del texto) y unidades relativas. En móvil la barra de menús se sustituye por un menú ⋮, aparece una barra inferior y los filtros se apilan.

### 4 · Estructura: navegación, diálogos, atajos y menús

- **Navegación por tareas**: Hoy, Mis plantas, Diario e Informe; la sección actual se marca con `aria-current`. Hay migas de pan en el formulario.
- **Una acción, un nombre**: todas las acciones están en un único registro (`js/interfaz/acciones.js`). El menú, la barra de herramientas, los atajos y el menú contextual llaman a la misma función, con la misma etiqueta y las mismas reglas.
- **Diálogos según la gravedad**:
  - *Modal* (`<dialog>`) solo para lo irreversible: eliminar, sustituir la colección, descartar cambios. Lleva un título claro, la consecuencia concreta («se borrarán sus 5 registros»), y el foco empieza en Cancelar.
  - *No modal* para la ayuda contextual: un panel lateral con el que se puede seguir trabajando.
  - *Aviso breve con Deshacer* para lo reversible: regar, abonar y guardar.
- **Atajos de teclado** visibles junto a cada comando, que no cambian el sentido de los habituales y validan igual que el botón:

  | Teclas | Acción |
  |---|---|
  | F10 | Ir a la barra de menús |
  | Alt+N | Nueva planta |
  | Alt+B | Buscar planta |
  | Alt+R | Regar la planta seleccionada |
  | Alt+H | Hablar: dar una orden por voz |
  | Ctrl+S | Guardar (mismas validaciones que el botón) |
  | Ctrl+Z | Deshacer (dentro de un campo de texto mantiene su función habitual) |
  | Supr | Eliminar la planta seleccionada (siempre con confirmación) |
  | Ctrl+/ | Lista de atajos |
  | Mayús+F10 o tecla Menú | Menú contextual de la planta con el foco |
  | Esc | Cerrar el menú, el diálogo o el panel |

- **Menús**:
  - Orden convencional: Archivo · Edición · Ver · Plantas · Ayuda.
  - Como máximo **2 niveles** (Ver › Tema, Archivo › Exportar) y menos de 10 entradas por menú, agrupadas con separadores.
  - Convenciones: **…** cuando la opción abre algo que pide más datos, **▸** para los submenús, **✓** para las opciones que se activan y desactivan, **●** para las excluyentes y el atajo a la derecha.
  - **Mnemónicas** subrayadas y sin repetir dentro de cada menú.
  - Las opciones **no disponibles se desactivan, no se ocultan**, y explican el motivo («Primero selecciona una planta…»).
  - El menú contextual solo incluye acciones sobre la planta concreta, y nunca es la única forma de llegar a ellas.

### 5 · Aspecto: color, tipografía, iconos y distribución

- **Tokens de diseño** (`css/tokens.css`): `--color-primario`, `--color-error`, `--texto-titulo`, `--espacio-md`… La vista compacta solo cambia los tokens de espaciado.
- **Paleta con intención**: tierra cálida para las superficies, verde de hoja para las acciones, amarillo solar para los cuidados y cuatro colores semánticos (éxito, aviso, error, información). El estado deshabilitado tiene colores propios en vez de opacidad, porque la opacidad baja el contraste.
- **Tipografía**: Atkinson Hyperlegible, creada para la baja visión, con tamaños en `rem`; una serif de sistema aporta contraste editorial a los titulares de Hoy y las fichas del herbario. Los textos son cortos y los títulos describen lo que hay debajo.
- **Iconos** de un único estilo (trazo de 24 px y grosor 2), siempre acompañados de su etiqueta. El único botón que solo tiene icono (⋮) lleva un nombre accesible: «Más acciones para «Monstera»».
- **Distribución**:
  - El formulario está dividido en 4 secciones numeradas.
  - La acción principal va al final y la destructiva queda separada a la izquierda.
  - La proximidad agrupa los datos de cada tarjeta.

### 6 · Elementos interactivos: affordance, estados y elección del control

- **Estados de cada control**: normal, hover, foco, pulsado, deshabilitado, cargando («Guardando…»), éxito («Guardada ✓») y error («Reintentar»). Todos se definen en `css/componentes.css` y se pueden ver en la guía de estilos.
- **Control según el contexto**:
  - casillas para los cuidados, que son independientes;
  - botones de opción para la ubicación (3 opciones excluyentes);
  - lista desplegable para la categoría (12 opciones);
  - interruptores con efecto inmediato en Preferencias;
  - controles deslizantes para la luz y el tamaño del texto, donde importa más la posición que el valor exacto.

### 7 · Secuencia de control: flujo, errores y respuesta

- **Guiar → validar → procesar → responder.** El formulario valida cada campo al salir de él y vuelve a validar todo antes de guardar. Muestra «Guardando…» con el botón bloqueado para evitar dobles envíos, y al terminar confirma o explica el error.
- **Un único método centraliza los estados**: `EstadoFormulario` (EDITANDO, VALIDANDO, GUARDANDO, GUARDADO, ERROR) y `presentacion(estado)`, con un `switch` que cubre todos los casos. Es el equivalente del `cambiarEstado()` de la unidad (`js/logica/estadoFormulario.js`).
- **Prevención antes que corrección**:
  - el campo de frecuencia no admite letras;
  - las fechas no pueden ser futuras, y el último riego no puede ser anterior a la fecha de adquisición (`min` y `max` dinámicos);
  - no se puede registrar dos veces el riego del mismo día;
  - al editar, «Guardar» se activa solo cuando hay cambios;
  - antes de salir con cambios sin guardar se pide confirmación, también al cerrar la pestaña.
- **Probar los errores**: en *Informe › Herramientas de prueba* hay un interruptor que hace fallar el siguiente guardado, para ver el estado de error y el botón «Reintentar».
- **Retroalimentación**:
  - inmediata: el botón cambia nada más pulsarlo;
  - posterior: el aviso con Deshacer;
  - progresiva: el indicador de carga;
  - para lector de pantalla: los anuncios en la región `aria-live`.

## Estructura del código

```
index.html              estructura y regiones (landmarks)
assets/
  invernadero-editorial.png fotografía original para la portada Hoy
  monstera-interactiva.png ilustración transparente para la ficha viva
css/
  tokens.css            tokens de diseño
  base.css              tipografía, foco de dos tonos y utilidades de accesibilidad
  componentes.css       controles y todos sus estados
  disposicion.css       distribución y puntos de corte
js/
  main.js               arranque
  logica/               lógica pura, probada con node --test
    contraste.js          luminancia y ratio WCAG
    temas.js              temas, auditoría y validarTema()
    validacion.js         reglas del formulario con mensajes que dicen cómo corregir
    estadoFormulario.js   estados del formulario y su presentación
    metricas.js           métricas de tareas y satisfacción
    interpreteVoz.js      texto → intención, con confianza (sin micrófono ni DOM)
    datos.js              modelo, fechas, filtros y datos de ejemplo
  nucleo/               estado de la app, preferencias, enrutador, plantillas seguras e iconos
  interfaz/             acciones, menús, barra de herramientas, atajos, diálogos, ayuda y voz (voz.js)
  vistas/               Hoy, Mis plantas, Mapa, Ficha botánica, Formulario, Diario, Informe y Guía de estilos
docs/wireframes.html    wireframes de baja fidelidad
tests/                  pruebas unitarias
```

Decisiones de calidad del código:

- **Separación por capas**: la lógica no toca el DOM, así que se prueba sin navegador.
- **Plantillas seguras**: la plantilla `html` escapa todo lo que se interpola, así que un nombre de planta no puede inyectar HTML.
- **Estado inmutable**: los cambios se hacen sobre una copia; así funciona Deshacer.
- **Nada externo salvo la fuente**: no hay *frameworks* ni dependencias en ejecución.
