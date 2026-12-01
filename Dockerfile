FROM node:22-alpine
WORKDIR /app
COPY package.json server.js engine.js config.json index.html ./
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node","server.js"]
