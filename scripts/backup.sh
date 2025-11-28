#!/bin/bash
# scripts/backup.sh
# Database backup script

BACKUP_DIR="/var/backups/postgresql"
DB_NAME="smart_room_manager"
DB_USER="postgres"
RETENTION_DAYS=30

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}📦 Starting database backup...${NC}"

# Create backup directory
mkdir -p $BACKUP_DIR

# Generate backup filename
BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_${BACKUP_DATE}.sql.gz"

# Create backup
echo "Backing up database: $DB_NAME"
pg_dump -U $DB_USER $DB_NAME | gzip > $BACKUP_FILE

if [ $? -eq 0 ]; then
    SIZE=$(du -h $BACKUP_FILE | cut -f1)
    echo -e "${GREEN}✅ Backup created: $BACKUP_FILE ($SIZE)${NC}"
else
    echo -e "${RED}❌ Backup failed${NC}"
    exit 1
fi

# Delete old backups
echo "Cleaning old backups (keeping last $RETENTION_DAYS days)..."
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
echo -e "${GREEN}✅ Old backups cleaned${NC}"

# Upload to S3 (optional)
if command -v aws &> /dev/null; then
    echo "Uploading to S3..."
    aws s3 cp $BACKUP_FILE s3://your-backup-bucket/database-backups/ 2>/dev/null && \
        echo -e "${GREEN}✅ Backup uploaded to S3${NC}" || \
        echo -e "${YELLOW}⚠️  S3 upload skipped${NC}"
fi

# Backup list
echo ""
echo "Recent backups:"
ls -lh $BACKUP_DIR | tail -5

echo -e "${GREEN}✅ Backup completed${NC}"
