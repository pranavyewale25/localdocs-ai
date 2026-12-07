# LocalDocs AI

Ask questions about your own notes, manuals, and PDFs. LocalDocs finds relevant passages, sends only those passages to a **local Ollama model**, and shows the excerpts it used so you can check the answer.

**Owner and maintainer:** Pranav Rakesh Yewale. Initial implementation created with AI-assisted coding.

**GitHub:** [@pranavyewale25](https://github.com/pranavyewale25) · [Portfolio repository](https://github.com/pranavyewale25/portfolio).

## What it does

- Searches a folder of Markdown, text, CSV, JSON, log, and PDF files.
- Answers questions with source labels and expandable excerpts.
- Runs as a small local web app using only Python's standard library.
- Calls Ollama on `127.0.0.1`; no hosted AI key or account is needed.
- Reads files without changing them and stores no chat history.
- Binds the web server to `127.0.0.1`, so it is not exposed to your local network.

PDF text extraction is optional. Install `pypdf` with `python -m pip install pypdf` if you want PDF support. Scanned image-only PDFs need OCR first.

## Quick start

1. Install [Ollama](https://ollama.com/download), start it, and download a local model using Ollama's instructions.
2. Use Python 3.10 or newer.
3. Put documents into a folder, then start LocalDocs:

```sh
python server.py --folder ./documents
```

4. Open [http://127.0.0.1:8765](http://127.0.0.1:8765). Choose an installed local model from the menu and ask a question.

Use `--port 8766` if port 8765 is already occupied. The app only lists local models; Ollama cloud model names are filtered out.

## How retrieval works

LocalDocs splits supported files into overlapping text excerpts and ranks them with a lightweight BM25-style lexical scorer. It gives rare matching terms more weight, normalizes for excerpt length, and adds a small boost for exact query phrases. The best matching excerpts go to Ollama's local `/api/chat` endpoint; the model is instructed to answer from those excerpts and cite them. This is intentionally small and transparent: it does not create a vector database or upload documents to a hosted service, and lexical search can still miss paraphrases.

## Limits and privacy

- This is a helpful reader, not a guarantee of correctness. Verify important answers in the cited excerpts.
- Keyword retrieval can miss paraphrases or concepts expressed with different words.
- A maximum of 250 files and 350,000 characters are indexed per question. Individual files over 8 MB are skipped.
- PDF support extracts embedded text only; it does not perform OCR.
- Documents and prompts go to the local Ollama server. Keep Ollama configured for local models if you need fully offline processing.
- The server has no login because it listens only on loopback. Do not change the bind address for an untrusted network.

The app uses Ollama's local API documented at [docs.ollama.com/api](https://docs.ollama.com/api). The local Ollama API is served at `http://localhost:11434`; see [Ollama's API introduction](https://github.com/ollama/ollama/blob/main/docs/api/introduction.mdx).

## Contributing

Please use synthetic documents in bug reports. Never attach confidential files, personal records, or private prompts. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Tests

Run the retrieval and file-boundary checks with:

```sh
python -m unittest discover -s tests -v
```

## License

MIT. Copyright (c) 2026 Pranav Rakesh Yewale. See [LICENSE](LICENSE).
