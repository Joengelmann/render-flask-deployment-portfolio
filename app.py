from flask import Flask, render_template
from datetime import datetime
import yaml, os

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

def load_yaml(path):
    with open(path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)

@app.route("/")
def home():
    projects = load_yaml(os.path.join("data", "projects.yaml")) or []
    experience = load_yaml(os.path.join("data", "experience.yaml")) or []
    publications = load_yaml(os.path.join("data", "publications.yaml")) or []

    projects = sorted(projects, key=lambda x: x.get("date",""), reverse=True)
    publications = sorted(publications, key=lambda x: str(x.get("year","")), reverse=True)

    return render_template(
        "index.html",
        projects=projects,
        experience=experience,
        publications=publications
    )

if __name__ == "__main__":
    app.run(debug=True)
