# Guía de Implementación - Berman Estudio Web

## Estado Actual ✅

- **Repositorio GitHub**: `bermanlopezparrales-blip/Berman-estudio-diseno-web`
- **Build Tool**: Vite ^5.0.0 (instalado y configurado)
- **Salida de Build**: directorio `dist/` (generado correctamente)
- **SEO**: robots.txt y sitemap.xml configurados
- **Workflow CI/CD**: Configurado para despliegue automático

---

## Próximos Pasos - Checklist

### 1. Despliegue del Sitio Web

#### Opción A: GitHub Pages (Temporal) - RECOMENDADO POR AHORA
```bash
# 1. Ir al repositorio en GitHub
https://github.com/bermanlopezparrales-blip/Berman-estudio-diseno-web

# 2. Configurar Variables de Entorno en Settings > Secrets and variables > Actions
#    - GITHUB_TOKEN (viene por defecto, no necesario añadir)
#    - Opcional: otros secrets si los necesitas

# 3. Ir a Settings > Pages
#    En "Deploy from a branch":
#    - Branch: main
#    - Folder: / (raíz)
#    - Guardar

# 4. Hacer un commit manual o push para activar el workflow:
git push origin main

# 5. El sitio estará disponible en ~1-2 minutos en:
#    https://bermanlopezparrales-blip.github.io/Berman-estudio-diseno-web/
```

#### Opción B: Cloudflare Pages (Permanente) - Requiere Configuración Adicional
```bash
# Requerido antes de usar Cloudflare Pages:
# 1. Obtener API Token de Cloudflare (Settings > Profile > My Profile > API Tokens)
#    - Crear token "Edit" o "Admin" para Zones
# 2. Obtenir Account ID (miembros del equipo con acceso pueden verlo)
# 3. Crear secret en GitHub: CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID
```

---

### 2. Compra del Dominio bpstudio.com

#### Pasos Recomendados:
1. **Verificar disponibilidad** de `bpstudio.com`
2. **Comprar el dominio** en:
   - Registrar.com (https://www.register.com)
   - GoDaddy (https://www.godaddy.com)
   - Namecheap (https://www.namecheap.com)
   
3. **Configurar DNS** apuntando a Cloudflare o hosting elegido:
   - Registrar los nameservers en el proveedor de dominio
   - O crear registros A/CNAME según sea necesario

4. **Actualizar workflow de deploy.yml**:
   ```yaml
   # Cambiar la línea cname en .github/workflows/deploy.yml:
   cname: bpstudio.com  # Eliminar temporal-bpstudio.com
   ```

5. **Desplegar con nuevo dominio** haciendo un push:
   ```bash
   git add .github/workflows/deploy.yml
   git commit -m "Actualizar dominio a bpstudio.com"
   git push origin main
   ```

---

### 3. Configuración DNS Post-Cambio de Dominio

Una vez comprado `bpstudio.com`:

#### En Cloudflare (DNS):
```
Tipo     Nombre      Valor                       Destino
--------- ---------- -------------------------- --------------------------------------------------
CNAME    www         bpstudio.com               Punto final de hosting
A        @           <IP_de_cloudflare_o_host>  (opcional, depende del hosting)
TXT      _acme-challenge   para verificación SSL
```

#### Redireccionar dominio anterior (opcional):
Si tenías un sitio anterior en `bermanlopez.com`, crea:
- Un redirect 301 desde el viejo a `bpstudio.com`

---

### 4. Comprobaciones Post-Despliegue

✅ **Lista de verificación:**
- [ ] Sitio accesible en GitHub Pages (temporal)
- [ ] CSS/JS cargados correctamente
- [ ] Imágenes visibles
- [ ] Formulario de contacto funcionando
- [ ] SEO básico (meta tags, robots.txt, sitemap)
- [ ] SSL/HTTPS certificado
- [ ] Velocidad de carga aceptable (< 3s)

---

### 5. Mantenimiento del Proyecto

**Para actualizar el sitio en el futuro:**
```bash
# 1. Clonar o acceder al repositorio
git pull origin main

# 2. Instalar dependencias
npm install

# 3. Construir
npm run build

# 4. Los archivos están listos para desplegar
ls dist/
```

**Para añadir nuevas páginas o contenido:**
- Edita `index.html` o añade nuevos componentes React
- Haz commit y push: `git push origin main`
- El workflow de GitHub Pages se activará automáticamente

---

### 6. Costes Estimados

| Servicio | Coste/mes |
|----------|-----------|
| Hosting (GitHub Pages) | $0 (temporal) |
| Cloudflare Pages | $0 - $20/mes según uso |
| Dominio bpstudio.com | ~$15-25/año (primera vez) |
| Renovación dominio | ~$15-25/año |

**Total estimado anual**: ~$30-50 para el primer año, luego ~$20-30/año

---

## Resumen de Archivos Clave

| Archivo | Propósito | Estado |
|---------|-----------|--------|
| `index.html` | Entrada principal (createElement) | ✅ Correcto |
| `package.json` | Dependencias y scripts | ✅ Corregido |
| `vite.config.js` | Configuración de Vite | ⚠️ Verificar |
| `dist/` | Salida de build | ✅ Generado |
| `.github/workflows/deploy.yml` | CI/CD para GitHub Pages | ✅ Configurado |
| `.cloudflare/pages.toml` | Build config (por si usas Cloudflare) | ⚠️ Sin account ID |
| `robots.txt` | SEO básico | ✅ Configurado |
| `favicon.svg` | Icono del navegador | ✅ Existente |

---

## Contactos Útiles

- **Repositorio GitHub**: https://github.com/bermanlopezparrales-blip/Berman-estudio-diseno-web
- **GitHub Pages**: https://github.com/bermanlopezparrales-blip/Berman-estudio-diseno-web/settings/pages-and-domains
- **Comprar dominio**: Registrar.com / GoDaddy / Namecheap
- **Cloudflare DNS**: https://dash.cloudflare.com

---

## Notas Importantes

1. **GitHub Pages** es gratuito pero tiene límites de ancho de banda (suficiente para portfolios y sitios estáticos)
2. **Cloudflare Pages** también es gratuito en el plan básico con 100GB/mes
3. **El workflow actual** usará GitHub Pages automáticamente al hacer push
4. **Para Cloudflare Pages**, necesitas crear los secrets apropiados o usar la UI de Cloudflare
5. **Compra el dominio antes de desactivar GitHub Pages** para evitar tiempo de inactividad

---

## Estado: Lista para Desplegar 🚀

El sitio está construido y configurado correctamente. Solo necesitas:
1. Activar el despliegue en GitHub (manualmente por ahora)
2. Comprar `bpstudio.com` cuando quieras
3. Actualizar el dominio temporal cuando tengas el nuevo
