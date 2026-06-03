from flask import Flask, request, jsonify, send_from_directory
from pyngrok import ngrok
import os
import requests
import face_recognition
import numpy as np
import tempfile
import pickle
from flask_cors import CORS

# -------------------- APP --------------------
# Point to the dist folder where npm run build outputs files
app = Flask(__name__, static_folder="../dist", static_url_path="/")
CORS(app) # Enable CORS for all routes

# -------------------- CONFIG --------------------
MATCH_THRESHOLD = 0.48
STATIC_DIR = "students"
ENCODINGS_FILE = "face_encodings.pkl"

os.makedirs(STATIC_DIR, exist_ok=True)

# -------------------- STUDENT DB (GOOGLE DRIVE) --------------------
students_db = [
    {"roll_no": "23691A3262", "image_url": "https://drive.google.com/uc?export=download&id=1-asL-UaDvyWwaEvEFS10QYRgT6aS5P5z"},
    {"roll_no": "23691A05G6", "image_url": "https://drive.google.com/uc?export=download&id=12Lsq_gYfGa0h9gle924BSOZ0pomfArcq"},
    {"roll_no": "23691A05J5", "image_url": "https://drive.google.com/uc?export=download&id=1PtQqqgn0dNprzPE5kYg_2Zl5x2PwgjV5"},
    {"roll_no": "23691A3294", "image_url": "https://drive.google.com/uc?export=download&id=1UGuNfhSStdWEHnycA6VY8bvuMxz4uFhO"},
    {"roll_no": "24695A3214", "image_url": "https://drive.google.com/uc?export=download&id=1Ou_pNvVDq7VnNSLDlOjPQC_vZWfAr7Zz"},
    {"roll_no": "23691A3289", "image_url": "https://drive.google.com/uc?export=download&id=1AvRnowUZQHJj7RljO5R8INUrRmkmQ2mv"},
]

# -------------------- LOAD / CACHE ENCODINGS --------------------
known_encodings = []
known_rolls = []

if os.path.exists(ENCODINGS_FILE):
    with open(ENCODINGS_FILE, "rb") as f:
        known_encodings, known_rolls = pickle.load(f)
    print("✅ Encodings loaded from cache")
else:
    print("⏳ Generating encodings...")
    for s in students_db:
        roll = s["roll_no"].upper()
        try:
            img_bytes = requests.get(s["image_url"], timeout=15).content
            path = os.path.join(STATIC_DIR, roll + ".jpg")

            with open(path, "wb") as f:
                f.write(img_bytes)

            img = face_recognition.load_image_file(path)
            encs = face_recognition.face_encodings(img)

            if encs:
                known_encodings.append(encs[0])
                known_rolls.append(roll)
                print("Encoded:", roll)
            else:
                print(f"⚠️ No face found for {roll}")
        except Exception as e:
            print(f"❌ Error processing {roll}: {e}")

    with open(ENCODINGS_FILE, "wb") as f:
        pickle.dump((known_encodings, known_rolls), f)
    print("💾 Encodings cached")

# -------------------- HELPERS --------------------
def save_temp_image(data):
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
    tmp.write(data)
    tmp.close()
    return tmp.name

# -------------------- ROUTES --------------------

@app.route("/", defaults={'path': ''})
@app.route("/<path:path>")
def serve(path):
    if path != "" and os.path.exists(app.static_folder + '/' + path):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, 'index.html')

@app.route("/api/status", methods=["GET"])
def api_status():
    return jsonify({
        "service": "Face Recognition Attendance API",
        "status": "running",
        "endpoints": {
            "health": "/health",
            "attendance": "/api/attendance (POST)"
        }
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "students_loaded": len(known_rolls)
    })


@app.route("/api/attendance", methods=["POST"])
def attendance():
    if "image" not in request.files:
        return jsonify({"error": "image file required"}), 400

    tmp_path = save_temp_image(request.files["image"].read())

    try:
        img = face_recognition.load_image_file(tmp_path)
        encs = face_recognition.face_encodings(img)

        results = []

        if not encs:
             return jsonify({
                "faces_detected": 0,
                "results": []
            })

        for enc in encs:
            if len(known_encodings) == 0:
                results.append({
                    "roll_no": None,
                    "present": False,
                    "confidence": 0
                })
                continue

            dists = face_recognition.face_distance(known_encodings, enc)
            
            if len(dists) > 0:
                idx = int(np.argmin(dists))
                dist = float(dists[idx])

                if dist <= MATCH_THRESHOLD:
                    results.append({
                        "roll_no": known_rolls[idx],
                        "present": True,
                        "confidence": round(1 - dist, 2)
                    })
                else:
                    results.append({
                        "roll_no": None,
                        "present": False,
                        "confidence": round(1 - dist, 2)
                    })
            else:
                 results.append({
                        "roll_no": None,
                        "present": False,
                        "confidence": 0
                    })

        print(f"✅ Processed frame: {len(encs)} faces detected. Results: {results}")

        return jsonify({
            "faces_detected": len(encs),
            "results": results
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

# -------------------- START WITH NGROK --------------------
public_url = ""
try:
    ngrok.kill()
    public_url = ngrok.connect(5000).public_url
    print("🌍 PUBLIC API URL:", public_url)
except Exception as e:
    print(f"⚠️ Ngrok failed to start: {e}")
    print("ℹ️ Running on localhost only. If accessing from another device, you need Ngrok.")
    print("ℹ️ To use Ngrok, sign up at dashboard.ngrok.com and run: ‘ngrok config add-authtoken <token>’")

if __name__ == '__main__':
    print("Starting server on port 5000...")
    app.run(host="0.0.0.0", port=5000)
