FROM node:24-alpine AS build
WORKDIR /work
COPY package*.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
RUN npm ci
COPY apps/frontend apps/frontend
RUN npm run build -w apps/frontend
FROM nginx:1.27-alpine
COPY --from=build /work/apps/frontend/dist /usr/share/nginx/html
COPY apps/frontend/nginx.conf /etc/nginx/conf.d/default.conf
