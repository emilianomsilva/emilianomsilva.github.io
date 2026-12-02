# Dr. Emiliano M. Silva — Professional Website & Typst CV

![Zola](https://img.shields.io/badge/Zola-0.23%2B-0F1F33?style=flat-square&logo=rust&logoColor=white)
![Typst](https://img.shields.io/badge/Typst-Multilingual%20CV-239DAD?style=flat-square&logo=typst&logoColor=white)
![Sass](https://img.shields.io/badge/Sass-SCSS-CC6699?style=flat-square&logo=sass&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live-222222?style=flat-square&logo=github&logoColor=white)
![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20PT%20%7C%20ES-937C00?style=flat-square)

Multilingual personal website and automated Typst CV pipeline for **Emiliano M. Silva**, focused on sustainable mining & metallurgy, mercury-free gold recovery, ASGM process diagnostics, environmental geochemistry, and mine-waste valorization.

## Academic Homepage

The main homepage (`/`, `/pt/`, `/es/`) is research-first and organized into six sections:

1. **Profile** — identity, availability, career highlights, and an interactive Three.js 3D globe (`static/js/globe.js`) highlighting international experience (Brazil, Colombia, Suriname, Canada)
2. **Research Axes** — Diagnostics, Intervention, and Transformation
3. **Selected Publications** — peer-reviewed journal articles with DOI links
4. **Experience & Global Footprint** — filterable research, professional/leadership, and teaching timeline
5. **Education & Technical Expertise** — academic credentials, scholarships & grants, methods, and languages
6. **Contact** — direct academic channels and contact form

The academic homepage intentionally does **not** link to the real-estate microsite.

## Real-Estate Microsite

An independent real-estate portfolio (`Casa Bem Feita`) is preserved with its own dedicated styling (`sass/real-estate.scss`) and templates (`templates/real-estate/`):

- `/real-estate/` (English)
- `/pt/real-estate/` (Português)
- `/es/real-estate/` (Español)

Backward-compatible `/en/` and `/en/real-estate/` redirect stubs are also kept under `static/en/`.

## Stack

- **Zola** static site generator + Tera templates
- **SCSS** compiled natively by Zola (`sass/main.scss` & `sass/real-estate.scss`)
- **Three.js** interactive 3D globe (`static/vendor/three.module.min.js`)
- **TOML** structured data (`data/*.toml`) and translations (`config.toml`)
- **Typst** single-source multilingual CV (`static/cv/source/CV_EmilianoSilva.typ` → `CV_EmilianoSilva_{EN,PT,ES}.pdf`)
- **GitHub Actions** (`.github/workflows/deploy.yml`) compiling CVs + building Zola + deploying to GitHub Pages

## Development & Build

Local development server with live reload:

```bash
zola serve
```

Full local build (compiles `EN`, `PT`, `ES` Typst CVs + runs `zola check` + `zola build` into `public/`):

```bash
./build.sh
```

## Key Files

- `config.toml` — site configuration, metadata, and `en` / `pt` / `es` translations
- `build.sh` — local build script for Typst CVs and Zola
- `.github/workflows/deploy.yml` — CI/CD workflow for GitHub Pages
- `templates/base.html` & `templates/index.html` — academic shell and homepage
- `templates/real-estate/` — independent real-estate list & property templates
- `sass/_tokens.scss`, `_shell.scss`, `_sections.scss`, `_three.scss`, `main.scss`, `real-estate.scss` — styling
- `data/*.toml` — structured academic & real-estate datasets
- `static/js/shell.js`, `static/js/globe.js`, `static/js/real-estate.js` — interactive shell, 3D globe, and gallery lightbox
- `static/cv/source/` — Typst CV source, BibTeX (`publications.bib`), and generated PDFs (`CV_EmilianoSilva_{EN,PT,ES}.pdf`)
