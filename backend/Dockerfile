# backend/Dockerfile
# Production Docker image for Node.js backend

FROM node:18-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Install dependencies (including devDependencies for build)
COPY package*.json ./
RUN npm ci

# Copy TypeScript config
COPY tsconfig.json ./

# Copy source code
COPY src ./src

# Copy data files
COPY data ./data

# Build TypeScript
RUN npm run build && \
    echo "Build complete, listing dist:" && \
    ls -la dist/

# Create app user (security best practice) - before chown
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Create necessary directories with proper permissions
RUN mkdir -p /app/logs && \
    chown -R nodejs:nodejs /app

# Remove source files, keep only compiled JS
RUN rm -rf src tsconfig.json

# Set environment
ENV NODE_ENV=production
ENV LOG_LEVEL=info

USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 5000) + '/api/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

EXPOSE 5000

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
