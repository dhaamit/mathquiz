from flask import Flask, render_template, jsonify, request, session
import random

app = Flask(__name__)
app.secret_key = "replace-this-with-a-secure-key"

PER_LEVEL = 10


def make_question(level=1):
    """Create a question based on `level`.

    Multiplication operands: 1..max(2, 2*(level-5))
    Division operands: prefer dividend and divisor in 2..max(1, level-10)
    """
    level = max(1, int(level))

    # decide operation weights by level
    if level <= 5:
        choices = ["+", "-"]
        weights = [0.6, 0.4]
    elif level <= 10:
        add_w = max(0.2, 0.5 - 0.06 * (level - 6))
        sub_w = max(0.1, 0.3 - 0.03 * (level - 6))
        mul_w = max(0.0, 1.0 - add_w - sub_w)
        choices = ["+", "-", "*"]
        weights = [add_w, sub_w, mul_w]
    else:
        add_w = max(0.1, 0.4 - 0.01 * (level - 11))
        sub_w = max(0.05, 0.25 - 0.01 * (level - 11))
        mul_w = 0.3
        div_w = max(0.05, 1.0 - (add_w + sub_w + mul_w))
        choices = ["+", "-", "*", "/"]
        weights = [add_w, sub_w, mul_w, div_w]

    symbol = random.choices(choices, weights=weights, k=1)[0]

    if symbol in ("+", "-"):
        a = random.randrange(1, 5 * level + 1)
        b = random.randrange(1, 5 * level + 1)
        if symbol == "-" and b > a:
            a, b = b, a
        answer = a - b if symbol == "-" else a + b
    elif symbol == "*":
        mul_max = max(2, 2 * (level - 5))
        a = random.randrange(1, mul_max + 1)
        b = random.randrange(1, mul_max + 1)
        answer = a * b
    else:  # division
        # prefer non-trivial divisions. div_max controls upper bound for operands
        div_max = max(1, level - 10)
        a = None
        b = None

        # try to find q,b >=2 such that a = b*q <= div_max
        if div_max >= 4:
            for _ in range(200):
                q = random.randint(2, div_max)
                max_b = div_max // q
                if max_b >= 2:
                    b = random.randint(2, max_b)
                    a = b * q
                    break

        # fallback: pick a in [2..div_max] and choose a non-trivial divisor if possible
        if a is None:
            if div_max >= 2:
                a = random.randint(2, div_max)
                divisors = [d for d in range(2, a + 1) if a % d == 0]
                if divisors:
                    b = random.choice(divisors)
                else:
                    b = 1
            else:
                # div_max == 1: only trivial divisions possible
                a = 1
                b = 1

        symbol = "/"
        answer = a // b

    return {"a": a, "b": b, "symbol": symbol, "answer": answer}


@app.route("/")
def index():
    session.clear()
    session.setdefault("score", 0)
    session.setdefault("count", 0)
    return render_template("index.html")


@app.route("/api/question")
def api_question():
    reset = request.args.get("reset")
    level_param = request.args.get("level")

    if reset:
        session["score"] = 0
        session["count"] = 0
        session["level_count"] = 0
        session["ops_attempted"] = {}
        session["ops_correct"] = {}
        try:
            lvl = int(level_param or 1)
            if lvl < 1:
                lvl = 1
        except (TypeError, ValueError):
            lvl = 1
        session["level"] = lvl

    level = session.get("level", 1)
    q = make_question(level)

    session["current_answer"] = q["answer"]
    session["current_symbol"] = q["symbol"]
    session.setdefault("level_count", 0)

    disp_symbol = q["symbol"]
    if disp_symbol == "*":
        disp_symbol = "×"
    elif disp_symbol == "/":
        disp_symbol = "÷"

    return jsonify({
        "a": q["a"],
        "b": q["b"],
        "symbol": disp_symbol,
        "score": session.get("score", 0),
        "count": session.get("count", 0),
        "level": level,
        "level_count": session.get("level_count", 0),
        "per_level": PER_LEVEL,
    })


@app.route("/api/answer", methods=["POST"])
def api_answer():
    data = request.get_json() or {}
    try:
        user_answer = int(data.get("answer", None))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "message": "Please enter a number."}), 400

    correct = session.get("current_answer")
    if correct is None:
        return jsonify({"ok": False, "message": "No question in progress."}), 400

    session["count"] = session.get("count", 0) + 1
    session["level_count"] = session.get("level_count", 0) + 1

    session.setdefault("ops_attempted", {})
    session.setdefault("ops_correct", {})
    csym = session.get("current_symbol", "+")
    session["ops_attempted"][csym] = session["ops_attempted"].get(csym, 0) + 1

    if user_answer == correct:
        session["score"] = session.get("score", 0) + 1
        result = True
    else:
        result = False

    if result:
        session["ops_correct"][csym] = session["ops_correct"].get(csym, 0) + 1

    level_up = False
    if session["level_count"] >= PER_LEVEL:
        session["level"] = session.get("level", 1) + 1
        session["level_count"] = 0
        level_up = True

    return jsonify({
        "ok": True,
        "correct": result,
        "score": session.get("score", 0),
        "count": session.get("count", 0),
        "correct_answer": correct,
        "level": session.get("level", 1),
        "level_count": session.get("level_count", 0),
        "per_level": PER_LEVEL,
        "level_up": level_up,
    })


@app.route("/api/stop")
def api_stop():
    total = session.get("count", 0)
    correct = session.get("score", 0)
    pct = round((correct / total * 100), 1) if total > 0 else 0.0
    ops_attempted = session.get("ops_attempted", {})
    ops_correct = session.get("ops_correct", {})

    def disp(k):
        if k == '*':
            return '×'
        if k == '/':
            return '÷'
        return k

    per_op = {}
    for k, att in ops_attempted.items():
        per_op[disp(k)] = {"attempted": att, "correct": ops_correct.get(k, 0)}

    return jsonify({
        "total": total,
        "correct": correct,
        "percent": pct,
        "per_op": per_op,
        "level": session.get("level", 1),
        "level_count": session.get("level_count", 0),
        "per_op_correct": ops_correct,
    })


if __name__ == "__main__":
    app.run(debug=True)

