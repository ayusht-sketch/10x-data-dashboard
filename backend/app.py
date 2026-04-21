import csv
import io
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from flask import Flask, jsonify, request, send_from_directory

from ai_query import ask_data
from database import (
    create_table,
    get_columns,
    get_latest_table,
    insert_rows,
    list_tables,
    read_all,
    table_exists,
)

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_BYTES


@app.route("/")
def index():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(FRONTEND_DIR, filename)


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/api/upload", methods=["POST"])
def api_upload():
    upload = request.files.get("file")
    if upload is None or upload.filename == "":
        return jsonify({"status": "error", "error": "No file uploaded. Send a CSV in the 'file' field."}), 400

    filename = upload.filename
    if not filename.lower().endswith(".csv"):
        return jsonify({"status": "error", "error": "File is not a CSV. Only .csv files are accepted."}), 400

    try:
        raw = upload.read().decode("utf-8-sig")
    except UnicodeDecodeError:
        return jsonify({"status": "error", "error": "File must be UTF-8 encoded."}), 400

    if not raw.strip():
        return jsonify({"status": "error", "error": "CSV file is empty."}), 400

    reader = csv.reader(io.StringIO(raw))
    try:
        headers = next(reader)
    except StopIteration:
        return jsonify({"status": "error", "error": "CSV file is empty."}), 400

    if not headers or all(not h.strip() for h in headers):
        return jsonify({"status": "error", "error": "CSV has no column headers."}), 400

    expected = len(headers)
    rows = []
    for line_no, row in enumerate(reader, start=2):
        if not any(cell.strip() for cell in row):
            continue
        if len(row) != expected:
            return jsonify({
                "status": "error",
                "error": (
                    f"Row {line_no} has {len(row)} column(s) but header defines "
                    f"{expected}. Columns in rows are inconsistent with headers."
                ),
            }), 400
        rows.append(row)

    if not rows:
        return jsonify({"status": "error", "error": "CSV has no data rows."}), 400

    table_base = Path(filename).stem or "upload"
    try:
        table, columns = create_table(table_base, headers)
        inserted = insert_rows(table_base, headers, rows)
    except Exception as e:
        return jsonify({"status": "error", "error": f"Failed to store data: {e}"}), 500

    return jsonify({
        "status": "ok",
        "table": table,
        "rows": inserted,
        "columns": columns,
    }), 201


@app.route("/api/data", methods=["GET"])
def api_data():
    table = request.args.get("table")
    if not table:
        table = get_latest_table()
        if not table:
            return jsonify({"status": "error", "error": "No tables exist yet. Upload a CSV first."}), 404

    if not table_exists(table):
        return jsonify({"status": "error", "error": f"Table '{table}' not found."}), 404

    try:
        rows = read_all(table)
        return jsonify({
            "status": "ok",
            "table": table,
            "columns": get_columns(table),
            "rows": rows,
        })
    except Exception as e:
        return jsonify({"status": "error", "error": f"Failed to read table: {e}"}), 500


@app.route("/api/tables", methods=["GET"])
def api_tables():
    try:
        return jsonify({"tables": list_tables()})
    except Exception as e:
        return jsonify({"error": f"Failed to list tables: {e}"}), 500


@app.route("/api/query", methods=["POST"])
def api_query():
    payload = request.get_json(silent=True) or {}
    question = (payload.get("question") or "").strip()
    if not question:
        return jsonify({"error": "Provide a 'question' field in the JSON body."}), 400

    table = (payload.get("table_name") or "").strip() or get_latest_table()
    if not table:
        return jsonify({"error": "No tables exist yet. Upload a CSV first."}), 404

    try:
        answer = ask_data(question, table)
    except Exception as e:
        return jsonify({"error": f"AI query failed: {e}"}), 500

    if isinstance(answer, str) and answer.startswith("Error:"):
        message = answer[len("Error:"):].strip()
        lower = message.lower()
        if "api key" in lower or "google_api_key" in lower:
            status = 500
        elif "does not exist" in lower:
            status = 404
        elif "no data" in lower:
            status = 400
        else:
            status = 502
        return jsonify({"error": message}), status

    return jsonify({"answer": answer})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=True)
