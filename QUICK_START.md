# Quick Start Guide

## 🚀 Most Common Commands

### Development

```bash
# Start development environment
make dev

# Start application locally (after dev)
make dev-app

# View development logs
make dev-logs

# Stop development environment
make dev-down
```

### Production

```bash
# Start production environment
make prod

# View production logs
make prod-logs

# Stop production environment
make prod-down
```

### Database

```bash
# Run migrations
make migrate

# Reset database (WARNING: Deletes all data)
make migrate-reset

# Access database shell
make shell-db
```

### Monitoring

```bash
# Check service health
make health

# View all logs
make logs

# View specific service logs
make logs-api
make logs-worker
```

### Cleanup

```bash
# Clean containers
make clean

# Clean everything (WARNING: Deletes all data)
make clean-all
```

## 📋 Full Command List

Run `make help` to see all available commands with descriptions.

## 🔧 First Time Setup

```bash
# 1. Run initial setup
make setup

# 2. Start development environment
make dev

# 3. Start your application locally
make dev-app
```

## 🆘 Troubleshooting

```bash
# Check service status
make status

# Check health
make health

# View logs
make logs

# Restart services
make restart
```
