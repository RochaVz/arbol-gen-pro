# ARBOL-GEN-PRO

Una aplicación de árbol genealógico familiar colaborativo que permite registrar varias generaciones, incorporar fotografías, compartir árboles con familiares y trabajar sin conexión a internet.

## Características

- **Tree Management**: Crear y gestionar árboles genealógicos familiares
- **Local-first**: Trabajar completamente sin conexión; los datos se conservan en IndexedDB
- **PWA Installable**: Instalar como aplicación nativa en dispositivos móviles y escritorio
- **Photo Integration**: Incorporar, comprimir y optimizar fotografías familiares
- **Collaborative**: Compartir árboles con permisos granulares para familiares
- **Secure**: Privacidad por diseño con Row Level Security y permisos validados en servidor

### Invitar a familiares

Inicia sesión, sincroniza el árbol y abre **Árbol Genealógico → Compartir para colaborar**. El propietario puede crear un enlace y enviarlo por WhatsApp. Cualquier persona con el enlace puede iniciar sesión y unirse como editora, incluso si otra persona se lo reenvía. El enlace no vence; crear otro o revocarlo impide nuevas incorporaciones con el anterior, pero no elimina el acceso de quienes ya se unieron. Los datos descargados permanecen en el dispositivo del colaborador.

Las fotografías compartidas están desactivadas por defecto: permanecen en cada dispositivo. Al configurar el almacenamiento y establecer `VITE_SHARED_PHOTOS_ENABLED=true` antes de compilar, las fotografías existentes y nuevas de un árbol compartido se suben automáticamente al sincronizar: el original y una miniatura privada generada sin metadatos. Los originales conservan sus metadatos, como EXIF, y quienes tengan acceso al árbol pueden verlos y descargarlos. Un árbol se considera compartido mientras tenga una invitación activa o algún colaborador activo; los árboles privados no suben fotos automáticamente. Las copias locales no se borran al subirlas. Los enlaces temporales de acceso a fotos pueden seguir funcionando hasta 15 minutos después de retirar un permiso; las copias ya descargadas permanecen en los dispositivos.

Para habilitar la colaboración, aplica las migraciones `20261231000000_tree_share_links.sql` y `20261231000100_shared_photo_trees.sql`, y despliega las funciones Edge `sync`, `pull`, `photo-upload` y `photo-signed-url` antes de publicar el frontend. Configura autenticación y un bucket R2 **privado**. Las funciones de fotos requieren los secretos de servidor `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` y `R2_BUCKET`, además de las variables de Supabase habituales; nunca expongas las credenciales R2 en el frontend. Configura CORS en el bucket para permitir `GET` desde el origen exacto de la aplicación, necesario para descargar originales desde el navegador. Consulta la [documentación de CORS de R2](https://developers.cloudflare.com/r2/buckets/cors/).

## Tecnologías

- **Frontend**: React, TypeScript, Vite, PWA
- **Almacenamiento Local**: IndexedDB con Dexie.js
- **Backend**: Supabase (Auth, PostgreSQL, Row Level Security)
- **Gestión de Imágenes**: Compresión en navegador, versiones optimizadas, Cloudflare R2 para almacenamiento
- **Sincronización**: Deshabilitada de forma automática; Supabase queda disponible para funciones futuras y aceptación de invitaciones

## Instalación

1. **Clonar el repositorio**
   ```bash
   git clone <repository-url>
   cd arbol-gen-pro
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   Copie `.env.example` a `.env` y configure:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Ejecutar en desarrollo**
   ```bash
   npm run dev
   ```

5. **Construir para producción**
   ```bash
   npm run build
   ```

6. **Previsualizar build**
   ```bash
   npm run preview
   ```

## Scripts Disponibles

- `npm run dev` - Inicia el servidor de desarrollo
- `npm run build` - Compila la aplicación para producción
- `npm run preview` - Previsualiza el build de producción
- `npm run lint` - Ejecuta el linter (Oxlint)
- `npm run test` - Ejecuta las pruebas (Vitest)

## Arquitectura

Consulte los siguientes documentos para detalles de arquitectura:

- [ARCHITECTURE.md](ARCHITECTURE.md) - Visión general de la arquitectura
- [Índice de documentación](docs/DOCUMENTATION-INDEX.md) - Navegación histórica y técnica
- [DATA-MODEL.md](docs/architecture/DATA-MODEL.md) - Modelo de datos y entidades
- [SYNC-ARCHITECTURE.md](docs/architecture/SYNC-ARCHITECTURE.md) - Sistema de sincronización offline-first
- [ROADMAP.md](docs/decisions/ROADMAP.md) - Plan histórico de implementación por fases
- `STORAGE-STRATEGY.md` - Estrategia de almacenamiento de imágenes *(pendiente de escribir)*
- [SECURITY.md](SECURITY.md) - Medidas de seguridad y privacidad

## Licencia

MIT
