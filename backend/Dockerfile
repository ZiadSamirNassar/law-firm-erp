FROM node:22-alpine

WORKDIR /app

# Install dependencies first to leverage Docker layer caching
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy the rest of the source (overridden by the bind mount in development)
COPY . .

EXPOSE 3000

# Development mode with hot-reload
CMD ["npm", "run", "start:dev"]