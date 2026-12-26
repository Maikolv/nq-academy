"""PDF de texto local -> contrato de biblioteca; nunca invoca OCR ni fallback remoto."""
import datetime
import hashlib
import importlib.metadata
import json
import pathlib
import sys

sys.stdout.reconfigure(encoding="utf-8")
try:
    import pdf_inspector

    if importlib.metadata.version("pdf-inspector") != "1.21.0":
        raise ValueError("Version del lector PDF no compatible.")
    file = pathlib.Path(sys.argv[1])
    source_url = sys.argv[2] if len(sys.argv) > 2 else ""
    if not file.is_file() or file.stat().st_size > 8 * 1024 * 1024:
        raise ValueError("El PDF debe ser un archivo de hasta 8 MiB.")
    info = pdf_inspector.detect_pdf(str(file))
    if info.page_count > 20:
        raise ValueError("El PDF supera 20 paginas; divídelo antes de importarlo.")
    # API nativa de texto: no process_pdf_with_ocr, PDFium, ONNX ni modelos.
    text = pdf_inspector.extract_text(str(file)).strip()
    if not text:
        raise ValueError("Este PDF no ofrece texto extraible. OCR desactivado; no se descarga ningun modelo.")
    if len(text) > 50000:
        raise ValueError("El PDF supera 50.000 caracteres; divide el documento.")
    title = str(info.title or file.stem).strip()[:160]
    source = {"filename": file.name[:160], "url": source_url, "parser": "pdf-inspector", "version": "1.21.0"}
    identity = hashlib.sha256(json.dumps([title, text, source], ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
    report = {"app": "nq-academy-documento", "v": 1, "id": identity, "title": title, "text": text, "source": source,
              "createdAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")}
    print(json.dumps(report, ensure_ascii=False))
except Exception as error:
    print(str(error), file=sys.stderr)
    sys.exit(1)
