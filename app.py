from flask import Flask, render_template
from datetime import datetime
import os
import re
import yaml

app = Flask(__name__)


@app.context_processor
def inject_current_year():
    return {"current_year": datetime.now().year}


@app.template_filter("month_year")
def month_year(value):
    """Format a project date like 2026-12 as 'Dec 2026'."""
    text = str(value or "").strip()
    for fmt in ("%Y-%m", "%Y-%m-%d", "%Y"):
        try:
            d = datetime.strptime(text, fmt)
            return d.strftime("%Y") if fmt == "%Y" else d.strftime("%b %Y")
        except ValueError:
            continue
    return text


def slugify(text):
    """Turn a title into a URL-safe id, e.g. 'First Bite' -> 'first-bite'."""
    return re.sub(r"[^a-z0-9]+", "-", str(text).lower()).strip("-")


def load_yaml(path):
    with open(path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


@app.route("/")
def home():
    projects = load_yaml(os.path.join("data", "projects.yaml")) or []
    experience = load_yaml(os.path.join("data", "experience.yaml")) or []
    publications = load_yaml(os.path.join("data", "publications.yaml")) or []
    about = load_yaml(os.path.join("data", "about.yaml")) or {}

    projects = sorted(projects, key=lambda x: str(x.get("date", "")), reverse=True)
    publications = sorted(publications, key=lambda x: str(x.get("year", "")), reverse=True)

    # Give every project a unique id for its details panel
    seen = set()
    for p in projects:
        slug = base = slugify(p.get("title", "project")) or "project"
        n = 2
        while slug in seen:
            slug = f"{base}-{n}"
            n += 1
        seen.add(slug)
        p["slug"] = slug
        p.setdefault("links", {})

    # Up to 2 featured projects lead the Work section; the rest go in the index
    featured = [p for p in projects if p.get("featured")][:2]
    featured_slugs = {p["slug"] for p in featured}
    others = [p for p in projects if p["slug"] not in featured_slugs]

    return render_template(
        "index.html",
        projects=projects,
        featured=featured,
        others=others,
        experience=experience,
        publications=publications,
        about=about,
    )


if __name__ == "__main__":
    app.run(debug=True)
