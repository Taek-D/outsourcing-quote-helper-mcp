FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY src ./src
ENV PORT=8000 HOST=0.0.0.0 NODE_ENV=production
EXPOSE 8000
CMD ["node", "src/server.js"]
