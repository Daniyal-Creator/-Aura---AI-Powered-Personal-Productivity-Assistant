# Deployment Guide for Aura

This guide covers deployment options for the Aura AI-Powered Personal Productivity Assistant.

## Prerequisites

- Node.js 18.x or higher
- PostgreSQL 16 or higher
- Redis (for caching and rate limiting)
- Domain name (for production)

## Environment Variables

### Backend Environment Variables

Create a `.env` file in the backend directory with the following variables:

```bash
# Database
DB_HOST=your_db_host
DB_PORT=5432
DB_NAME=aura
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DATABASE_URL=postgresql://user:password@host:5432/aura

# JWT
JWT_SECRET=your_jwt_secret_at_least_32_characters
JWT_REFRESH_SECRET=your_refresh_token_secret_at_least_32_characters

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Server
PORT=3001
NODE_ENV=production
FRONTEND_URL=https://yourdomain.com

# External Services
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
NOTION_CLIENT_ID=your_notion_client_id
NOTION_CLIENT_SECRET=your_notion_client_secret
TRELLO_API_KEY=your_trello_api_key
```

### Frontend Environment Variables

Create a `.env.local` file in the frontend directory with the following variables:

```bash
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_APP_NAME=Aura
NEXT_PUBLIC_ENABLE_AI_FEATURES=true
NEXT_PUBLIC_ENABLE_INTEGRATIONS=true
```

## Deployment Options

### Option 1: Vercel (Recommended)

#### Backend Deployment

1. **Prepare the Backend**:

   ```bash
   cd backend
   npm install --production
   npm run build
   ```

2. **Deploy to Vercel**:

   ```bash
   npm install -g vercel
   vercel --prod
   ```

3. **Configure Environment Variables**:
   - Go to Vercel dashboard
   - Add all backend environment variables
   - Set the root directory to `backend`

#### Frontend Deployment

1. **Prepare the Frontend**:

   ```bash
   cd frontend
   npm install --production
   npm run build
   ```

2. **Deploy to Vercel**:

   ```bash
   vercel --prod
   ```

3. **Configure Environment Variables**:
   - Go to Vercel dashboard
   - Add all frontend environment variables
   - Set the root directory to `frontend`

### Option 2: Docker

#### Backend Dockerfile

Create a `backend/Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
```

#### Frontend Dockerfile

Create a `frontend/Dockerfile`:

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./package*.json ./
COPY . .
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

#### Docker Compose

Create a `docker-compose.yml`:

```yaml
version: "3.8"

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: aura
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: your_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    environment:
      - DB_HOST=postgres
      - DB_PORT=5432
      - DB_NAME=aura
      - DB_USER=postgres
      - DB_PASSWORD=your_password
      - DATABASE_URL=postgresql://postgres:your_password@postgres:5432/aura
      - REDIS_URL=redis://redis:6379
    ports:
      - "3001:3001"
    depends_on:
      - postgres
      - redis

  frontend:
    build: ./frontend
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:3001
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
```

### Option 3: Traditional Hosting

#### Backend on a VPS

1. **Server Setup**:

   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PM2
   sudo npm install -g pm2
   ```

2. **Deploy Application**:

   ```bash
   # Clone repository
   git clone https://github.com/your-username/aura.git
   cd aura

   # Install dependencies
   npm run install:all

   # Build backend
   npm run build:backend

   # Start with PM2
   pm2 start backend/src/server.js --name "aura-backend"
   ```

3. **Configure Nginx**:
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location /api {
           proxy_pass http://localhost:3001;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

#### Frontend on Vercel/Netlify

1. **Build and Deploy**:

   ```bash
   cd frontend
   npm install --production
   npm run build

   # Deploy to Vercel
   vercel --prod

   # Or deploy to Netlify
   npm install -g netlify-cli
   netlify deploy --prod --dir=.next
   ```

## Database Setup

### Production Database

1. **Create Database**:

   ```sql
   CREATE DATABASE aura;
   CREATE USER aura_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE aura TO aura_user;
   ```

2. **Run Migrations**:
   ```bash
   cd backend
   npm run db:migrate
   ```

### Database Backup

Set up automated backups:

```bash
# Daily backup script
0 2 * * * pg_dump -U aura_user -h localhost aura > /backups/aura_$(date +\%Y\%m\%d).sql
```

## Monitoring and Logging

### Application Monitoring

1. **Set up monitoring**:

   - Use Vercel Analytics for frontend
   - Set up Sentry for error tracking
   - Monitor server resources

2. **Log Management**:
   ```bash
   # Configure log rotation
   sudo nano /etc/logrotate.d/aura
   ```

## Security Considerations

1. **Environment Variables**:

   - Never commit `.env` files to version control
   - Use different secrets for development and production
   - Rotate API keys regularly

2. **Database Security**:

   - Use SSL connections
   - Implement connection pooling
   - Regular security updates

3. **API Security**:
   - Implement rate limiting
   - Use HTTPS in production
   - Validate all inputs
   - Implement CORS properly

## Performance Optimization

1. **Backend**:

   - Enable query caching
   - Use connection pooling
   - Implement CDN for static assets

2. **Frontend**:
   - Enable Next.js Image Optimization
   - Implement code splitting
   - Use static generation where possible

## Troubleshooting

### Common Issues

1. **Database Connection Errors**:

   - Check connection string
   - Verify database is running
   - Check firewall settings

2. **Build Failures**:

   - Clear node_modules
   - Check Node.js version compatibility
   - Verify all dependencies are installed

3. **Deployment Issues**:
   - Check environment variables
   - Verify build output
   - Check server logs

### Getting Help

- Check the [GitHub Issues](https://github.com/your-username/aura/issues)
- Review the [Documentation](https://github.com/your-username/aura/wiki)
- Join our [Discord Community](https://discord.gg/aura)
