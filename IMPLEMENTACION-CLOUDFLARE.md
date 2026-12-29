# Implementación en Cloudflare Pages

## Dominio Temporal (GitHub Pages)

Por defecto, tu sitio estará disponible en:
```
https://bermanlopezparrales-blip.github.io/Berman-estudio-diseno-web/
```

## Pasos para Implementar en Cloudflare

### 1. Crear cuenta en Cloudflare Pages
- Ve a [pages.cloudflare.com](https://pages.cloudflare.com)
- Regístrate o inicia sesión con tu cuenta de GitHub
- Conecta tu repositorio `Berman-estudio-diseno-web`

### 2. Configurar el Proyecto
- Cloudflare detectará automáticamente el proyecto
- Usará el workflow `.github/workflows/deploy.yml` para builds automáticos
- El build se ejecutará en cada push a la rama `main`

### 3. Dominio Personalizado (bpstudio.com)

#### Opción A: Conectar bpstudio.com después de comprarlo
1. Compra el dominio en un registrador (Namecheap, Google Domains, etc.)
2. Transfiere el dominio a Cloudflare o apunta los nameservers
3. En Cloudflare Pages, ve a **Settings → Custom Domain**
4. Añade `bpstudio.com` y sigue las instrucciones de DNS

#### Opción B: Usar subdominio temporal mientras compras el dominio
- Puedes usar `bpstudio.pages.dev` como dominio temporal
- Para hacerlo público en Cloudflare, añade en Settings → Custom Domain:
  ```
  bpstudio.pages.dev
  ```

### 4. Variables de Entorno (Opcional)

En el panel de Cloudflare Pages, configura:
- `CLOUDFLARE_API_TOKEN`: Tu token API de Cloudflare
- `CLOUDFLARE_ACCOUNT_ID`: Tu Account ID

### 5. Configurar DNS en Cloudflare

Si tienes un dominio existente o lo vas a transferir:

1. Ve a **Domain Settings** en tu sitio de Cloudflare Pages
2. Edita los registros DNS:
   - **Type**: `A` → **Value**: `104.21.49.138` (Cloudflare)
   - **Type**: `A` → **Value**: `172.68.223.28` (Cloudflare)
   - **Type**: `PROXY`: Activado (para proteger tu sitio)

### 6. SSL/TLS

- Cloudflare Pages genera certificados automáticamente
- Selecciona **Full** o **Full (Strict)** en la configuración SSL/TLS

## Estructura del Proyecto

```
Berman-estudio-diseno-web/
├── index.html              # Página principal
├── favicon.svg             # Icono del sitio
├── robots.txt              # SEO y crawlers
├── sitemap.xml             # Mapa del sitio para Google
├── package.json            # Dependencias
├── vite.config.js          # Configuración de Vite
├── .github/
│   └── workflows/
│       └── deploy.yml      # CI/CD para Cloudflare
└── .cloudflare/
    └── pages.toml          # Configuración personalizada
```

## Pruebas Locales

Para probar el sitio localmente:

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Construir para producción
npm run build
```

## Próximo Pasos

1. **Desplegar** en Cloudflare Pages (automático o manual)
2. **Comprar dominio**: bpstudio.com
3. **Configurar DNS** para usar tu dominio
4. **Personalizar** el diseño con React, componentes, etc.
5. **Añadir contenido**: portafolio, servicios, contacto

## Recursos Útiles

- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)
- [Vite Documentation](https://vitejs.dev/guide/)
- [GitHub Actions for Cloudflare](https://github.com/cloudflare/pages-action)
