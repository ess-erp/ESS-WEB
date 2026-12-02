# Check ECS Deployment Status
$awsPath = "C:\Program Files\Amazon\AWSCLIV2\aws.exe"

Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  Checking ECS Deployment Status" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# Get service status
$status = & $awsPath ecs describe-services `
    --cluster ess-web-cluster `
    --services ess-web-task-service-ztakm2kh `
    --region ap-southeast-1 `
    --query 'services[0].{deployments:deployments[*].{id:id,status:status,rolloutState:rolloutState,desiredCount:desiredCount,runningCount:runningCount},events:events[0:3]}' `
    --output json | ConvertFrom-Json

Write-Host "📦 Deployments:" -ForegroundColor Yellow
foreach ($deployment in $status.deployments) {
    Write-Host "  ID: $($deployment.id)" -ForegroundColor White
    Write-Host "  Status: $($deployment.status)" -ForegroundColor $(if ($deployment.status -eq "PRIMARY") { "Green" } else { "Yellow" })
    Write-Host "  Rollout: $($deployment.rolloutState)" -ForegroundColor $(if ($deployment.rolloutState -eq "COMPLETED") { "Green" } else { "Yellow" })
    Write-Host "  Tasks: $($deployment.runningCount)/$($deployment.desiredCount)" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host "📝 Recent Events:" -ForegroundColor Yellow
foreach ($event in $status.events) {
    $time = [DateTime]$event.createdAt
    Write-Host "  [$($time.ToString('HH:mm:ss'))] $($event.message)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "🌐 Production URL: https://erp.ess.edu.ph" -ForegroundColor Green
Write-Host "════════════════════════════════════════════════════════" -ForegroundColor Cyan
