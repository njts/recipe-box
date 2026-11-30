FROM node:16-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

COPY src ./src
COPY templates ./templates
COPY public ./public

USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
