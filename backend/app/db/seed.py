import json
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.models import Conversation, Message, User


def seed_demo_data(db: Session) -> None:
    """Create an idempotent demo user and welcome conversation if none exist."""
    existing = db.query(User).filter(User.email == "demo@example.com").first()
    if existing:
        return

    demo_user = User(
        email="demo@example.com",
        hashed_password=hash_password("demo1234"),
        display_name="Demo User",
        theme_preference="light",
        model_preference="gpt-4o-mini",
        tone_preference="balanced",
    )
    db.add(demo_user)
    db.flush()

    conv = Conversation(
        user_id=demo_user.id,
        title="Welcome & Rich Features Demo",
    )
    db.add(conv)
    db.flush()

    db.add(
        Message(
            conversation_id=conv.id,
            role="user",
            content="Show me what this ChatGPT clone can do!",
        )
    )
    db.add(
        Message(
            conversation_id=conv.id,
            role="assistant",
            content=(
                "Welcome! Try typing **`chart`**, **`table`**, **`code`**, **`image`**, or **`choices`** "
                "to test all rich-content features offline.\n\n"
                "| Feature | Status |\n|---|---|\n| SSE Streaming & Stop | Ready |\n"
                "| Markdown & Code Copy | Ready |\n| Recharts Visualizations | Ready |"
            ),
            choices_json=json.dumps(
                ["Show a chart", "Show a code example", "Show a table", "Show an image"]
            ),
        )
    )
    db.commit()
