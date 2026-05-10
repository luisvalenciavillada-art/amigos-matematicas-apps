# amigos-matematicas-apps
Apps con juegos para el - Álbum Amigos de las Matemáticas -
# Amigos de las Matemáticas — apps de juegos

Colección de **juegos web** pensados para complementar el álbum escolar **Amigos de las Matemáticas** (láminas y códigos según el proyecto del colegio).

Cada carpeta es una **app independiente** (HTML, CSS, JavaScript). No requiere servidor propio: puede publicarse con **GitHub Pages** u otro hosting estático.

---

## Juegos incluidos

| Juego | Carpeta | Descripción breve |
|--------|---------|-------------------|
| Romanos Kids | [`numeros-romanos/`](./numeros-romanos/) | Práctica y modo juego con números romanos |
| Mixtos | [`mixtos/`](./mixtos/) | *(Agregar cuando esté subida la carpeta)* |
| Más juegos | — | Se irán sumando filas en esta tabla |

---

## Cómo abrir un juego en local

1. Cloná o descargá este repositorio.
2. Entrá a la carpeta del juego (ej. `numeros-romanos`).
3. Abrí **`index.html`** con el navegador, o usá un servidor local simple si tu navegador bloquea algunos recursos al abrir por `file://`.

---

## Publicación con GitHub Pages

1. En el repo: **Settings → Pages**.
2. **Source:** rama `main` (o la que uses), carpeta **`/ (root)`**.
3. Tras unos minutos, la URL base será:

   `https://<tu-usuario>.github.io/amigos-matematicas-apps/`

4. Cada juego queda en una subruta, por ejemplo:

   `https://<tu-usuario>.github.io/amigos-matematicas-apps/numeros-romanos/`

Reemplazá `<tu-usuario>` por tu nombre de usuario de GitHub.

---

## Estructura del repositorio

```text
amigos-matematicas-apps/
├── README.md                 ← este archivo (índice en la portada del repo)
├── .gitignore                ← opcional: ignorar OS, node_modules, etc.
├── numeros-romanos/          ← Romanos Kids (index.html, js/, styles.css, …)
├── mixtos/                   ← segunda app
└── …                         ← más carpetas por juego
```

Regla práctica: **una carpeta = un juego**, con su propio `index.html` en la raíz de esa carpeta.

---

## Convenciones sugeridas

- Nombres de carpeta en **minúsculas** y con **guiones** (`numeros-romanos`, no espacios).
- Incluir en cada juego las carpetas **`images/`**, **`sounds/`**, **`assets/`** si las usa, para que online no falten archivos.
- Si cambiás una imagen con el mismo nombre, conviene **versionar la URL** en HTML (`archivo.png?v=3`) para evitar caché vieja en los navegadores.

---

## Licencia y uso

*(Opcional: indicá si el material es solo para tu institución, CC BY-NC, etc.)*

---

## Contacto / créditos

*(Opcional.)*
