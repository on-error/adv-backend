# Makefile for adv-backend Docker operations

.PHONY: help build up down restart logs clean dev prod setup migrate seed test lint format

# Default target
help: ## Show this help message
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# Development commands
dev: ## Start development environment (infrastructure only)
	@echo "🚀 Starting development environment..."
	docker-compose -f docker-compose.dev.yml up -d
	@echo "✅ Development environment started!"
	@echo "📝 Run 'make dev-app' to start the application locally"

dev-app: ## Start application in development mode (requires dev infrastructure)
	@echo "🚀 Starting application in development mode..."
	npm run dev

dev-logs: ## View development logs
	docker-compose -f docker-compose.dev.yml logs -f

dev-down: ## Stop development environment
	@echo "🛑 Stopping development environment..."
	docker-compose -f docker-compose.dev.yml down

# Production commands
prod: ## Start production environment
	@echo "🚀 Starting production environment..."
	docker-compose up -d
	@echo "✅ Production environment started!"

prod-logs: ## View production logs
	docker-compose logs -f

prod-down: ## Stop production environment
	@echo "🛑 Stopping production environment..."
	docker-compose down

# Build commands
build: ## Build Docker images
	@echo "🔨 Building Docker images..."
	docker-compose build

build-dev: ## Build development images
	@echo "🔨 Building development images..."
	docker-compose -f docker-compose.dev.yml build

build-no-cache: ## Build Docker images without cache
	@echo "🔨 Building Docker images without cache..."
	docker-compose build --no-cache

# Database commands
migrate: ## Run database migrations
	@echo "🗄️ Running database migrations..."
	docker-compose exec api npx prisma migrate deploy

migrate-dev: ## Run database migrations in development
	@echo "🗄️ Running database migrations in development..."
	docker-compose -f docker-compose.dev.yml exec postgres psql -U postgres -d adv-backend -c "SELECT 1;" 2>/dev/null || echo "Database not ready, please start dev environment first"
	npx prisma migrate deploy

migrate-reset: ## Reset database (WARNING: This will delete all data)
	@echo "⚠️ Resetting database..."
	docker-compose exec api npx prisma migrate reset --force

migrate-reset-dev: ## Reset database in development
	@echo "⚠️ Resetting database in development..."
	npx prisma migrate reset --force

generate: ## Generate Prisma client
	@echo "🔧 Generating Prisma client..."
	docker-compose exec api npx prisma generate

generate-dev: ## Generate Prisma client in development
	@echo "🔧 Generating Prisma client in development..."
	npx prisma generate

# Setup commands
setup: ## Initial setup (build, start services, migrate)
	@echo "🔧 Running initial setup..."
	@chmod +x scripts/docker-setup.sh
	@./scripts/docker-setup.sh

setup-dev: ## Setup development environment
	@echo "🔧 Setting up development environment..."
	docker-compose -f docker-compose.dev.yml up -d
	@echo "⏳ Waiting for services to be ready..."
	@sleep 10
	@echo "🗄️ Running database migrations..."
	npx prisma migrate deploy
	@echo "✅ Development environment ready!"

# Service management
up: ## Start all services
	@echo "🚀 Starting all services..."
	docker-compose up -d

down: ## Stop all services
	@echo "🛑 Stopping all services..."
	docker-compose down

restart: ## Restart all services
	@echo "🔄 Restarting all services..."
	docker-compose restart

restart-api: ## Restart API service
	@echo "🔄 Restarting API service..."
	docker-compose restart api

restart-worker: ## Restart worker service
	@echo "🔄 Restarting worker service..."
	docker-compose restart worker

# Logging
logs: ## View all logs
	docker-compose logs -f

logs-api: ## View API logs
	docker-compose logs -f api

logs-worker: ## View worker logs
	docker-compose logs -f worker

logs-db: ## View database logs
	docker-compose logs -f postgres

logs-redis: ## View Redis logs
	docker-compose logs -f redis

logs-elastic: ## View Elasticsearch logs
	docker-compose logs -f elasticsearch

# Container management
shell-api: ## Access API container shell
	docker-compose exec api sh

