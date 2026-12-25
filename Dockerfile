FROM node:22-alpine
# Build tools for native modules (better-sqlite3) and JDK for Java exercises
RUN apk add --no-cache python3 make g++ openjdk21-jdk
# Keep Java exercises small and fast inside the container
ENV JAVA_TOOL_OPTIONS="-Xmx256m -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
WORKDIR /app
# Install dependencies
COPY package*.json ./
RUN npm ci --omit=dev
# Copy source
COPY . .
# Data directory for SQLite (mount a persistent volume here)
RUN mkdir -p /app/data /app/backups
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
EXPOSE 8080
CMD ["node", "server.js"]
