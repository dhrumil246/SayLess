# One process serves the game: FastAPI (api/) plus the built frontend (web/dist).
# docker build -t say-less . && docker run -p 8000:8000 -e SAYLESS_LLM_BASE_URL=... -e SAYLESS_LLM_API_KEY=... say-less

FROM node:22-alpine AS web
WORKDIR /src
COPY docs/design docs/design
COPY web/package.json web/package-lock.json web/
RUN cd web && npm ci
COPY web web
RUN cd web && npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8000
WORKDIR /app
COPY api/requirements.txt api/requirements.txt
RUN pip install --no-cache-dir -r api/requirements.txt
COPY api/app api/app
COPY --from=web /src/web/dist web/dist
RUN useradd --create-home bobo
USER bobo
EXPOSE 8000
# Sessions live in memory, so keep a single worker.
CMD ["sh", "-c", "exec uvicorn app.main:app --app-dir api --host 0.0.0.0 --port ${PORT} --workers 1 --proxy-headers"]
