# L'API et le front, en trois étapes :
# - dev : la tranche lancée par « docker compose up », en mode développement (ADR 0011) ;
# - build : le front et l'API compilés ;
# - production, la dernière : ce que « docker build -t app-prod . » construit.
# Le dev container a sa propre image : .devcontainer/Dockerfile.
FROM node:24-trixie-slim AS base

WORKDIR /app
# husky installe les hooks git : sans objet dans une image
ENV HUSKY=0

COPY package.json package-lock.json ./
COPY api/package.json api/
COPY web/package.json web/

FROM base AS dev

RUN npm ci

COPY api api
COPY web web

EXPOSE 3000 5173
CMD ["npm", "run", "dev"]

FROM dev AS build

RUN npm run build

FROM base AS production

ENV NODE_ENV=production
# Seules les dépendances de l'API : le front est déjà compilé. Sans les scripts, « prepare » n'appelle pas husky.
RUN npm ci --omit=dev --workspace=api --ignore-scripts \
    && npm cache clean --force

COPY --from=build /app/api/dist api/dist
COPY --from=build /app/web/dist web/dist

# L'API sert le front compilé. Le port est celui que l'hébergeur donne dans PORT.
ENV PORT=3000 \
    WEB_DIST=/app/web/dist
EXPOSE 3000

USER node
CMD ["node", "api/dist/index.js"]
