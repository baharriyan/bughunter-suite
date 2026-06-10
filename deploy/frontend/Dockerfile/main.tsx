# Build the React frontend (clone from your repo or COPY local source)
FROM node:20-alpine AS build
WORKDIR /app

ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}

# Copy your frontend project root (everything from the Figma Make project's src/, package.json, vite.config.ts)
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install

COPY . .

# Update src/app/lib/store.ts to point to VITE_API_URL instead of Supabase before build
# (atau bisa edit langsung manual sebelum build)
RUN pnpm build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
