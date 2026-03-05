$ErrorActionPreference = "Stop"
$project = "chatjeen-alpha"
$region = "asia-south1"
$service = "chatjeen-backend"
$gcloud = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"

Write-Host "Creating Serverless NEG..."
& $gcloud compute network-endpoint-groups create chatjeen-neg --region=$region --network-endpoint-type=serverless --cloud-run-service=$service --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create NEG" }

Write-Host "Creating Backend Service..."
& $gcloud compute backend-services create chatjeen-backend --global --load-balancing-scheme=EXTERNAL_MANAGED --session-affinity=GENERATED_COOKIE --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create Backend Service" }

Write-Host "Adding backend to backend service..."
& $gcloud compute backend-services add-backend chatjeen-backend --global --network-endpoint-group=chatjeen-neg --network-endpoint-group-region=$region --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to add backend" }

Write-Host "Creating URL Map..."
& $gcloud compute url-maps create chatjeen-url-map --default-service=chatjeen-backend --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create URL map" }

Write-Host "Creating Managed SSL Certificate..."
& $gcloud compute ssl-certificates create chatjeen-cert --domains=chatjeen.online --global --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create SSL cert" }

Write-Host "Creating Target HTTPS Proxy..."
& $gcloud compute target-https-proxies create chatjeen-https-proxy --url-map=chatjeen-url-map --ssl-certificates=chatjeen-cert --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create HTTPS proxy" }

Write-Host "Creating Forwarding Rule..."
& $gcloud compute forwarding-rules create chatjeen-forwarding-rule --load-balancing-scheme=EXTERNAL_MANAGED --network-tier=PREMIUM --address=34.111.129.80 --target-https-proxy=chatjeen-https-proxy --global --ports=443 --project=$project
if ($LASTEXITCODE -ne 0) { throw "Failed to create Forwarding Rule" }

Write-Host "Done."
