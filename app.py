from flask import Flask, render_template, request, jsonify, redirect, url_for, session
from flask_cors import CORS
import sqlite3

app = Flask(__name__)
CORS(app)

# 使用 secret_key 來保護 session 資料
app.secret_key = "helloworoldleungtszching123456"

DB_PATH = "quiz_database.db"


# 數據庫初始化
def init_database():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute(
        """
    CREATE TABLE IF NOT EXISTS quiz_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,

        name TEXT NOT NULL,
        gender TEXT NOT NULL,
        species TEXT NOT NULL,
        exp_rating INTEGER NOT NULL,

        q1 TEXT NOT NULL,
        q2 TEXT NOT NULL,
        q3 TEXT NOT NULL,
        q4 TEXT NOT NULL,
        q5 TEXT NOT NULL,

        score INTEGER NOT NULL,
        avg_score REAL NOT NULL
    )
    """
    )

    conn.commit()
    conn.close()
    print("Database initialized successfully!")


# 頁面路由
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/welcome")
def welcome():
    return render_template("welcome.html")


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        # 開始新一輪測驗時清空上一輪的作答記錄
        session.pop("q1", None)
        session.pop("q2", None)
        session.pop("q3", None)
        session.pop("q4", None)
        session.pop("q5", None)
        return redirect(url_for("q1"))

    return render_template("register.html")


@app.route("/q1", methods=["GET", "POST"])
def q1():
    if request.method == "POST":
        session["q1"] = request.form.get("q1", "")
        return redirect(url_for("q2"))
    return render_template("question1.html")


@app.route("/q2", methods=["GET", "POST"])
def q2():
    if request.method == "POST":
        session["q2"] = request.form.get("q2", "")
        return redirect(url_for("q3"))
    return render_template("question2.html")


@app.route("/q3", methods=["GET", "POST"])
def q3():
    if request.method == "POST":
        session["q3"] = request.form.get("q3", "")
        return redirect(url_for("q4"))
    return render_template("question3.html")


@app.route("/q4", methods=["GET", "POST"])
def q4():
    if request.method == "POST":
        session["q4"] = request.form.get("q4", "")
        return redirect(url_for("q5"))
    return render_template("question4.html")


@app.route("/q5", methods=["GET", "POST"])
def q5():
    if request.method == "POST":
        session["q5"] = request.form.get("q5", "")
        return redirect(url_for("check"))
    return render_template("question5.html")


@app.route("/check", methods=["GET", "POST"])
def check():
    return render_template("check.html")

@app.route("/final")
def final():
    return render_template("final.html")


# API：回傳前端 check 頁 q1 至q5 的作答
@app.route("/api/get-answers")
def get_answers():
    return jsonify(
        {
            "q1": session.get("q1", ""),
            "q2": session.get("q2", ""),
            "q3": session.get("q3", ""),
            "q4": session.get("q4", ""),
            "q5": session.get("q5", ""),
        }
    )


# API：提交測驗結果，存入數據庫
@app.route("/api/submit-quiz", methods=["POST"])
def submit_quiz():
    try:
        data = request.json

        required_keys = [
            "name",
            "gender",
            "species",
            "expRating",
            "q1",
            "q2",
            "q3",
            "q4",
            "q5",
            "score",
            "avgScore",
        ]
        for k in required_keys:
            if k not in data:
                return jsonify({"status": "error", "message": f"Missing key: {k}"}), 400

        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        cursor.execute(
            """
        INSERT INTO quiz_records
        (name, gender, species, exp_rating, q1, q2, q3, q4, q5, score, avg_score)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
            (
                data["name"],
                data["gender"],
                data["species"],
                int(data["expRating"]),
                data["q1"],
                data["q2"],
                data["q3"],
                data["q4"],
                data["q5"],
                int(data["score"]),
                float(data["avgScore"]),
            ),
        )

        conn.commit()
        conn.close()

        return jsonify({"status": "success"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


# 管理員頁面
@app.route("/admin")
def admin_dashboard():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute(
        """
    SELECT timestamp, name, gender, species, exp_rating, q1, q2, q3, q4, q5, score, avg_score
    FROM quiz_records
    ORDER BY timestamp DESC
    """
    )

    records = cursor.fetchall()
    conn.close()

    return render_template("admin.html", records=records)


# API：獲取所有記錄
@app.route("/api/get-records")
def get_records():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute(
        """
    SELECT timestamp, name, gender, species, exp_rating, q1, q2, q3, q4, q5, score, avg_score
    FROM quiz_records
    ORDER BY timestamp DESC
    """
    )

    records = cursor.fetchall()
    conn.close()

    return jsonify(records)


if __name__ == "__main__":
    init_database()
    app.run(debug=True, port=5000)