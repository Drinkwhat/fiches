FROM node:18-alpine

WORKDIR /app

# Copy package files PRIMA del codice (per caching)
COPY package*.json ./
RUN npm ci --only=production

# Copy client package
COPY client/package*.json client/
WORKDIR /app/client
RUN npm ci

# Build client
COPY client/ .
RUN npm run build

# Copy server code
WORKDIR /app
COPY server/ ./server/

# Create data directory for database
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["npm", "start"]
