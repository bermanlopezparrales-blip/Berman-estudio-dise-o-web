# Script automático para activar GitHub Pages en repositorio público
# Esto configurará GitHub Pages apuntando a la rama main del repositorio

$RepoUrl = "https://github.com/bermanlopezparrales-blip/Berman-estudio-diseno-web"
$Reponame = "Berman-estudio-diseno-web"

Write-Host "=== Configuración automática de GitHub Pages ===" -ForegroundColor Cyan
Write-Host ""

# Paso 1: Obtener ID del repositorio desde la API
Write-Host "[/] Obteniendo información del repositorio..." -ForegroundColor Yellow

try {
    $RepoInfo = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web
    
    if ($RepoInfo.public) {
        Write-Host "  ✓ Repositorio es PÚBLICO (requisito para GitHub Pages)" -ForegroundColor Green
        
        # Paso 2: Habilitar GitHub Pages en el repositorio
        Write-Host ""
        Write-Host "[/] Activando GitHub Pages..." -ForegroundColor Yellow
        
        $body = @{
            "source" = "gh-pages"
            "branch" = "main"
            "no_animation" = $true
        } | ConvertTo-Json
        
        $Result = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/pages --method PUT -d $body
        
        if ($Result.statuscode -eq 200) {
            Write-Host "  ✓ GitHub Pages activado!" -ForegroundColor Green
            
            # Paso 3: Verificar URL del sitio
            Write-Host ""
            Write-Host "[/] Obteniendo URL del sitio..." -ForegroundColor Yellow
            
            $SiteUrl = ($Result | ConvertFrom-Json).url
            Write-Host "  Sitio disponible en:" -ForegroundColor Cyan
            Write-Host "    $($SiteUrl)" -ForegroundColor Green
            
            # Paso 4: Subir el contenido de dist/ si aún no está en main
            Write-Host ""
            Write-Host "[/] Verificando archivos en rama main..." -ForegroundColor Yellow
            
            git fetch origin
            $MainFiles = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/git/trees/main?recursive=false 2>$null
            
            if (-not ($MainFiles)) {
                # No hay archivos en main, vamos a subir el dist/ completo
                Write-Host "  ⚠ La rama main está vacía o no tiene contenido de GitHub Pages" -ForegroundColor Yellow
                
                # Obtener commit SHA actual de la rama local
                $CurrentCommit = git rev-parse HEAD
                
                # Crear un nuevo commit con el contenido de dist/
                git checkout main -b pages-deploy
                git add dist/
                git commit --allow-empty -m "Deploy: GitHub Pages build"
                
                PushResult = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/git/ref/main --method PUT `
                    -d @{ref="refs/heads/pages-deploy"; sha=$CurrentCommit} 2>$null
                
                git branch -D pages-deploy
            } else {
                Write-Host "  ✓ Archivos detectados en main" -ForegroundColor Green
                
                # Obtener SHA de los archivos dist/
                $MainTree = $MainFiles | ConvertFrom-Json
                $DistFilesInMain = @($MainTree.tree | Where-Object {$_.path -like "dist/*"})
                
                if ($DistFilesInMain.Count -gt 0) {
                    Write-Host "  ✓ Archivos de dist/ ya están en main" -ForegroundColor Green
                } else {
                    Write-Host "  ⚠ Los archivos de dist/ NO están en main" -ForegroundColor Yellow
                    
                    # Añadir y commit el contenido de dist/
                    git add dist/
                    git commit --allow-empty -m "Deploy: Subir build de producción a GitHub Pages"
                }
            }
            
            Write-Host ""
            Write-Host "=== CONFIGURACIÓN COMPLETADA ===" -ForegroundColor Green
            Write-Host ""
            Write-Host "URL del sitio:" -ForegroundColor Cyan
            Write-Host "  $($SiteUrl)" -ForegroundColor LimeGreen
            Write-Host ""
            Write-Host "Puede visitar el sitio en unos minutos para verlo activo." -ForegroundColor Cyan
            
        } else {
            Write-Host "  ✗ Error al activar GitHub Pages: $($Result.error?.message)" -ForegroundColor Red
        }
        
    } else {
        Write-Host "  ✗ El repositorio NO es público. GitHub Pages requiere un repositorio público." -ForegroundColor Red
        Write-Host ""
        Write-Host "Para hacerlo público:" -ForegroundColor Yellow
        Write-Host "  gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web --method PATCH -d @{}" | `
            ForEach-Object { $_.replace('gh api', 'gh api').replace('repos/', 'repos/').replace('/', '\' + '/') } 
        Write-Host "  json {\"private\": false}"
    }
    
} catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
}
