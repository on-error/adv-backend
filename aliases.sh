#!/bin/bash

# Aliases for adv-backend Docker operations
# Source this file: source aliases.sh

# Development aliases
alias dev="make dev"
alias dev-app="make dev-app"
alias dev-logs="make dev-logs"
alias dev-down="make dev-down"

# Production aliases
alias prod="make prod"
alias prod-logs="make prod-logs"
alias prod-down="make prod-down"

# Database aliases
alias migrate="make migrate"
alias migrate-reset="make migrate-reset"
alias db-shell="make shell-db"

# Logging aliases
alias logs="make logs"
alias logs-api="make logs-api"
alias logs-worker="make logs-worker"

# Health and status aliases
alias health="make health"
alias status="make status"

# Cleanup aliases
alias clean="make clean"
alias clean-all="make clean-all"

# Quick setup
alias setup="make setup"
alias build="make build"

echo "✅ Docker aliases loaded! Use 'make help' to see all available commands."
