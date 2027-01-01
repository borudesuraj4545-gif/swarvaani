FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    SWARVAANI_HOST=0.0.0.0 \
    SWARVAANI_DATA_DIR=/data \
    SWARVAANI_CACHE_DIR=/data/audio_cache

# Install ffmpeg for MP3/WAV conversion, mixing & spectral voice isolation (afftdn + agate)
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY server.py ai_engine.py auth_db.py ./

RUN useradd -m -u 10001 swarvaani \
    && mkdir -p /data/audio_cache \
    && chown -R swarvaani:swarvaani /app /data

USER swarvaani

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=4)" || exit 1

CMD ["python3", "server.py"]
