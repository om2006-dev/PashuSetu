import re
import textwrap


class TextChunker:
    """
    Splits documents at "##" headings, then packs whole lines into chunks small
    enough for the embedding model (all-MiniLM-L6-v2 reads at most 256 tokens).
    Every chunk repeats its title, section heading and any table header, and
    keeps the whole section so retrieval can hand it to the model.
    """
    def __init__(self, max_chars=600):
        self.max_chars = max_chars

    def chunk_documents(self, documents):
        chunks = []
        for doc in documents:
            for section in re.split(r"(?m)^(?=## )", doc["content"]):
                full_section = f"{doc['title']}\n{section.strip()}"
                for text in self._split_section(doc["title"], section):
                    chunks.append({
                        "chunk_id": f"chunk_{len(chunks) + 1}",
                        "source": doc["source"],
                        "title": doc["title"],
                        "animal_type": doc.get("animal_type", "all"),
                        "content": text,
                        "section": full_section,
                        "word_count": len(text.split())
                    })
        return chunks

    def _split_section(self, title, section):
        lines = [line.strip() for line in section.splitlines()
                 if line.strip() and not line.startswith("# ")]
        header = [title]
        if lines and lines[0].startswith("## "):
            header.append(lines.pop(0)[3:])
        if len(lines) > 1 and lines[0].startswith("|") and set(lines[1]) <= set("|-: "):
            header += lines[:2]
            lines = lines[2:]

        room = max(self.max_chars - len("\n".join(header)), 200)
        body, size = [], 0
        for line in lines:
            for part in textwrap.wrap(line, room):
                if body and size + len(part) > room:
                    yield "\n".join(header + body)
                    body, size = [], 0
                body.append(part)
                size += len(part) + 1
        if body:
            yield "\n".join(header + body)
