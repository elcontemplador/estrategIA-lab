# estrategIA lab

Repositorio público de la página **estrategIA lab**, el espacio en GitHub de la newsletter estrategIA para reunir prototipos, repositorios y proyectos prácticos vinculados a inteligencia artificial, política y gobierno.

## Qué es

estrategIA lab no sustituye a la newsletter ni a la página institucional de ALEPH. Su función es ordenar la parte más práctica y experimental del proyecto:

- repositorios comentados o presentados en estrategIA;
- prototipos creados con herramientas de IA;
- proyectos aplicados a comunicación pública, análisis político, gobierno y cultura institucional;
- enlaces a recursos complementarios de ALEPH, Substack y LinkedIn.

## Página publicada

La web está disponible en:

https://elcontemplador.github.io/estrategIA-lab/

La fuente única de la web es **`main/docs/`**. GitHub Pages publica esa carpeta mediante
el workflow [Validar y publicar LAB](.github/workflows/pages.yml), solo después de superar
las comprobaciones de archivos, enlaces, descargas y navegador. En Settings → Pages,
la fuente de publicación es **GitHub Actions**.

La rama `gh-pages` se conserva como historial de la publicación anterior; ya no es la
fuente activa. No se deben copiar cambios directamente a esa rama.

## Proyectos enlazados

- [Entre líneas](docs/entre-lineas/index.html) permite explorar extractos de estrategIA, comparar noticias, seguir temas por año y guardar un cuaderno local. Los archivos anuales se regeneran en el entorno editorial a partir de ediciones publicadas. Al actualizar, comprobar fechas, enlaces, secciones y la secuencia completa con `node tests/entre_lineas.cjs`. Las consultas y las notas no se envían a ningún servidor.

- [¿Quién gobierna la IA en Europa?](docs/atlas-ia-ue/index.html) permite comparar los 27 Estados de la UE a partir de fuentes oficiales. Incluye el [mapa en PNG](docs/atlas-ia-ue/Mapa_gobernanza_IA_UE27.png).

- [La legislatura de la inteligencia artificial](docs/legislatura-ia/index.html) reúne los cinco principios del número 165, la infografía original y preguntas para hacer balance de las decisiones de gobierno.

- Entre programas: comparación de propuestas electorales con referencias a las fuentes y dosier de IA: https://entre-programas-29n.elcontemplador.chatgpt.site/

- Los memes de estrategIA: archivo visual de 195 imágenes de 165 números, hasta el 169, con contexto, búsqueda y enlaces a la newsletter: https://elcontemplador.github.io/estrategIA-lab/memes/

- Renta básica en la era de la IA, monográfico sobre una posible transición hacia el postrabajo: https://elcontemplador.github.io/estrategIA-lab/renta-basica/
- El reto estrategIA, concurso de cultura general sobre IA: https://elcontemplador.github.io/reto-estrategia-ia/
- La ribera del Molino, demo municipal en 3D: https://ribera-estrategia.netlify.app/ribera/
- Archivo web de artículos principales en inglés: https://elcontemplador.github.io/estrategia-english/
- Archivo historIAs: https://elcontemplador.github.io/estrategIA-lab/historias/
- Guía de inteligencia artificial: https://elcontemplador.github.io/estrategIA-lab/que-es-la-ia/
- Ágora 2032, prototipo narrativo: https://elcontemplador.github.io/estrategIA-lab/agora2032/
- App estoica: https://github.com/elcontemplador/estoicismo_diario
- Analizador de discursos: https://github.com/elcontemplador/analizador-discurso-politico

## Trabajar en la web y publicar

Usa un clon de este repositorio público y edita los archivos de `docs/`. El entorno
editorial de la newsletter es un proyecto distinto: no copies sus corpus, borradores
ni carpetas `outputs/` a este repositorio.

Para servir la web en local, desde la raíz del repositorio:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Abre `http://127.0.0.1:8000/`. La web es estática; Python y Node solo son necesarios
para desarrollo y comprobaciones, no para sus visitantes.

Antes de integrar cambios en `main`, con Python 3.12 y Node 22:

```sh
npm ci --ignore-scripts
npx playwright install chromium
python -m pip install -r scripts/renta-basica-requirements.txt
python -m playwright install chromium
npx playwright install firefox webkit
python tests/validate_site.py
npm test
node tests/renta_basica_navigation.cjs --output qa/renta-basica-navigation
python tests/renta_basica.py --output qa/renta-basica
```

