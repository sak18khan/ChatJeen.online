$ErrorActionPreference = "Stop"
$project = "chatjeen-alpha"
$gcloud = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"

Write-Host "Creating HTTP-to-HTTPS redirect URL Map using import..."
$yaml = @"
kind: compute#urlMap
name: http-to-https-redirect
defaultUrlRedirect:
  redirectResponseCode: MOVED_PERMANENTLY_DEFAULT
  httpsRedirect: true
"@
$yaml | Set-Content http-redirect.yaml

& $gcloud compute url-maps import http-to-https-redirect --source=http-redirect.yaml --global --project=$project --quiet
# Ignore the error if it's the "Only validateForProxyless can be changed" bug from earlier

Write-Host "Creating HTTP Target Proxy..."
& $gcloud compute target-http-proxies create http-redirect-proxy --url-map=http-to-https-redirect --project=$project
if ($LASTEXITCODE -ne 0) { Write-Host "HTTP target proxy might already exist, continuing..." }

Write-Host "Creating Port 80 Forwarding Rule..."
& $gcloud compute forwarding-rules create http-redirect-rule --load-balancing-scheme=EXTERNAL_MANAGED --network-tier=PREMIUM --address=34.111.129.80 --target-http-proxy=http-redirect-proxy --global --ports=80 --project=$project
if ($LASTEXITCODE -ne 0) { Write-Host "Forwarding rule might already exist, continuing..." }

Write-Host "Done setting up HTTP-to-HTTPS redirect."
Remove-Item http-redirect.yaml -ErrorAction SilentlyContinue
