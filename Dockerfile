# Einkaufsliste — ein Container, der Frontend + API + SQLite bündelt.
# Node 24+ wegen des eingebauten node:sqlite (kein natives Modul, kein Build-Tooling).
FROM node:24-bookworm-slim

WORKDIR /app

# Abhängigkeiten zuerst (Layer-Caching).
COPY package.json package-lock.json* ./
COPY packages/core/package.json packages/core/
COPY packages/api/package.json packages/api/
COPY packages/web/package.json packages/web/
RUN npm install

# Quellcode + Frontend bauen.
COPY . .
RUN npm run build -w @shoppinglist/web

ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    DB_PATH=/data/app.db

VOLUME ["/data"]
EXPOSE 8080

# Startet die API (tsx), die /api bedient und packages/web/dist statisch ausliefert.
CMD ["npm", "run", "start"]
