from flask import Flask, jsonify, render_template, request
import threading
import webbrowser
from search_algorithms import run_search

app = Flask(__name__)


@app.get("/")
def home():
    return render_template("index.html")


@app.post("/api/search")
def search_api():
    try:
        payload = request.get_json(force=True)
        result = run_search(payload, payload.get("algorithm", ""))
        return jsonify(result)
    except (KeyError, TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400


@app.post("/api/compare")
def compare_api():
    try:
        payload = request.get_json(force=True)
        results = {name: run_search(payload, name) for name in ("bfs", "dfs", "astar", "idastar")}
        return jsonify(results)
    except (KeyError, TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400


if __name__ == "__main__":
    host = "127.0.0.1"
    port = 5000
    url = f"http://{host}:{port}/"
    # Launch the default browser automatically after the local server starts.
    threading.Timer(1.0, lambda: webbrowser.open_new_tab(url)).start()
    app.run(host=host, port=port, debug=False, use_reloader=False)
