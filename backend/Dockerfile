FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    # Tunables (override in your platform's env settings):
    WEB_CONCURRENCY=2 \
    FORWARDED_ALLOW_IPS=*
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN useradd --create-home appuser && mkdir -p /app/media && chown -R appuser /app
USER appuser

EXPOSE 8000
# Container health = API up and database reachable (GET /api/health).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=4).status == 200 else 1)"
# Apply migrations, then serve. Keep-alive is longer than typical proxy idle timeouts so
# connections aren't dropped under load. WEB_CONCURRENCY ≈ 2 × CPU cores is a good start.
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips \"$FORWARDED_ALLOW_IPS\" --workers $WEB_CONCURRENCY --timeout-keep-alive 75"]
