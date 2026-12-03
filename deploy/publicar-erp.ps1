# Compila erp-web y lo copia al servidor (ejecutar en Windows, desde la raiz del repo).
# Uso: .\deploy\publicar-erp.ps1 -Servidor root@147.182.182.133
# Pruebas: lo sirve Caddy en erp.<DOMINIO>. Produccion: nginx con deploy/nginx-erp.conf.
param([Parameter(Mandatory = $true)][string]$Servidor)
$ErrorActionPreference = 'Stop'
Push-Location erp-web
try {
    pnpm install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { throw 'pnpm install fallo' }
    pnpm build
    if ($LASTEXITCODE -ne 0) { throw 'pnpm build fallo' }
} finally { Pop-Location }
ssh $Servidor "rm -rf /opt/garlic/deploy/erp-web.nueva && mkdir -p /opt/garlic/deploy/erp-web.nueva"
scp -r erp-web/dist/* "${Servidor}:/opt/garlic/deploy/erp-web.nueva/"
ssh $Servidor "cd /opt/garlic/deploy && rm -rf erp-web.anterior && (mv erp-web erp-web.anterior 2>/dev/null || true) && mv erp-web.nueva erp-web"
Write-Host 'ERP web publicado.'
