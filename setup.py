import os
import cv2
import numpy as np

ASSETS_DIR = "frontend/public/assets/textures"
PLANETS = {
    "sun": (0, 165, 255),       # Orange
    "mercury": (100, 100, 100), # Gray
    "venus": (144, 194, 238),   # Pale yellow/peach
    "earth": (255, 100, 0),     # Blue
    "mars": (0, 0, 200),        # Red
    "jupiter": (150, 180, 210), # Brown/orange
    "saturn": (120, 200, 230),  # Pale gold
    "uranus": (230, 230, 173),  # Light blue
    "neptune": (200, 100, 50)   # Dark blue
}

def create_procedural_texture(planet, color, res_folder, width, height):
    path = os.path.join(ASSETS_DIR, res_folder, f"{planet}.jpg")
    if not os.path.exists(path):
        # Create a simple noise texture tinted with the planet's color
        img = np.zeros((height, width, 3), np.uint8)
        noise = np.random.randint(0, 50, (height, width, 3), dtype=np.uint8)
        img[:] = color
        img = cv2.add(img, noise)
        cv2.imwrite(path, img)
        print(f"Generated procedural texture for {planet} at {res_folder}")

import urllib.request
import threading

# Real high-quality Solar System Scope textures (public domain / free use for educational)
TEXTURE_URLS = {
    "sun": "https://www.solarsystemscope.com/textures/download/8k_sun.jpg",
    "mercury": "https://www.solarsystemscope.com/textures/download/8k_mercury.jpg",
    "venus": "https://www.solarsystemscope.com/textures/download/8k_venus_surface.jpg",
    "earth": "https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg",
    "mars": "https://www.solarsystemscope.com/textures/download/8k_mars.jpg",
    "jupiter": "https://www.solarsystemscope.com/textures/download/8k_jupiter.jpg",
    "saturn": "https://www.solarsystemscope.com/textures/download/8k_saturn.jpg",
    "uranus": "https://www.solarsystemscope.com/textures/download/2k_uranus.jpg",
    "neptune": "https://www.solarsystemscope.com/textures/download/2k_neptune.jpg"
}

def download_texture_bg(planet, url, path, color, w, h):
    try:
        print(f"Downloading high-quality texture for {planet}...")
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=15) as response:
            data = response.read()
            with open(path, 'wb') as f:
                f.write(data)
        print(f"Successfully downloaded {planet} texture.")
        # Try to resize to 2k to save memory if needed, but for now we just save it
        img = cv2.imread(path)
        if img is not None:
            img_2k = cv2.resize(img, (w, h))
            cv2.imwrite(path, img_2k)
    except Exception as e:
        print(f"Download failed for {planet} ({e}). Generating procedural fallback.")
        create_procedural_texture(planet, color, "2k", w, h)


def setup_assets():
    print("Initializing Space Observatory Assets...")

    # Ensure directories exist
    for res in ["1k", "2k", "4k"]:
        os.makedirs(os.path.join(ASSETS_DIR, res), exist_ok=True)

    resolutions = {
        "1k": (1024, 512),
        "2k": (2048, 1024),
        "4k": (4096, 2048)
    }

    threads = []

    for planet, color in PLANETS.items():
        w, h = resolutions["2k"]
        path = os.path.join(ASSETS_DIR, "2k", f"{planet}.jpg")

        # If file doesn't exist, we start a download thread.
        # Otherwise, skip to avoid re-downloading 100MB+ every time
        if not os.path.exists(path):
            t = threading.Thread(target=download_texture_bg, args=(planet, TEXTURE_URLS[planet], path, color, w, h))
            threads.append(t)
            t.start()

    for t in threads:
        t.join()

    print("Assets ready.")

if __name__ == "__main__":
    setup_assets()