Las pruebas usan archivos locales o un servidor temporal y navegadores sin sesión personal.
Comprueban los recursos existentes, las fichas y filtros del archivo, las descargas,
las simulaciones, la adaptación móvil y la lectura de la guía sin JavaScript. No envían
formularios ni invocan servicios de IA. No equivalen a una auditoría integral de accesibilidad.

1. Abre una rama y un pull request hacia `main`.
2. Comprueba que el trabajo `validate` termina correctamente y revisa el cambio.
3. Al integrarlo en `main`, el workflow vuelve a validar, empaqueta `docs/` y lo publica.
4. Comprueba la web pública y el resultado de `deploy` en Actions.

Si una validación falla, no se ejecuta el despliegue. El entorno `github-pages` permite
publicar únicamente desde `main`. Para recuperar una versión anterior, revierte el
cambio en `main` y deja que el mismo procedimiento la compruebe y publique.

El cambio de publicación del 4 de septiembre de 2026 recuperó en `main/docs` la guía
que existía solo en `gh-pages` y preservó los archivos y PDF publicados.

## Monográfico de renta básica

La fuente canónica es [`docs/renta-basica/index.html`](docs/renta-basica/index.html).
El monográfico pide a los gobiernos estudiar seriamente la renta básica, la fiscalidad
y la protección social ante una posible transición hacia el **postrabajo**. Distingue
evidencia de pilotos, modelos, previsiones y propuestas de preparación.

El PDF y el Markdown de `docs/renta-basica/` se derivan del mismo HTML mediante
[`scripts/build_renta_basica_downloads.py`](scripts/build_renta_basica_downloads.py).
No se editan por separado. Al modificar el contenido, conserva los identificadores de
los apartados y las citas para mantener los enlaces internos y las referencias existentes.

Instala las dependencias y el navegador de desarrollo:

```sh
python -m pip install -r scripts/renta-basica-requirements.txt
python -m playwright install chromium
```

Regenera los descargables y ejecuta su comprobación específica desde la raíz del
repositorio. Sustituye `RUTA_A_EVIDENCIAS` por una carpeta de trabajo fuera de `docs/`;
`--output` guarda las evidencias, mientras el generador actualiza el PDF y el Markdown
en `docs/renta-basica/`:

```sh
python scripts/build_renta_basica_downloads.py --output RUTA_A_EVIDENCIAS/descargas
python tests/renta_basica.py --output RUTA_A_EVIDENCIAS/qa
```

Ambos comandos aceptan `--browser-channel msedge` para usar Microsoft Edge instalado.
La QA comprueba estructura, enlaces, descargables, controles, navegación, adaptación
móvil e impresión. Sus resultados no sustituyen la revisión editorial y visual.
La versión y la fecha se contrastan entre el HTML, sus metadatos y las descargas;
las comprobaciones no presuponen una edición concreta. La navegación se comprueba
además en Chromium, Firefox y WebKit con `tests/renta_basica_navigation.cjs`.

El workflow ejecuta ambas baterías antes de publicar y conserva sus informes y
capturas como el artefacto `renta-basica-qa` durante 14 días, también si una prueba
falla. WebKit automatizado no equivale a una prueba manual en Safari o iPhone.

El sitemap del LAB está en `https://elcontemplador.github.io/estrategIA-lab/sitemap.xml`.
El archivo `robots.txt` de este subdirectorio no gobierna el host de GitHub Pages:
los buscadores consultan el de la raíz del dominio. Queda pendiente enviar el sitemap
desde una propiedad verificada de Search Console o referenciarlo en la raíz, si se
controla. Disponer de un sitemap no garantiza la indexación.

## Canales de estrategIA

- Substack: https://estrategiabyaleph.substack.com/
- Suscripción: https://estrategiabyaleph.substack.com/subscribe
- LinkedIn Newsletter: https://www.linkedin.com/newsletters/estrategia-7201868200244834304/
- Archivo de artículos principales en inglés: https://elcontemplador.github.io/estrategia-english/
- Página en ALEPH: https://institucioneducativaaleph.com/investigacion-y-publicaciones/estrategia-newsletter-sobre-inteligencia-artificial-en-la-politica-y-el-gobierno-de-la-institucion-educativa-aleph/

