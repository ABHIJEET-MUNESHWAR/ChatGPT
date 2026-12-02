import asyncio
import base64
from typing import AsyncGenerator, Dict, List, Optional, Tuple

from app.core.config import get_settings

_SAMPLE_SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="180" viewBox="0 0 520 180">'
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
    '<stop offset="0%" stop-color="#1976d2"/><stop offset="100%" stop-color="#7c4dff"/>'
    "</linearGradient></defs>"
    '<rect width="520" height="180" rx="14" fill="url(#g)"/>'
    '<rect x="28" y="45" width="130" height="90" rx="8" fill="rgba(255,255,255,0.18)" stroke="#fff"/>'
    '<text x="93" y="95" fill="#fff" font-family="sans-serif" font-size="14" text-anchor="middle">React + MUI</text>'
    '<rect x="195" y="45" width="130" height="90" rx="8" fill="rgba(255,255,255,0.18)" stroke="#fff"/>'
    '<text x="260" y="95" fill="#fff" font-family="sans-serif" font-size="14" text-anchor="middle">FastAPI SSE</text>'
    '<rect x="362" y="45" width="130" height="90" rx="8" fill="rgba(255,255,255,0.18)" stroke="#fff"/>'
    '<text x="427" y="95" fill="#fff" font-family="sans-serif" font-size="14" text-anchor="middle">Cache + SQLite</text>'
    '<line x1="158" y1="90" x2="195" y2="90" stroke="#fff" stroke-width="2"/>'
    '<line x1="325" y1="90" x2="362" y2="90" stroke="#fff" stroke-width="2"/>'
    "</svg>"
)
_SAMPLE_IMAGE_DATA_URI = (
    "data:image/svg+xml;base64," + base64.b64encode(_SAMPLE_SVG.encode("utf-8")).decode("ascii")
)


def _build_mock_response(prompt: str, tone: str = "balanced") -> Tuple[str, Optional[List[str]]]:
    """Return deterministic rich Markdown + optional choice chips based on prompt keywords."""
    p = prompt.lower()

    if "pie" in p:
        text = (
            f"### Traffic Distribution ({tone} mode)\n\n"
            "Here is a **pie chart** breakdown rendered inline via `recharts`:\n\n"
            "```chart\n"
            '{\n'
            '  "type": "pie",\n'
            '  "title": "Channel Share (%)",\n'
            '  "data": [\n'
            '    { "name": "Direct", "value": 42 },\n'
            '    { "name": "Organic", "value": 31 },\n'
            '    { "name": "Referral", "value": 17 },\n'
            '    { "name": "Social", "value": 10 }\n'
            "  ]\n"
            "}\n"
            "```\n"
        )
        return text, ["Show a bar chart", "Show a line chart", "Show a code example"]

    if "line" in p:
        text = (
            f"### Weekly Latency Trend ({tone} mode)\n\n"
            "Here is a **line chart** showing p95 response latency in milliseconds:\n\n"
            "```chart\n"
            '{\n'
            '  "type": "line",\n'
            '  "title": "p95 Latency (ms)",\n'
            '  "data": [\n'
            '    { "name": "Mon", "value": 145 },\n'
            '    { "name": "Tue", "value": 132 },\n'
            '    { "name": "Wed", "value": 118 },\n'
            '    { "name": "Thu", "value": 96 },\n'
            '    { "name": "Fri", "value": 84 }\n'
            "  ]\n"
            "}\n"
            "```\n"
        )
        return text, ["Show a pie chart", "Show a table", "Show an image"]

    if "chart" in p or "graph" in p:
        text = (
            f"### Monthly Active Users ({tone} mode)\n\n"
            "Here is a **bar chart** generated from a fenced `chart` JSON block:\n\n"
            "```chart\n"
            '{\n'
            '  "type": "bar",\n'
            '  "title": "Monthly Active Users",\n'
            '  "data": [\n'
            '    { "name": "Jan", "value": 420 },\n'
            '    { "name": "Feb", "value": 580 },\n'
            '    { "name": "Mar", "value": 740 },\n'
            '    { "name": "Apr", "value": 910 },\n'
            '    { "name": "May", "value": 1180 }\n'
            "  ]\n"
            "}\n"
            "```\n"
        )
        return text, ["Show a line chart", "Show a pie chart", "Show a table"]

    if "table" in p:
        text = (
            f"### Architecture Comparison ({tone} mode)\n\n"
            "| Layer | Technology | Purpose |\n"
            "| :--- | :--- | :--- |\n"
            "| **API** | FastAPI + Pydantic v2 | Async REST & SSE streaming |\n"
            "| **Cache** | Redis / TTLCache | Zero-dependency cached reads |\n"
            "| **DB** | SQLite + Alembic | Versioned persistent history |\n"
            "| **UI** | React + MUI + Recharts | Rich Markdown & inline charts |\n\n"
            "You can also export this conversation as `.md` or `.json` from the top bar."
        )
        return text, ["Show a chart", "Show a code example", "Show an image"]

    if "code" in p:
        text = (
            f"### Python & TypeScript Snippets ({tone} mode)\n\n"
            "Use the copy button on the top-right of each code block:\n\n"
            "```python\n"
            "async def stream_tokens(prompt: str):\n"
            '    for word in f"Echo: {prompt}".split(" "):\n'
            '        yield f"data: {word}\\n\\n"\n'
            "```\n\n"
            "```typescript\n"
            "export const toggleTheme = (mode: 'light' | 'dark') =>\n"
            "  mode === 'light' ? 'dark' : 'light';\n"
            "```\n"
        )
        return text, ["Show a chart", "Show a table", "Show choices"]

    if "image" in p:
        text = (
            f"### System Architecture Diagram ({tone} mode)\n\n"
            f"![Fullstack Architecture]({_SAMPLE_IMAGE_DATA_URI})\n\n"
            "Rendered inline as a responsive image inside the message bubble."
        )
        return text, ["Show a chart", "Show a code example", "Show a table"]

    if "choice" in p or "menu" in p:
        text = (
            f"### Interactive Choice Menu ({tone} mode)\n\n"
            "Select any of the prompt chips below to trigger a follow-up turn automatically:\n\n"
            "- **Charts**: Bar, line, and pie visualizations\n"
            "- **Tables**: GitHub-Flavored Markdown comparison tables\n"
            "- **Code**: Syntax-highlighted blocks with copy buttons\n"
            "- **Images**: Inline responsive diagrams"
        )
        return text, ["Show a chart", "Show a table", "Show a code example", "Show an image"]

    text = (
        f"Here is a **{tone}** response to: *\"{prompt.strip()}\"*\n\n"
        "Everything is running in **offline-ready deterministic mode** with SSE streaming. "
        "Try one of these keywords or click a chip below:\n\n"
        "- `chart` / `line` / `pie` — inline Recharts visualizations\n"
        "- `table` — GFM comparison table\n"
        "- `code` — syntax-highlighted code with copy button\n"
        "- `image` — inline architecture diagram\n"
        "- `choices` — interactive prompt chips"
    )
    return text, ["Show a chart", "Show a table", "Show a code example", "Show an image"]


