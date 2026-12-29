# Etapa 1: build de produção do Angular.
FROM node:22-alpine AS build
WORKDIR /app

# Instala as dependências antes de copiar o código, para o Docker reaproveitar esta camada
# enquanto o package-lock.json não mudar.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Etapa 2: nginx servindo os arquivos estáticos e repassando /api ao backend.
FROM nginx:1.29-alpine
ENV BACKEND_URL=http://host.docker.internal:8080 PORT=80
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 nginx/40-senha-de-entrada.sh /docker-entrypoint.d/40-senha-de-entrada.sh
COPY --from=build /app/dist/ministryhub-web/browser /usr/share/nginx/html
EXPOSE 80
