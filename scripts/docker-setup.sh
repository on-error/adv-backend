#!/bin/bash

# Docker setup script for adv-backend

echo "🐳 Setting up Docker environment for adv-backend..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please update .env file with your actual values before running the application."
fi

# Create uploads directory
mkdir -p uploads

# Create SSL directory for nginx
mkdir -p ssl

echo "🔧 Building Docker images..."
docker-compose build

echo "🗄️  Starting database services..."
docker-compose up -d postgres redis elasticsearch

echo "⏳ Waiting for services to be ready..."
sleep 10

echo "🔄 Running database migrations..."
docker-compose run --rm api npx prisma migrate deploy

echo "🌱 Seeding database (if needed)..."
# Add your seeding commands here if you have any

echo "✅ Setup complete!"
echo ""
echo "🚀 To start the application:"
echo "   docker-compose up"
echo ""
echo "🛠️  To start in development mode:"
echo "   docker-compose -f docker-compose.dev.yml up"
echo ""
echo "📊 To view logs:"
echo "   docker-compose logs -f"
echo ""
echo "🛑 To stop the application:"
echo "   docker-compose down"
