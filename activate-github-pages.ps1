# Script automatico para configurar GitHub Pages sin intervencion manual
Write-Host "=== Configuracion automatica de GitHub Pages ===" -ForegroundColor Cyan

try {
    # Verificar autentificacion
    Write-Host "[1] Verificando autenticacion con GitHub..." -ForegroundColor Yellow
    $UserResponse = gh api /user
    if ($null -eq $UserResponse) {
        throw "No estas autenticado. Ejecuta: gh auth login"
    }
    Write-Host "  x Autenticado como: $($UserResponse.login)" -ForegroundColor Green
    
    # Verificar si el repositorio es publico
    Write-Host "" "[2] Verificando repositorio..." -ForegroundColor Yellow
    $RepoResponse = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web
    if ($null -eq $RepoResponse) {
        throw "Error al obtener informacion del repositorio"
    }
    
    $isPublic = $RepoResponse.public
    
    if (-not $isPublic) {
        Write-Host "  w El repositorio NO es publico. GitHub Pages requiere repositorio publico." -ForegroundColor Yellow
        Write-Host "" "Para hacerlo publico (si lo deseas):" -ForegroundColor Cyan
        Write-Host "  gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web --method PATCH -d 'json{private=false}'" -ForegroundColor Yellow
    } else {
        Write-Host "  x Repositorio es PUBLICO" -ForegroundColor Green
        
        # Configurar GitHub Pages usando la API correcta
        Write-Host "" "[3] Configurando GitHub Pages..." -ForegroundColor Yellow
        
        $pagesConfig = @{
            "source" = "gh-pages"
            "branch" = "main"
        } | ConvertTo-Json -Compress
        
        try {
            $resultResponse = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/pages --method PUT -d $pagesConfig
            $jsonContent = Get-Content -Raw
            
            # Leer respuesta como JSON
            $statusResponse = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/pages
            
            try {
                $jsonResult = ConvertFrom-Json $statusResponse
                
                if ($null -eq $jsonResult) {
                    throw "Respuesta null de la API de GitHub Pages"
                }
                
                Write-Host "  x GitHub Pages configurado!" -ForegroundColor Green
                
                if (-not [string]::IsNullOrWhiteSpace($jsonResult.state)) {
                    Write-Host "  Estado: $($jsonResult.state)" -ForegroundColor Cyan
                    
                    # Esperar un momento para que la configuracion se aplique
                    Start-Sleep -Seconds 5
                    
                    # Verificar estado actualizado
                    $statusCheck = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/pages
                    $statusJson = ConvertFrom-Json $statusCheck
                    
                    if (-not [string]::IsNullOrWhiteSpace($statusJson.state)) {
                        if ($statusJson.state -eq "active") {
                            Write-Host "  x GitHub Pages ACTIVADO" -ForegroundColor Green
                            Write-Host "" "URL del sitio:" -ForegroundColor Cyan
                            Write-Host "  $($jsonResult.url)" -ForegroundColor LimeGreen
                        
                            # Verificar si dist/ esta en la rama main
                            Write-Host "" "[4] Verificando contenido de main..." -ForegroundColor Yellow
                            $mainContentResponse = gh api repos/bermanlopezparrales-blip/Berman-estudio-diseno-web/git/trees/main?recursive=false
                            
                            if ($null -ne $mainContentResponse) {
                                $treeJson = ConvertFrom-Json $mainContentResponse
                                
                                if ($null -eq $treeJson.tree) {
                                    Write-Host "  w Arbol vacio, verificando manualmente..." -ForegroundColor Yellow
                                    git add dist/
                                    $statusPorcelain = git status --porcelain
                                    
                                    if ($statusPorcelain -match '[^:][^:\s]*\bdist\/') {
                                        git commit --allow-empty -m "Deploy: Build de produccion para GitHub Pages"
                                        Write-Host "  x Contenido subido a main" -ForegroundColor Green
                                    } else {
                                        Write-Host "  w No hay cambios pendientes en dist/" -ForegroundColor Yellow
                                    }
                                } else {
                                    $treeArray = @($treeJson.tree)
                                    $distFilesInMain = @($treeArray | Where-Object {$_.path -like "dist/*"})
                                    
                                    if ($distFilesInMain.Count -eq 0) {
                                        Write-Host "  w No se encontraron archivos de dist/ en main, subiendo todo" -ForegroundColor Yellow
                                        
                                        git add dist/
                                        $statusPorcelain = git status --porcelain
                                        
                                        if ($statusPorcelain -match '[^:][^:\s]*\bdist\/') {
                                            git commit --allow-empty -m "Deploy: Build de produccion para GitHub Pages"
                                            Write-Host "  x Contenido subido a main" -ForegroundColor Green
                                        } else {
                                            Write-Host "  w No hay cambios pendientes en dist/" -ForegroundColor Yellow
                                        }
                                    } else {
                                        Write-Host "  x Archivos de dist/ ya estan en main ($($distFilesInMain.Count) archivos)" -ForegroundColor Green
                                    }
                                }
                            } else {
                                Write-Host "  w Error al obtener contenido del arbol" -ForegroundColor Yellow
                            }
                        } elseif ($statusJson.state -eq "processing") {
                            Write-Host "  o GitHub Pages esta procesando la configuracion..." -ForegroundColor Yellow
                            Write-Host "" "Esto puede tardar unos minutos. Puedes verificar mas tarde." -ForegroundColor Cyan
                            Write-Host "" "URL del sitio:" -ForegroundColor Cyan
                            Write-Host "  $($jsonResult.url)" -ForegroundColor LimeGreen
                        } else {
                            Write-Host "  w Estado desconocido: $($statusJson.state)" -ForegroundColor Yellow
                        }
                    } else {
                        Write-Host "  w No hay estado en respuesta" -ForegroundColor Yellow
                    }
                } else {
                    Write-Host "  w Respuesta sin estado" -ForegroundColor Yellow
                }
                
            } catch {
                Write-Host "" "  x Error al procesar respuesta:" -ForegroundColor Red
                Write-Host "    $_" -ForegroundColor Red
            }
        } catch {
            Write-Host "" "  x Error al configurar GitHub Pages:" -ForegroundColor Red
            Write-Host "    $_" -ForegroundColor Red
        }
    }
    
} catch {
    Write-Host "" "Error general: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== FIN DE LA CONFIGURACION ===" -ForegroundColor Cyan
