FROM node:20-alpine

WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --prod=false

COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

EXPOSE 8080
CMD ["node", "dist/index.js"]
