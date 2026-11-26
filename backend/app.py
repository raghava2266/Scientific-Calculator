
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from pathlib import Path
from datetime import datetime

app = Flask(__name__)
CORS(app)

DB_PATH = Path(__file__).parent / "calculator.db"


# Connect to SQLite database
def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


# Create database tables
def initialize_database():
    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                input TEXT NOT NULL,
                result TEXT NOT NULL,
                time TEXT NOT NULL
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS archive (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                input TEXT NOT NULL,
                result TEXT NOT NULL,
                time TEXT NOT NULL
            )
        """)


initialize_database()


def get_records(table):
    with get_db() as db:
        rows = db.execute(
            f"SELECT * FROM {table} ORDER BY id DESC"
        ).fetchall()

    return [dict(row) for row in rows]


# Health check
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "Calculator backend is running!"
    })


# Get history
@app.route("/api/history", methods=["GET"])
def get_history():
    return jsonify(get_records("history"))


# Add calculation to history
@app.route("/api/history", methods=["POST"])
def add_history():
    data = request.get_json(silent=True) or {}

    calculation_input = data.get("input")
    result = data.get("result")

    if calculation_input is None or result is None:
        return jsonify({"error": "Input and result are required"}), 400

    time = data.get("time") or datetime.now().isoformat()

    with get_db() as db:
        cursor = db.execute(
            "INSERT INTO history (input, result, time) VALUES (?, ?, ?)",
            (str(calculation_input), str(result), str(time))
        )
        record_id = cursor.lastrowid

    return jsonify({
        "message": "Calculation saved",
        "id": record_id
    }), 201


# Clear history
@app.route("/api/history", methods=["DELETE"])
def clear_history():
    with get_db() as db:
        db.execute("DELETE FROM history")

    return jsonify({"message": "History cleared"})


# Archive one history record
@app.route("/api/history/<int:record_id>/archive", methods=["POST"])
def archive_history(record_id):
    with get_db() as db:
        record = db.execute(
            "SELECT * FROM history WHERE id = ?",
            (record_id,)
        ).fetchone()

        if record is None:
            return jsonify({"error": "History record not found"}), 404

        db.execute(
            "INSERT INTO archive (input, result, time) VALUES (?, ?, ?)",
            (record["input"], record["result"], record["time"])
        )

        db.execute(
            "DELETE FROM history WHERE id = ?",
            (record_id,)
        )

    return jsonify({"message": "Calculation archived"})


# Get archived calculations
@app.route("/api/archive", methods=["GET"])
def get_archive():
    return jsonify(get_records("archive"))


# Restore archived calculation to history
@app.route("/api/archive/<int:record_id>/restore", methods=["POST"])
def restore_archive(record_id):
    with get_db() as db:
        record = db.execute(
            "SELECT * FROM archive WHERE id = ?",
            (record_id,)
        ).fetchone()

        if record is None:
            return jsonify({"error": "Archived record not found"}), 404

        db.execute(
            "INSERT INTO history (input, result, time) VALUES (?, ?, ?)",
            (record["input"], record["result"], record["time"])
        )

        db.execute(
            "DELETE FROM archive WHERE id = ?",
            (record_id,)
        )

    return jsonify({"message": "Calculation restored"})


# Delete one history record
@app.route("/api/history/<int:record_id>", methods=["DELETE"])
def delete_history_record(record_id):
    with get_db() as db:
        cursor = db.execute(
            "DELETE FROM history WHERE id = ?",
            (record_id,)
        )

    if cursor.rowcount == 0:
        return jsonify({"error": "History record not found"}), 404

    return jsonify({"message": "History record deleted"})


# Delete one archived record
@app.route("/api/archive/<int:record_id>", methods=["DELETE"])
def delete_archive_record(record_id):
    with get_db() as db:
        cursor = db.execute(
            "DELETE FROM archive WHERE id = ?",
            (record_id,)
        )

    if cursor.rowcount == 0:
        return jsonify({"error": "Archived record not found"}), 404

    return jsonify({"message": "Archived record deleted"})


# Clear archive
@app.route("/api/archive", methods=["DELETE"])
def clear_archive():
    with get_db() as db:
        db.execute("DELETE FROM archive")

    return jsonify({"message": "Archive cleared"})


if __name__ == "__main__":
    initialize_database()
    print("Calculator backend is starting...")
    app.run(host="127.0.0.1", port=5000, debug=True)
