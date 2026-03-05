$ErrorActionPreference = "Stop"
$project = "chatberry-alpha"
$region = "asia-south1"
$service = "chatjeen-alpha"
$urlMap = "chatjeen-url-map"
$backendService = "chatjeen-backend"

Write-Host "1. Building the React frontend..."
Push-Location frontend
npm run build
Pop-Location

Write-Host "2. Deploying to Cloud Run in $region..."
$gcloud = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"
if (-Not (Test-Path $gcloud)) {
    $gcloud = "gcloud"
}

$redisUrl = "rediss://default:AZNEAAIncDEwYTBhYzA0ZWUxMjk0OTk4YjZjNGEzNDhjODZhN2RlNHAxMzc3MDA@closing-tahr-37700.upstash.io:6379"
& $gcloud run deploy $service --source . --region=$region --project=$project --allow-unauthenticated --timeout=3600 --set-env-vars="REDIS_URL=$redisUrl" --quiet

Write-Host "3. Updating Load Balancer Backend Service..."
$timestamp = Get-Date -Format "o"
& $gcloud compute backend-services update $backendService --global --project=$project --description="Updated for new revision at $timestamp" --session-affinity=GENERATED_COOKIE

Write-Host "4. Hard Purging Cloud CDN cache..."
& $gcloud compute url-maps invalidate-cdn-cache $urlMap --path "/*" --project=$project --async

Write-Host "Deployment and cache purge initiated successfully."
