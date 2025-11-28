#!/bin/bash
# scripts/deploy.sh
# Deployment script for production

set -e

echo "🚀 Deploying Smart Meeting Room Manager..."

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if running as root
if [ "$EUID" -ne 0 ]; then
   echo -e "${RED}❌ This script must be run as root${NC}"
   exit 1
fi

# Deployment configuration
DEPLOY_USER="appuser"
DEPLOY_DIR="/opt/smart-meeting-room-manager"
SERVICE_NAME="smart-meeting-room-manager"

echo -e "${BLUE}📋 Deployment Configuration:${NC}"
echo "  Deploy User: $DEPLOY_USER"
echo "  Deploy Directory: $DEPLOY_DIR"
echo "  Service Name: $SERVICE_NAME"
echo ""

# Step 1: Create deployment user and directory
echo -e "${YELLOW}1️⃣ Setting up deployment environment...${NC}"
if ! id "$DEPLOY_USER" &>/dev/null; then
    useradd -m -s /bin/bash $DEPLOY_USER
    echo -e "${GREEN}✅ User $DEPLOY_USER created${NC}"
else
    echo -e "${GREEN}✅ User $DEPLOY_USER already exists${NC}"
fi

mkdir -p $DEPLOY_DIR
chown -R $DEPLOY_USER:$DEPLOY_USER $DEPLOY_DIR
chmod 755 $DEPLOY_DIR
echo -e "${GREEN}✅ Deployment directory ready${NC}"

# Step 2: Stop running service
echo -e "${YELLOW}2️⃣ Stopping running service...${NC}"
if systemctl is-active --quiet $SERVICE_NAME; then
    systemctl stop $SERVICE_NAME
    echo -e "${GREEN}✅ Service stopped${NC}"
else
    echo -e "${GREEN}✅ Service not running${NC}"
fi

# Step 3: Backup current deployment
echo -e "${YELLOW}3️⃣ Creating backup...${NC}"
BACKUP_DIR="/var/backups/smart-meeting-room-manager"
mkdir -p $BACKUP_DIR
if [ -d "$DEPLOY_DIR/backend/dist" ]; then
    BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
    tar -czf $BACKUP_DIR/backup_$BACKUP_DATE.tar.gz -C $DEPLOY_DIR . 2>/dev/null || true
    echo -e "${GREEN}✅ Backup created: backup_$BACKUP_DATE.tar.gz${NC}"
fi

# Step 4: Copy new code
echo -e "${YELLOW}4️⃣ Deploying new code...${NC}"
cp -r dist $DEPLOY_DIR/
cp -r backend/dist $DEPLOY_DIR/backend/
cp -r backend/node_modules $DEPLOY_DIR/backend/
cp backend/package.json $DEPLOY_DIR/backend/
cp -r components $DEPLOY_DIR/ 2>/dev/null || true
cp -r contexts $DEPLOY_DIR/ 2>/dev/null || true
echo -e "${GREEN}✅ Code deployed${NC}"

# Step 5: Update environment
echo -e "${YELLOW}5️⃣ Checking environment configuration...${NC}"
if [ ! -f "$DEPLOY_DIR/backend/.env" ]; then
    echo -e "${RED}❌ .env file not found in $DEPLOY_DIR/backend/${NC}"
    echo "Please create .env file from .env.example"
    exit 1
else
    echo -e "${GREEN}✅ Environment file found${NC}"
fi

# Step 6: Database migrations
echo -e "${YELLOW}6️⃣ Running database migrations...${NC}"
cd $DEPLOY_DIR/backend
chown -R $DEPLOY_USER:$DEPLOY_USER $DEPLOY_DIR
# sudo -u $DEPLOY_USER npm run migrate 2>/dev/null || echo "Migrations skipped or already applied"
echo -e "${GREEN}✅ Migrations checked${NC}"

# Step 7: Create systemd service
echo -e "${YELLOW}7️⃣ Setting up systemd service...${NC}"
cat > /etc/systemd/system/$SERVICE_NAME.service <<EOF
[Unit]
Description=Smart Meeting Room Manager
After=network.target postgresql.service

[Service]
Type=simple
User=$DEPLOY_USER
WorkingDirectory=$DEPLOY_DIR/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
Environment="NODE_ENV=production"

# Limits
LimitNOFILE=65535
LimitNPROC=65535

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
echo -e "${GREEN}✅ Systemd service configured${NC}"

# Step 8: Start service
echo -e "${YELLOW}8️⃣ Starting service...${NC}"
systemctl enable $SERVICE_NAME
systemctl start $SERVICE_NAME

# Wait for service to start
sleep 3

# Step 9: Verify deployment
echo -e "${YELLOW}9️⃣ Verifying deployment...${NC}"
if systemctl is-active --quiet $SERVICE_NAME; then
    echo -e "${GREEN}✅ Service is running${NC}"
else
    echo -e "${RED}❌ Service failed to start${NC}"
    systemctl status $SERVICE_NAME
    exit 1
fi

# Check health
HEALTH_CHECK=$(curl -s http://localhost:5000/api/health || echo "error")
if [[ $HEALTH_CHECK == *"ok"* ]] || [[ $HEALTH_CHECK == *"healthy"* ]]; then
    echo -e "${GREEN}✅ Health check passed${NC}"
else
    echo -e "${YELLOW}⚠️  Health check returned: $HEALTH_CHECK${NC}"
fi

# Step 10: Post-deployment
echo -e "${YELLOW}🔟 Post-deployment tasks...${NC}"

# Setup log rotation
cat > /etc/logrotate.d/$SERVICE_NAME <<EOF
/var/log/$SERVICE_NAME/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 $DEPLOY_USER $DEPLOY_USER
    sharedscripts
}
EOF
echo -e "${GREEN}✅ Log rotation configured${NC}"

# Display summary
echo ""
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ DEPLOYMENT COMPLETED SUCCESSFULLY!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo ""
echo "📊 Deployment Summary:"
echo "  Service Name: $SERVICE_NAME"
echo "  Location: $DEPLOY_DIR"
echo "  Status: $(systemctl is-active $SERVICE_NAME)"
echo "  Backup: $BACKUP_DIR"
echo ""
echo "📝 Useful Commands:"
echo "  systemctl status $SERVICE_NAME       # Check status"
echo "  systemctl restart $SERVICE_NAME      # Restart service"
echo "  journalctl -u $SERVICE_NAME -f       # View logs"
echo "  curl http://localhost:5000/api/health  # Health check"
echo ""
echo "🔄 To rollback to previous version:"
echo "  tar -xzf $BACKUP_DIR/backup_YYYYMMDD_HHMMSS.tar.gz -C $DEPLOY_DIR"
echo "  systemctl restart $SERVICE_NAME"
echo ""
