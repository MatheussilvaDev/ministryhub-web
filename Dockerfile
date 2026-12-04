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
ENV BACKEND_URL=http://host.docker.internal:8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/ministryhub-web/browser /usr/share/nginx/html
EXPOSE 80
