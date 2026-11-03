FROM python:3.13-alpine
WORKDIR /app
RUN addgroup -g 10001 eye && adduser -D -u 10001 -G eye eye && mkdir /data && chown eye:eye /data
COPY --chown=eye:eye server.py plans.json ./
COPY --chown=eye:eye test_server.py /tmp/test_server.py
USER eye
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 EYE_DB_PATH=/data/eye.db PORT=8080
RUN PYTHONPATH=/app python -m unittest discover -s /tmp -p test_server.py -v && rm /tmp/test_server.py
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/health', timeout=3)" || exit 1
CMD ["python", "server.py"]
