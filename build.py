"""Build the site as static files (for free static hosting that never sleeps).

Runs the Flask app once, saves the page it renders, and copies static/
next to it:

    python build.py          -> writes build/index.html and build/static/

app.py still works as a normal server (flask run / gunicorn app:app),
so the site can move back to a server any time without code changes.
"""
import shutil
import sys
from pathlib import Path

from app import app

ROOT = Path(__file__).parent
OUT = ROOT / "build"

# Every page the site serves. Add new routes here if the site grows.
PAGES = {"/": "index.html"}


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()

    client = app.test_client()
    for route, filename in PAGES.items():
        response = client.get(route)
        if response.status_code != 200:
            sys.exit(f"Build failed: {route} returned {response.status_code}")
        (OUT / filename).write_bytes(response.data)
        print(f"  {route} -> build/{filename}")

    shutil.copytree(
        ROOT / "static", OUT / "static",
        ignore=shutil.ignore_patterns(".DS_Store"),
    )
    print("  static/ -> build/static/")
    print("Done.")


if __name__ == "__main__":
    main()
