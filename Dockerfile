FROM node:22-alpine

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY bin ./bin
COPY src ./src

ENTRYPOINT ["node", "bin/biz-verify-mcp.mjs"]
