# Not a Croissant — deploy

Sitio estático: web (index.html), portal de clientes (Portal.dc.html) y panel admin (Admin.dc.html), con Firebase (Auth + Firestore) como backend.

## Deploy con Claude Code
Abre una terminal en esta carpeta, ejecuta `claude` y pega:

> Sube esta carpeta a un nuevo repositorio de GitHub llamado not-a-croissant (usa gh CLI, repo privado) y luego despliégalo en Vercel como sitio estático con vercel CLI en producción.

## Deploy manual
1. vercel.com → Add New → Project → arrastra esta carpeta (o `npx vercel --prod`).
2. Firebase Console → Authentication → Settings → Authorized domains → agrega tu dominio .vercel.app (sin esto el login falla).

## Rutas
- / — web principal
- /Portal.dc.html — portal de clientes (pedidos, pago Zelle)
- /Admin.dc.html — panel admin (requiere doc en colección `admins` con id = uid del admin)
