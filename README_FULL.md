# Web Quiz (MathProject) — README

This is a small Flask-based math quiz app (web_quiz). The following instructions explain how to install and run it on another machine (Windows examples shown).

## Prerequisites
- Python 3.8 or newer
- pip (usually bundled with recent Python)

## Copy the project
Copy the entire `web_quiz` folder (including `static/`, `templates/`, and `app.py`) to the target machine.

## Install and run (Windows / PowerShell)
1. Open PowerShell and change to the project folder:

```powershell
cd "C:\path\to\web_quiz"
```

2. Create and activate a virtual environment:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

3. Install dependencies:

- If a `requirements.txt` exists:

```powershell
pip install -r requirements.txt
```

- If not, install Flask directly:

```powershell
pip install Flask
```

4. (Optional) Set environment variables for the Flask CLI (temporary for the session):

```powershell
$env:FLASK_APP = "app.py"
$env:FLASK_ENV = "development"   # optional for debug
# For secure sessions in production, set a strong SECRET_KEY
$env:SECRET_KEY = "replace-this-with-a-secure-key"
```

5. Start the app:

```powershell
python app.py
```
or with the Flask CLI:

```powershell
python -m flask run --host=127.0.0.1 --port=5000
```

6. Open your browser at:

```
http://127.0.0.1:5000
```

## Reachable on the LAN
To allow other devices on your network to connect, run the server with `--host=0.0.0.0` and open `http://<host-ip>:5000` from the client device. Make sure the host firewall allows incoming connections on the chosen port.

## Assets
- If you want the mascot image to appear in the summary modal, ensure `static/mascot.png` exists in the `static/` folder. If missing, the summary uses an inline SVG fallback.

## Production notes
- Turn off debug mode and set a secure `SECRET_KEY`.
- Use a production WSGI server (example for Linux):

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

On Windows you can use `waitress` or host behind IIS/NGINX with a WSGI gateway.

## Troubleshooting
- If activation is blocked, allow script execution for the session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\venv\Scripts\Activate.ps1
```
- If port 5000 is in use, run `flask run --port=<other-port>` or `python app.py` with a different port.
- Session issues: ensure `SECRET_KEY` is set.

## Optional extras I can add
- Create a `requirements.txt` listing the dependencies.
- Add a small placeholder `static/mascot.png` image.
- Create a `run.ps1` launch script for convenience.

Tell me which of those you want and I'll add them.
