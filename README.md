# Jonah Engelmann Portfolio

This is the source code for my personal portfolio website, built with **Flask**, **Jinja**, and vanilla web technologies (HTML, CSS, JS).  
It showcases my experience, featured projects, and contact information.

🌐 **Live Deployment:** [jonahengelmann.com](https://jonahengelmann.com)

---

## 🚀 Features

- **Editorial design**: Instrument Serif headlines, Inter body text, a paper-and-ink palette with one accent color, and a matching dark mode.
- **Content in YAML**: experience, projects, publications and the About section all live in `data/`, so updates never touch HTML.
- **Motion**: line-by-line headline reveals, scroll-triggered fades and image reveals, light parallax, a scrolling marquee and a circular theme-switch animation (all turned off for visitors who prefer reduced motion).
- **Interactions**: custom cursor, magnetic buttons, a project index with a cursor-following image preview, a slide-in project panel with "next project", expandable details, copy-to-clipboard for email and citations, and a fan panel that shows which Minnesota teams are in season.

---

## ✏️ Editing content

| File | What it controls |
|---|---|
| `data/about.yaml` | About heading, paragraphs, quick facts, the route, teams, and hobbies with one photo each (put photos in `static/img/about/`; leave `photo` empty for a placeholder) |
| `data/experience.yaml` | Experience entries, shown in file order. `location`, `logo`/`logos` and `bullets` are optional |
| `data/projects.yaml` | Projects, sorted newest first by `date`. `featured: true` puts a project in the top two; `image_style: logo` shows the image uncropped on a dark panel. Links: `demo`, `github`, `report`, `slides`, `notebook` |
| `data/publications.yaml` | Research entries. `link`, `pdf`, `citation` and `highlights` are optional |

---

## 📂 Project Structure

```
.
├── app.py                  # Flask application entry point
├── requirements.txt        # Python dependencies
├── data/                   # YAML data files for dynamic content
│   ├── about.yaml
│   ├── experience.yaml
│   ├── projects.yaml
│   └── publications.yaml
├── static/                 # Static assets (JS, CSS, images, PDFs)
│   ├── main.js             # Animations and interactions (theme, reveals, cursor, project panel)
│   ├── styles.css          # Design system and all styles (light/dark, responsive)
│   ├── img/                # Images (headshot, project images, favicon; trimmed company logos in logos/, team logos in teams/)
│   └── report/             # Project report PDFs
├── templates/              # Jinja2 HTML templates
│   ├── index.html          # Main page (hero, about, experience, work, research, contact)
│   └── layout.html         # Base layout with header, footer, nav, theme toggle
└── README.md               # Project documentation
```

---

## ⚙️ Setup & Local Development

1. **Clone the repo**
   ```bash
   git clone https://github.com/Joengelmann/portfolio.git
   cd portfolio
   ```

2. **Create and activate a virtual environment**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate   # Mac/Linux
   .venv\Scripts\activate    # Windows
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run locally**
   ```bash
   flask run
   ```
   By default, it runs at `http://127.0.0.1:5000/`.

---

## 📦 Deployment

The site is deployed on **Render** as a free **Static Site**, so it never sleeps and loads from a CDN.

- `python build.py` runs the Flask app once and writes the finished site to `build/` (`index.html` plus `static/`).
- Render settings: **Build command** `pip install -r requirements.txt && python build.py`, **Publish directory** `build`.
- Every push to `main` rebuilds and redeploys automatically.

To preview locally, run `flask --app app run` as usual. `app.py` is still a normal Flask server, so the site can move back to a Render **Web Service** (start command `gunicorn app:app`) any time something needs a real server.

---

## 🛠 Tech Stack

- **Backend**: Flask (Python)
- **Frontend**: HTML, CSS, JavaScript
- **Templating**: Jinja2
- **Data**: YAML files in `data/`
- **Deployment**: Render

---

## 👤 Author

**Jonah Engelmann**  
- [GitHub](https://github.com/Joengelmann)  
- [LinkedIn](https://tinyurl.com/3jbkh45p)  
- [jonah.engelmann@gmail.com](mailto:jonah.engelmann@gmail.com)
