# The Modano backend, for any host that runs containers (Cloud Run, Render).
# Build from the project folder: the try-on also reads the shop's own pictures.
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PIP_NO_CACHE_DIR=1
WORKDIR /srv
RUN apt-get update && apt-get install -y --no-install-recommends libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*
COPY backend/pyproject.toml backend/pyproject.toml
RUN python -c "import tomllib; print('\n'.join(tomllib.load(open('backend/pyproject.toml','rb'))['project']['dependencies']))" > /tmp/req.txt \
    && pip install -r /tmp/req.txt
COPY backend/app backend/app
COPY backend/scripts backend/scripts
COPY frontend/public/sample-products frontend/public/sample-products
RUN useradd --create-home modano
USER modano
WORKDIR /srv/backend
# One worker: an unfinished live picture is tracked in memory, so it is never paid for twice.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1 --proxy-headers --forwarded-allow-ips='*'"]
