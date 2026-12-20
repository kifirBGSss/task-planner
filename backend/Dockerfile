FROM node:26-alpine

WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.js db.js ./
COPY routes/ ./routes/

USER node
EXPOSE 3000
CMD ["node", "index.js"]
