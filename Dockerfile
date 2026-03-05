# Stage 1: Build Frontend
FROM node:20-alpine as frontend-builder
WORKDIR /app/frontend
COPY frontend/ ./
RUN npm install
ARG VITE_BACKEND_URL=https://chatjeen.online
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
RUN npm run build

# Stage 2: Serve Backend and Frontend
FROM python:3.11-slim
WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy Python backend
COPY . .

# Copy built frontend
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Expose port 8080 (Cloud Run default)
EXPOSE 8080

# Run uvicorn server via python
CMD sh -c "uvicorn server:app --host 0.0.0.0 --port ${PORT:-8080}"
