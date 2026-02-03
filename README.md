# Fun Math Quiz — local run instructions

Quick instructions to run the kid-friendly quiz locally on Windows (PowerShell).

Prerequisites
- Python 3.8+ installed and on PATH

Steps
1. Open PowerShell and change to the project folder:

```powershell
cd "C:\<folder path>\web_quiz"
```

2. Create and activate a virtual environment:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

3. Install dependencies:

```powershell
python -m pip install -r requirements.txt
```

4. Run the app (either option):

- Quick run with Python:

```powershell
python app.py
```

- Or with Flask CLI:

```powershell
$env:FLASK_APP = "app.py"
python -m flask run --host=127.0.0.1 --port=5000
```

5. Open the app in your browser:

http://127.0.0.1:5000

Troubleshooting
- If script execution is blocked when activating the venv, allow it for the session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
.\venv\Scripts\Activate.ps1
```
- If port 5000 is taken, change `--port` to an available port (for example `--port=8000`).

Notes
- This is a small development server. For production use a proper WSGI server and set a secure `secret_key` in `app.py`.
