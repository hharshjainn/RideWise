# RideWise

## Local development

### Backend only

1. Open PowerShell in `C:\Users\hdoes\Desktop\RideWise`
2. Activate the virtual environment:
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
3. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Start the backend:
   ```powershell
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```
5. Open the API docs:
   - `http://localhost:8000/docs`

### Frontend only

1. Open PowerShell in `C:\Users\hdoes\Desktop\RideWise\frontend`
2. Install Node dependencies:
   ```powershell
   npm install
   ```
3. Start the frontend dev server:
   ```powershell
   npm run dev
   ```
4. Open the app:
   - `http://localhost:3000`

### Full stack with Docker

1. From the repo root:
   ```powershell
   docker compose up --build
   ```

2. Backend: `http://localhost:8000`
3. Frontend: `http://localhost:3000`

## Project layout

- `backend/` - FastAPI backend source
- `frontend/` - React + Vite frontend source
- `main.py` - root wrapper imports `backend.main.app`
- `docker-compose.yml` - local development stack
