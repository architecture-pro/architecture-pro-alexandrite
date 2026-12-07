FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY app.cjs tracing.cjs ./
USER node
EXPOSE 8080
CMD ["node", "--require", "./tracing.cjs", "app.cjs"]
