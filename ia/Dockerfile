FROM python:3.12-slim

WORKDIR /ia
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
COPY data data

EXPOSE 8000
# Le service ne lit que ses fichiers : il n'a pas besoin d'être root
USER nobody
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
