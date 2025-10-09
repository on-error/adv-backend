# Docker Setup for adv-backend

This document explains how to run the adv-backend application using Docker and Docker Compose.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose installed
- Git (to clone the repository)

## Quick Start

1. **Clone the repository and navigate to the project directory:**

   ```bash
   git clone <your-repo-url>
   cd adv-backend
   ```

2. **Run the setup script:**

   ```bash
   ./scripts/docker-setup.sh
   ```

3. **Start the application:**
   ```bash
   docker-compose up
   ```

## Manual Setup

### 1. Environment Configuration

Create a `.env` file in the root directory with the following variables:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/adv-backend"

# Redis
REDIS_URL="redis://localhost:6379"

# Elasticsearch
ELASTICSEARCH_URL="http://localhost:9200"

# JWT Secrets
JWT_SECRET="your-super-secret-jwt-key-here"
JWT_SECRET_REFRESH="your-super-secret-refresh-jwt-key-here"

# Cloudinary (for file uploads)
CLOUDINARY_CLOUD_NAME="your-cloudinary-cloud-name"
CLOUDINARY_API_KEY="your-cloudinary-api-key"
CLOUDINARY_API_SECRET="your-cloudinary-api-secret"

# Email Configuration
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT="587"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"

# Server Configuration
PORT=3000
NODE_ENV=production
```

### 2. Build and Run

```bash
# Build the Docker image
docker-compose build

# Start all services
docker-compose up -d

# Run database migrations
docker-compose exec api npx prisma migrate deploy

# View logs
docker-compose logs -f
```

## Services

The Docker Compose setup includes the following services:

### Core Services

- **api**: Main Node.js application server
- **worker**: Background job processor (BullMQ workers)
- **postgres**: PostgreSQL database
- **redis**: Redis for caching and job queues
- **elasticsearch**: Elasticsearch for audit logs

### Optional Services

- **nginx**: Reverse proxy and load balancer

## Development vs Production

### Development Mode

For development, use the development compose file:

```bash
# Start only infrastructure services for development
docker-compose -f docker-compose.dev.yml up -d

# Run your application locally
npm run dev
```

### Production Mode

For production deployment:

```bash
# Start all services
docker-compose up -d

# Scale workers if needed
docker-compose up -d --scale worker=3
```

## Common Commands

### Start/Stop Services

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: This will delete all data)
docker-compose down -v
```

### Database Operations

```bash
# Run migrations
docker-compose exec api npx prisma migrate deploy

# Reset database
docker-compose exec api npx prisma migrate reset

# Generate Prisma client
docker-compose exec api npx prisma generate
```

### Viewing Logs

```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api
docker-compose logs -f worker
docker-compose logs -f postgres
```

### Accessing Services

```bash
# Access API container
docker-compose exec api sh

# Access database
docker-compose exec postgres psql -U postgres -d adv-backend

# Access Redis
docker-compose exec redis redis-cli
```

## Health Checks

All services include health checks:

- **API**: HTTP endpoint check on port 3000
- **PostgreSQL**: `pg_isready` command
- **Redis**: `redis-cli ping` command
- **Elasticsearch**: Cluster health check

## Monitoring

### Service Status

```bash
# Check service status
docker-compose ps

# Check service health
docker-compose exec api curl http://localhost:3000/health
```

### Resource Usage

```bash
# View resource usage
docker stats
```

## Troubleshooting

### Common Issues

1. **Port conflicts**: Make sure ports 3000, 5432, 6379, 9200 are not in use
2. **Permission issues**: Ensure Docker has proper permissions
3. **Memory issues**: Elasticsearch needs at least 1GB RAM

### Debug Commands

```bash
# Check container logs
docker-compose logs api

# Check container status
docker-compose ps

# Restart a specific service
docker-compose restart api

# Rebuild and restart
docker-compose up --build -d
```

### Database Issues

```bash
# Reset database
docker-compose down -v
docker-compose up -d postgres
docker-compose exec api npx prisma migrate deploy
```

## Scaling

### Horizontal Scaling

```bash
# Scale API instances
docker-compose up -d --scale api=3

# Scale worker instances
docker-compose up -d --scale worker=5
```

### Load Balancing

The nginx service provides load balancing for multiple API instances.

## Security Considerations

1. **Environment Variables**: Never commit `.env` files to version control
2. **Secrets**: Use Docker secrets for sensitive data in production
3. **Network**: Services communicate through Docker's internal network
4. **Volumes**: Database data is persisted in Docker volumes

## Production Deployment

For production deployment:

1. Use environment-specific compose files
2. Set up proper secrets management
3. Configure SSL/TLS certificates
4. Set up monitoring and logging
5. Use a container orchestration platform (Kubernetes, Docker Swarm)

## Backup and Recovery

### Database Backup

```bash
# Create backup
docker-compose exec postgres pg_dump -U postgres adv-backend > backup.sql

# Restore backup
docker-compose exec -T postgres psql -U postgres adv-backend < backup.sql
```

### Volume Backup

```bash
# Backup volumes
docker run --rm -v adv-backend_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres_backup.tar.gz -C /data .
```

## Support

For issues related to Docker setup, check:

1. Docker logs: `docker-compose logs`
2. Service health: `docker-compose ps`
3. Resource usage: `docker stats`
4. Network connectivity: `docker network ls`
