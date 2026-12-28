"""Index the bundled Law Commission PDF. Run with Python and PyMuPDF."""

import json
import re
from pathlib import Path

import pymupdf


ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / "public/documents/nepal-constitution-en-second-amendment.pdf"
DESTINATION = ROOT / "lib/constitution-index.json"


def normalized(value, height):
    return round(value / height, 5)


def write_index(document):
    entries = []
    body_lines = {}
    part = 0
    for page_number, page in enumerate(document, 1):
        lines = [
            (line["bbox"], "".join(span["text"] for span in line["spans"]).strip())
            for block in page.get_text("dict", flags=pymupdf.TEXTFLAGS_TEXT)["blocks"]
            for line in block.get("lines", [])
        ]
        body_lines[page_number] = [
            (normalized(box[1], page.rect.height), normalized(box[3], page.rect.height))
            for box, text in lines if text and 0.07 < box[1] / page.rect.height < 0.91
        ]
        for index, (box, text) in enumerate(lines):
            left, top, _, _ = box
            if page_number == 1 and text == "Preamble:":
                entries.append({
                    "id": "preamble", "title": "Preamble",
                    "page": page_number, "top": normalized(top, page.rect.height),
                })
            heading = re.fullmatch(r"(Part|Schedule)-(\d{1,2})", text.lstrip("\uf0a3"))
            if heading and left > 160:
                kind, number = heading.groups()
                number = int(number)
                if kind == "Part":
                    part = number
                    title = lines[index + 1][1]
                else:
                    following = [line for _, line in lines[index + 1:] if line]
                    end_reference = next(i for i, value in enumerate(following) if value.endswith(")"))
                    title = following[end_reference + 1]
                entries.append({
                    "id": f"{kind.lower()}-{number}", "title": title,
                    "page": page_number, "top": normalized(top, page.rect.height),
                })
                continue

            article = re.fullmatch(r"(\d{1,3})\.(?:\s+(.+))?", text)
            if not (article and part and page_number < 185 and 70 <= left <= 75):
                continue
            number = int(article[1])
            # The number and heading usually occupy separate PDF text spans.
            headline = article[2] or lines[index + 1][1]
            title, separator, _ = headline.partition(":")
            if not separator:
                if " (1)" in headline:
                    title = headline.split(" (1)", 1)[0]
                else:
                    title = f"{headline} {lines[index + 2][1].split(':', 1)[0]}"
            entries.append({
                "id": f"article-{number}", "title": title.strip(), "part": part,
                "page": page_number, "top": normalized(top, page.rect.height),
            })

    for kind, count in [("article", 308), ("part", 35), ("schedule", 9)]:
        actual = [entry["id"] for entry in entries if entry["id"].startswith(f"{kind}-")]
        expected = [f"{kind}-{number}" for number in range(1, count + 1)]
        if actual != expected:
            raise ValueError(f"Unexpected {kind} numbering in the PDF")

    for index, entry in enumerate(entries):
        # A Part includes its full run of articles. An article stops at the
        # next heading, even if that heading opens a new part on the same page.
        next_entry = next(
            (item for item in entries[index + 1:]
             if not entry["id"].startswith("part-") or "part" not in item),
            None,
        )
        last_page = next_entry["page"] if next_entry else len(document)
        limit = next_entry["top"] - 0.002 if next_entry else 0.91
        # Preserve a short continuation above the next heading on a shared page.
        if last_page > entry["page"] and not any(top < limit for top, _ in body_lines[last_page]):
            last_page -= 1
            limit = 0.91
        last_line = max((bottom for top, bottom in body_lines[last_page] if top < limit), default=limit)
        entry["endPage"] = last_page
        entry["bottom"] = round(max(entry["top"] if last_page == entry["page"] else 0.07,
                                    min(limit, last_line + 0.004)), 5)

    DESTINATION.write_text(
        json.dumps({"pages": len(document), "entries": entries}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


with pymupdf.open(PDF) as source:
    write_index(source)
