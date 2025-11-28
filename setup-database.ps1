# Setup Database Script
# This script applies all SQL migrations to the PostgreSQL database.

Write-Host "🚀 Setting up the database..." -ForegroundColor Green

# Define database connection details
$DB_HOST = "localhost"
$DB_PORT = 5432
$DB_NAME = "smart_room_manager"
$DB_USER = "postgres"
$DB_PASSWORD = "postgres"

# Corrected: Ensure $DB_PASSWORD is used in the psql command
$env:PGPASSWORD = $DB_PASSWORD

# List of migration files
$migrationFiles = @(
    "database/001_initial_schema.sql",
    "database/002_audit_system.sql",
    "database/003_add_booking_participants.sql",
    "database/004_create_rooms_and_equipment_tables.sql"
)

# Apply each migration
foreach ($file in $migrationFiles) {
    Write-Host "Applying migration: $file" -ForegroundColor Yellow
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $file
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Failed to apply migration: $file" -ForegroundColor Red
        exit 1
    }
}

Write-Host "✅ Database setup complete!" -ForegroundColor Green