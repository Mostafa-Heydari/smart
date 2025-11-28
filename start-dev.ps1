# Start Backend in a new window
Write-Host "🚀 Starting Backend in new window..."
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd 'D:\smart-meeting-room-manager-(persian) (2)\backend'; npm run dev"

# Wait for backend to start
Start-Sleep -Seconds 5

# Start Frontend in a new window
Write-Host "🚀 Starting Frontend in new window..."
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd 'D:\smart-meeting-room-manager-(persian) (2)'; npm run dev"

Write-Host "✅ Both servers should be running now!"
Write-Host "🌐 Frontend: http://localhost:3000"
Write-Host "🔌 Backend: http://localhost:5000"
