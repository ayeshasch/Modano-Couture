"""Export the FastAPI OpenAPI schema and a readable contract document."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.main import create_app  # noqa: E402


def main() -> None:
    schema = create_app().openapi()
    docs = ROOT / "docs"
    docs.mkdir(exist_ok=True)
    (docs / "openapi.json").write_text(
        json.dumps(schema, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )

    lines = [
        "# API contract",
        "",
        "Generated from `backend/app` via `backend/scripts/export_openapi.py`.",
        "Do not edit by hand; run the export script after changing routes or schemas.",
        "",
        "Base prefix: `/api/v1` (except `/health`). Error envelope: "
        "`{ \"error\": { \"code\", \"message\" } }`.",
        "",
        "## Endpoints",
        "",
        "| Method | Path | Auth | Summary |",
        "|---|---|---|---|",
    ]
    for path, methods in sorted(schema["paths"].items()):
        for method, operation in sorted(methods.items()):
            auth = "Bearer" if operation.get("security") else "Public"
            summary = operation.get("summary") or operation.get("operationId") or ""
            lines.append(f"| {method.upper()} | `{path}` | {auth} | {summary} |")

    lines.extend(["", "## Schemas", ""])
    for name, definition in sorted(schema.get("components", {}).get("schemas", {}).items()):
        lines.append(f"### {name}")
        lines.append("")
        lines.append("```json")
        lines.append(json.dumps(definition, indent=2, sort_keys=True))
        lines.append("```")
        lines.append("")

    (docs / "api-contract.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