async def stream_assistant_response(
    history: List[Dict[str, str]],
    prompt: str,
    model: str = "gpt-4o-mini",
    tone: str = "balanced",
) -> AsyncGenerator[Dict[str, object], None]:
    """Yield SSE event dicts: {'type': 'token', 'content': ...} and optional {'type': 'choices', ...}."""
    settings = get_settings()

    api_key = settings.OPENAI_API_KEY or settings.GEMINI_API_KEY
    if api_key:
        try:
            from openai import AsyncOpenAI

            using_gemini = not settings.OPENAI_API_KEY and bool(settings.GEMINI_API_KEY)
            client = AsyncOpenAI(
                api_key=api_key,
                base_url=(
                    "https://generativelanguage.googleapis.com/v1beta/openai/"
                    if using_gemini
                    else None
                ),
            )
            if using_gemini:
                chosen_model = (
                    model if model and model.startswith("gemini-") else settings.GEMINI_MODEL
                )
            else:
                chosen_model = model or settings.OPENAI_MODEL

            messages = [
                {
                    "role": "system",
                    "content": (
                        f"You are a helpful AI assistant. Respond in a {tone} tone. "
                        "When presenting chartable data, you may use a fenced ```chart JSON block "
                        'with {"type":"bar"|"line"|"pie","title":"...","data":[{"name":"...","value":123}]}.'
                    ),
                },
                *history[-10:],
                {"role": "user", "content": prompt},
            ]
            stream = await client.chat.completions.create(
                model=chosen_model,
                messages=messages,  # type: ignore[arg-type]
                stream=True,
            )
            async for chunk in stream:
                delta = chunk.choices[0].delta.content if chunk.choices else None
                if delta:
                    yield {"type": "token", "content": delta}
            return
        except Exception as exc:
            provider = "Gemini" if not settings.OPENAI_API_KEY else "OpenAI"
            yield {
                "type": "token",
                "content": f"*{provider} API fallback ({exc}):*\n\n",
            }

    full_text, choices = _build_mock_response(prompt, tone=tone)
    # Stream in small 6-character chunks for smooth, observable token-by-token rendering
    chunk_size = 6
    for i in range(0, len(full_text), chunk_size):
        yield {"type": "token", "content": full_text[i : i + chunk_size]}
        await asyncio.sleep(0.015)

    if choices:
        yield {"type": "choices", "choices": choices}
