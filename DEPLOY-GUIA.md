# Guía Rápida de Despliegue - GitHub Pages

## 🚀 Paso a Paso (5 minutos)

### 1️⃣ Ir al Repositorio en GitHub
Abre este enlace:
https://github.com/bermanlopezparrales-blip/Berman-estudio-diseno-web

### 2️⃣ Configurar GitHub Pages
En el repositorio, haz clic en: **Settings** → **Pages**

#### Sección "Build and deployment":
- **Source**: ✅ `Deploy from a branch` (ya está activo)
- **Branch**: `main` 
- **Folder**: `/` (raíz del repositorio)
- Haz clic en **Save**

#### Sección "Custom domain" (opcional - ignorar por ahora):
- Dejar vacío para usar el dominio temporal
- Cuando compres `bpstudio.com`, volverás aquí para añadirlo

### 3️⃣ Activar el Despliegue
Una vez configurado:

**Opción A**: Haz un pequeño commit manual para activar el workflow
```bash
# Desde tu terminal local:
echo "# Commit de despliegue" >> README.md
git add README.md
git commit -m "Trigger despliegue a GitHub Pages"
git push
```

**Opción B**: Ve directamente a **Actions** en GitHub y haz clic en **"Run workflow"**

### 4️⃣ Verificar Despliegue
En ~2-5 minutos:
1. Ve a **Settings → Pages**
2. Espera a que aparezca el mensaje verde "Your site is deployed at..."
3. Copia la URL (ej: `https://bermanlopezparrales-blip.github.io/Berman-estudio-diseno-web`)

### 5️⃣ URLs del Sitio Desplegado

| Tipo | URL |
|------|-----|
| GitHub Pages | `https://bermanlopezparrales-blip.github.io/Berman-estudio-diseno-web` |
| Cuando compres bpstudio.com | Dejará redirigir cuando configures el custom domain |

### 6️⃣ Comprobar que Funciona
Abre en tu navegador:
```
https://bermanlopezparrales-blip.github.io/Berman-estudio-diseno-web
```

**Lo que deberías ver**:
- ✅ Página web cargada correctamente
- ✅ Sin errores de build o 404
- ✅ Favicon visible
- ✅ Todos los assets (imágenes, scripts) funcionando

### 7️⃣ SEO Básico (ya configurado)
El sitio incluye:
- ✅ `robots.txt` para Googlebot
- ✅ `sitemap.xml` con todas las páginas
- ✅ Meta tags básicos en index.html

---

## 📝 Notas Importantes

### Dominio Temporal vs Final
Por ahora usarás la URL de GitHub Pages. Cuando compres `bpstudio.com`:

1. Comprarás el dominio en [Namecheap](https://www.namecheap.com) o similar
2. Configurarás los DNS para apuntar a Cloudflare
3. Volverás a **Settings → Pages** en GitHub y añadirás `bpstudio.com` como custom domain

### Build Automático
- Cada vez que hagas push a `main`, el workflow se ejecutará automáticamente
- Verás los logs en **Actions** para confirmar que todo salió bien
- Si hay errores, aparecen con colores rojos y mensajes de error claros

---

## ✅ Checklist Post-Despliegue

- [ ] Sitio visible en la URL de GitHub Pages
- [ ] No hay mensajes de "404" ni errores visibles
- [ ] Favicon aparece en el navegador
- [ ] Puedes abrir al menos 2 páginas del sitio
- [ ] Google Search Console (opcional): https://search.google.com/search-console

---

## 🆘 Si Hay Problemas

### Error: "No build found" o carpetas vacías
**Solución**: 
```bash
# Asegúrate de hacer el build desde la terminal correcta
npm run build
ls dist/  # Debería mostrar index.html, assets/, etc.
git add dist/*
git commit -m "Build actualizado"
git push
```

### Error: Assets rotos (404 en imágenes)
**Posible causa**: Paths relativos incorrectos  
**Solución**: Revisar `index.html` y `vite.config.js`

### Error: Página blanca o JS errors
**Causa común**: Build no exitoso  
**Verificar**: 
- Ir a **Actions** en GitHub
- Ver el último workflow si hubo errores
- Comprobar logs de build

---

## 📱 Próximos Pasos Tras Desplegar

1. **Recopilar feedback**: Comparte la URL con clientes/potenciales
2. **Monitorizar analytics**: Considerar agregar Google Analytics (opcional)
3. **Comprar dominio**: Investigar disponibilidad de `bpstudio.com`
4. **Migración futura**: Configurar Cloudflare cuando tengas las credenciales

---

**¡Listo!** Tu sitio está en línea y recibiendo visitas mientras consigues tu dominio propio 🎉
