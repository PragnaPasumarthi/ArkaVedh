import uvicorn
import os

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    # Run FastAPI app with reload enabled for development
    print(f"Starting ARKAVEDH backend server on port {port}...")
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=True)
