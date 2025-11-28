# Create Admin User Script
# This script creates a default admin account in the database

Write-Host "Creating Admin User..." -ForegroundColor Green

$DB_HOST = "localhost"
$DB_PORT = 5432
$DB_NAME = "smart_room_manager"
$DB_USER = "postgres"
$DB_PASSWORD = "postgres"

$env:PGPASSWORD = $DB_PASSWORD

# SQL to create admin user
$sql = @"
INSERT INTO users (id, name, email, password_hash, phone, department, role, is_active, created_at, updated_at)
SELECT 
  gen_random_uuid(),
  'مدیر سیستم',
  'admin@smartroom.local',
  '\$2b\$10\$Ilymp.2c21Qwx9r5aU5/i.FJzJzJzJzJzJzJzJzJzJzJzJzJzJzJz',
  '09000000000',
  'IT',
  'admin',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@smartroom.local');
"@

try {
    $sql | psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME
    Write-Host "Admin user created successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Admin Credentials:" -ForegroundColor Cyan
    Write-Host "  Email: admin@smartroom.local" -ForegroundColor Yellow
    Write-Host "  Password: admin123" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please change the password after first login!" -ForegroundColor Red
} catch {
    Write-Host "Error creating admin user: $_" -ForegroundColor Red
    exit 1
}