## Autoría editorial

estrategIA fue creada y está dirigida por Fernando Nieto Lobato, editada por Pablo Martín Diez e impulsada por la Institución Educativa ALEPH.

## Licencia y cita

El contenido de este repositorio se publica bajo licencia Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0), salvo activos con condiciones propias documentadas en [atribuciones](docs/assets/ATTRIBUTIONS.md). Consulte `LICENSE` y `CITATION.cff` para los detalles de uso y citación. Los proyectos externos conservan sus respectivas licencias: consultar código público no concede automáticamente permiso para reutilizarlo.

## Portada y mantenimiento

La portada explica qué es estrategIA y cómo se relacionan la newsletter en Substack,
la presentación y los recursos de ALEPH y este laboratorio. Ese contexto permanece
visible antes del catálogo y conserva la mirada política y el propósito editorial.

Las fichas explican el propósito de los proyectos, con vistas previas, requisitos,
límites y acciones disponibles. El archivo web en inglés figura como proyecto de acceso
internacional a los artículos principales traducidos; su alcance se explica a la vista.
No contiene el resto de secciones de los números completos ni otra suscripción semanal.

El catálogo ofrece tres recorridos (entender, decidir y construir), un índice compacto y
filtros por tipo de proyecto y público. Cada ficha incluye una propuesta de uso didáctico,
con objetivo, duración orientativa y dos preguntas. Son sugerencias para adaptar al grupo,
no actividades cuya eficacia se haya comprobado en el aula. No amplían las licencias de
los materiales enlazados.

`docs/home.js` añade mejoras progresivas: filtra fichas e índice, anuncia el número de
resultados, permite restablecer el catálogo y revela cualquier ficha enlazada por un
recorrido aunque el filtro activo la oculte. También ajusta el margen de los enlaces internos
a la cabecera y limita el destacado del tercer aniversario a octubre de 2026, en la zona
horaria de Madrid. Al terminar el mes, el juego permanece en el catálogo. Sin JavaScript,
la promoción conserva su fecha explícita y todos los proyectos, enlaces y condiciones
siguen accesibles. No hay analítica ni llamadas a modelos de IA.

`data/projects.json` es la fuente editable de la clasificación, los recorridos, las
propuestas de uso, la nota de revisión y el historial de novedades. El HTML de las fichas
conserva sus descripciones, acciones y condiciones. Después de editar los datos, ejecuta:

```sh
python scripts/build_home.py
python -m unittest discover -s tests -p "test_build_home.py"
python tests/validate_site.py
npm test
```

El generador actualiza solo los bloques delimitados y los metadatos de las fichas;
comprueba que identificadores, títulos y orden coinciden con el HTML y los lanzamientos.
`python scripts/build_home.py --check` falla si la portada está desfasada sin escribirla.
El validador general y CI ejecutan esta comprobación. Para incorporar un proyecto,
añade su ficha HTML, su entrada en `projects.json` y la evidencia en `project-launches.json`.

La fecha y el alcance de revisión se introducen explícitamente en `projects.json`.
No son la fecha de creación o de publicación de cada proyecto ni se actualizan al generar
la página. La revisión de estructura y navegación del 17 de octubre no recertifica el
contenido de todos los proyectos ni sus enlaces externos.
Cada ficha muestra también el mes y año de su primera publicación accesible. Las fuentes
y los criterios están en `data/project-launches.json`. No cambie esa fecha al actualizar
un proyecto o incorporarlo al catálogo. En archivos, corresponde al lanzamiento de la web,
no a las fechas de sus contenidos. Mantenga el dato en el HTML de portada; la ficha de memes
lo recupera de ese JSON al ejecutar `scripts/build_memes.py`. Este script ejecuta después
el generador del catálogo para conservar la clasificación y la propuesta de uso de la ficha.
Conserve las capturas como vistas previas reales, los activos originales y sus atribuciones.
Se conserva la revisión de ocho fichas del 1 de octubre de 2026 y se distinguen las altas
de renta básica (2 de octubre) y del archivo de memes (15 de octubre).

## Mantener el archivo de memes

El catálogo editable, los criterios de selección y el proceso de actualización están en [data/memes/README.md](data/memes/README.md). Las fichas se generan con `python scripts/build_memes.py`; `node tests/memes.cjs` comprueba la galería, las fichas y la accesibilidad automática.
