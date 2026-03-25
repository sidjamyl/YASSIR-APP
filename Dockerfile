# Use official Node.js image
FROM node:20-alpine

# Create app group and user
RUN addgroup app && adduser -S -G app app

# Set working directory
WORKDIR /app

# Copy package.json and lock files first (for better cache)
COPY package*.json ./
COPY ./prisma prisma

# Install dependencies
RUN npm ci

# Copy the rest of the app
COPY . .

# Generate Prisma client
RUN npx prisma generate --schema=./prisma/schema.prisma

# Build Next.js app
RUN npm run build



# Fix permissions (as root)
USER root
RUN chown -R app:app /app

# Switch to non-root user
USER app

# Expose port
EXPOSE 3000

# Start the app in production mode
CMD ["npm", "start"]

