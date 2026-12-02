from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.cache import cache_service
from app.core.config import get_settings
from app.db.database import SessionLocal
from app.db.seed import seed_demo_data
from app.routers import auth, conversations

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure Redis check runs once on startup and demo user exists
    await cache_service._get_redis()
    db = SessionLocal()
    try:
        seed_demo_data(db)
    except Exception:
        # Tables may not exist yet before `alembic upgrade head` during test collection
        pass
    finally:
        db.close()
    yield


app = FastAPI(
    title="ChatGPT Clone API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(conversations.router)


@app.get("/api/health")
async def health() -> dict:
    await cache_service._get_redis()
    if settings.OPENAI_API_KEY:
        llm_mode = "openai"
    elif settings.GEMINI_API_KEY:
        llm_mode = "gemini"
    else:
        llm_mode = "mock"
    return {
        "status": "ok",
        "cache_backend": cache_service.backend_name,
        "llm_mode": llm_mode,
    }
