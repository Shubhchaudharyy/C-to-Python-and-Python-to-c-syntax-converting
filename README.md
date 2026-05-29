# Python ↔ C Code Converter

A full-stack web application for converting code snippets between Python and C, based on the original CLI program in `python.c`.

## Project structure

```
├── python.c          # Original C CLI converter
├── backend/
│   ├── server.js     # Express API + static file server
│   ├── converter.js  # Conversion logic (ported from python.c)
│   └── package.json
└── frontend/
    ├── index.html
    ├── styles.css
    └── app.js
```

## Quick start (web app)

**Option A — Python (no install beyond Python 3)**

Double-click `start.bat`, or run:

```bash
cd backend
python server.py
```

**Option B — Node.js**

```bash
cd backend
npm install
npm start
```

Then open **http://localhost:3000**, choose **Python → C** or **C → Python**, paste code, and click **Convert**.

### Using VS Code Live Server

Open `frontend/index.html` with Live Server (`http://127.0.0.1:5500/...`). Conversion runs **in the browser** — no backend required. Click **Convert** and it will work immediately.

If you also start the backend on port 3000, the UI will optionally use the API as well.

## Quick start (original CLI)

```bash
gcc python.c -o converter
./converter
```

On Windows:

```bash
gcc python.c -o converter.exe
converter.exe
```

## API

**POST** `/api/convert`

```json
{
  "direction": "python-to-c",
  "code": "print(\"hello\")"
}
```

Response:

```json
{
  "direction": "python-to-c",
  "converted": "#include <stdio.h>\n\nint main() {\n    printf(\"%s\\n\", \"hello\");\n\n    return 0;\n}\n"
}
```

**GET** `/api/health` — returns `{ "status": "ok" }`

## Supported constructs

| Python              | C                          |
|---------------------|----------------------------|
| `print(x)`          | `printf("%s\n", x)`        |
| `x = input()`       | `scanf` + `int` declaration|
| `if` / `else`       | `if` / `else` blocks       |
| `while`             | `while` loop               |
| `for i in range(a,b)` | `for(int i=a; i<b; i++)` |

This is a teaching-oriented subset converter, not a full language transpiler.
