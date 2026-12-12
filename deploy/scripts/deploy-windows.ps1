param(
 [string]$InstallRoot="C:\Program Files\Enterprise GRC 360",
 [string]$ApiJar="services\api\target\grc-api.jar"
)
$ErrorActionPreference="Stop"
New-Item -ItemType Directory -Force -Path "$InstallRoot\api","$InstallRoot\web","C:\ProgramData\GRC360\evidence" | Out-Null
Copy-Item $ApiJar "$InstallRoot\api\grc-api.jar" -Force
Write-Host "API artifact copied. Configure a dedicated Windows service identity, environment variables, TLS reverse proxy and service wrapper before production."