shell-db: ## Access database shell
	docker-compose exec postgres psql -U postgres -d adv-backend

shell-redis: ## Access Redis shell
	docker-compose exec redis redis-cli

shell-elastic: ## Access Elasticsearch shell
	docker-compose exec elasticsearch curl -X GET "localhost:9200/_cluster/health?pretty"

# Scaling
scale-worker: ## Scale worker instances (usage: make scale-worker N=3)
	@echo "📈 Scaling worker instances to $(N)..."
	docker-compose up -d --scale worker=$(N)

scale-api: ## Scale API instances (usage: make scale-api N=3)
	@echo "📈 Scaling API instances to $(N)..."
	docker-compose up -d --scale api=$(N)

# Health checks
health: ## Check service health
	@echo "🏥 Checking service health..."
	@echo "API: $$(docker-compose exec api curl -s http://localhost:3000/health || echo '❌ API not responding')"
	@echo "Database: $$(docker-compose exec postgres pg_isready -U postgres && echo '✅ Database healthy' || echo '❌ Database not responding')"
	@echo "Redis: $$(docker-compose exec redis redis-cli ping && echo '✅ Redis healthy' || echo '❌ Redis not responding')"
	@echo "Elasticsearch: $$(docker-compose exec elasticsearch curl -s http://localhost:9200/_cluster/health | grep -q '"status":"green"' && echo '✅ Elasticsearch healthy' || echo '❌ Elasticsearch not responding')"

status: ## Show service status
	@echo "📊 Service status:"
	docker-compose ps

# Backup and restore
backup-db: ## Backup database
	@echo "💾 Creating database backup..."
	docker-compose exec postgres pg_dump -U postgres adv-backend > backup_$(shell date +%Y%m%d_%H%M%S).sql
	@echo "✅ Database backup created!"

restore-db: ## Restore database (usage: make restore-db FILE=backup.sql)
	@echo "📥 Restoring database from $(FILE)..."
	docker-compose exec -T postgres psql -U postgres adv-backend < $(FILE)
	@echo "✅ Database restored!"

# Cleanup commands
clean: ## Clean up containers and networks
	@echo "🧹 Cleaning up containers and networks..."
	docker-compose down --remove-orphans

clean-volumes: ## Clean up containers, networks, and volumes (WARNING: This will delete all data)
	@echo "🧹 Cleaning up containers, networks, and volumes..."
	docker-compose down -v --remove-orphans

clean-images: ## Remove unused Docker images
	@echo "🧹 Removing unused Docker images..."
	docker image prune -f

clean-all: ## Clean everything (containers, volumes, images)
	@echo "🧹 Cleaning everything..."
	docker-compose down -v --remove-orphans
	docker system prune -af

# Development utilities
test: ## Run tests
	@echo "🧪 Running tests..."
	npm test

lint: ## Run linter
	@echo "🔍 Running linter..."
	npm run lint || echo "No lint script found"

format: ## Format code
	@echo "✨ Formatting code..."
	npm run format || echo "No format script found"

typecheck: ## Run TypeScript type checking
	@echo "🔍 Running type checking..."
	npm run typecheck

# Monitoring
stats: ## Show container resource usage
	@echo "📊 Container resource usage:"
	docker stats --no-stream

monitor: ## Monitor logs in real-time
	@echo "📊 Monitoring all services..."
	docker-compose logs -f

# Quick development workflow
dev-full: setup-dev dev-app ## Full development setup and start

prod-full: build up migrate ## Full production setup

# Environment specific
env-dev: ## Show development environment info
	@echo "🔧 Development Environment:"
	@echo "  - Database: postgresql://postgres:postgres@localhost:5432/adv-backend"
	@echo "  - Redis: redis://localhost:6379"
	@echo "  - Elasticsearch: http://localhost:9200"
	@echo "  - API: http://localhost:3000"

env-prod: ## Show production environment info
	@echo "🚀 Production Environment:"
	@echo "  - API: http://localhost:3000"
	@echo "  - Nginx: http://localhost:80"
	@echo "  - Database: Internal Docker network"
	@echo "  - Redis: Internal Docker network"
	@echo "  - Elasticsearch: Internal Docker network"
