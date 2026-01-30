FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source code (including schema.sql)
COPY src ./src

# Build TypeScript
RUN npm run build

# Copy schema.sql to dist for migration script
RUN cp src/db/schema.sql dist/db/schema.sql

# Expose port
EXPOSE 4000

# Wait for database to be ready, then run migrations and start server
CMD ["sh", "-c", "sleep 5 && node dist/db/migrate.js && npm start"]
