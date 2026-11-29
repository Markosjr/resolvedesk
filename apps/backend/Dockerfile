FROM node:24-alpine AS build
WORKDIR /work
COPY package*.json ./
COPY apps/backend/package.json apps/backend/package.json
COPY apps/frontend/package.json apps/frontend/package.json
RUN npm ci
COPY apps/backend apps/backend
RUN npm run build -w apps/backend
FROM node:24-alpine
WORKDIR /work
ENV NODE_ENV=production
COPY --from=build /work/node_modules ./node_modules
COPY --from=build /work/apps/backend ./apps/backend
COPY package.json ./
WORKDIR /work/apps/backend
EXPOSE 3000
CMD ["sh","-c","../../node_modules/.bin/prisma migrate deploy && node dist/main.js"]
