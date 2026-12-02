import os
import tempfile

# Use an isolated temporary SQLite DB for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["REDIS_URL"] = ""
os.environ["OPENAI_API_KEY"] = ""
os.environ["GEMINI_API_KEY"] = ""

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.main import app


def _run_migrations():
    alembic_cfg = Config("alembic.ini")
    alembic_cfg.set_main_option("sqlalchemy.url", os.environ["DATABASE_URL"])
    command.upgrade(alembic_cfg, "head")


_run_migrations()


def test_full_api_flow():
    with TestClient(app) as client:
        # 1. Health check
        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["cache_backend"] == "memory"
        assert h.json()["llm_mode"] == "mock"

        # 2. Register & /me & settings update
        reg = client.post(
            "/api/auth/register",
            json={
                "email": "alice@example.com",
                "password": "password123",
                "display_name": "Alice",
            },
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        me = client.get("/api/auth/me", headers=headers)
        assert me.status_code == 200
        assert me.json()["display_name"] == "Alice"

        upd = client.patch(
            "/api/auth/me",
            headers=headers,
            json={"theme_preference": "dark", "tone_preference": "technical"},
        )
        assert upd.status_code == 200
        assert upd.json()["theme_preference"] == "dark"
        assert upd.json()["tone_preference"] == "technical"

        # 3. Create, list (cached), rename, search
        c1 = client.post("/api/conversations", headers=headers, json={"title": "Chart Chat"}).json()
        conv_id = c1["id"]

        list1 = client.get("/api/conversations", headers=headers).json()
        assert len(list1) == 1

        # Rename & confirm cache invalidation
        ren = client.patch(
            f"/api/conversations/{conv_id}",
            headers=headers,
            json={"title": "Renamed Chart Chat"},
        )
        assert ren.status_code == 200
        list2 = client.get("/api/conversations?q=Renamed", headers=headers).json()
        assert len(list2) == 1
        assert list2[0]["title"] == "Renamed Chart Chat"

        # 4. Stream rich mock message
        with client.stream(
            "POST",
            f"/api/conversations/{conv_id}/messages/stream",
            headers=headers,
            json={"content": "Show a chart", "regenerate": False},
        ) as resp:
            assert resp.status_code == 200
            body = "".join(resp.iter_text())
            assert '"type": "token"' in body
            assert '"type": "choices"' in body
            assert '"type": "done"' in body

        msgs = client.get(f"/api/conversations/{conv_id}/messages", headers=headers).json()
        assert len(msgs) == 2
        assistant_msg_id = msgs[1]["id"]

        # 5. Feedback
        fb = client.patch(
            f"/api/conversations/{conv_id}/messages/{assistant_msg_id}/feedback",
            headers=headers,
            json={"feedback": "up"},
        )
        assert fb.status_code == 200
        assert fb.json()["feedback"] == "up"

        # 6. Export .md and .json
        exp_md = client.get(f"/api/conversations/{conv_id}/export?format=md", headers=headers)
        assert exp_md.status_code == 200
        assert "# Renamed Chart Chat" in exp_md.text

        exp_json = client.get(f"/api/conversations/{conv_id}/export?format=json", headers=headers)
        assert exp_json.status_code == 200
        assert exp_json.json()["title"] == "Renamed Chart Chat"

        # 7. Delete conversation & confirm cache invalidation
        del_resp = client.delete(f"/api/conversations/{conv_id}", headers=headers)
        assert del_resp.status_code == 204
        assert client.get("/api/conversations", headers=headers).json() == []
