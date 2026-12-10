# Mi Portal IDEA · Página

Página web de Mi Portal IDEA (https://miportalidea.mx), la aplicación interna de Komatsu Maquinarias México para administrar la capacitación del personal.

Este repositorio contiene la **página** que usa el personal. El servidor (API) y la documentación técnica completa (arquitectura, tecnologías, perfiles, validaciones e historial de versiones) están en el repositorio `mi_portal_idea`.

| Dato | Valor |
|---|---|
| Responsable técnico | Luis Javier Rodríguez Narro, Coordinador de Capacitación, Centro de Entrenamiento Komatsu |
| Versión | Producción del 10-dic-2026 |
| Tecnologías | Vue 3, Vite, TypeScript, PrimeVue, Tailwind CSS |
| Visibilidad del repositorio | Privado, cuenta `ljaviernarro` (registrada con el correo institucional de Microsoft 365 de Komatsu Maquinarias México), sin colaboradores |

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/pages/` | Pantallas del portal |
| `src/components/` | Componentes reutilizables (tablas, formularios, ventanas) |
| `src/layout/` | Estructura general: menú lateral, barra superior, menú de cuenta |
| `src/router/` y `src/guards/` | Direcciones de cada pantalla y revisión de sesión y permisos |
| `src/api/` | Llamadas a la API |
| `src/stores/` | Datos de la sesión (usuario y permisos) |
| `src/composables/`, `src/helper/` | Funciones de apoyo |
| `public/` | Imágenes y archivos estáticos |

## Uso en desarrollo

Requisitos: Node.js 26 y pnpm 10.

```sh
pnpm install
pnpm dev          # corre la página en modo desarrollo
pnpm type-check   # revisa errores de tipos
pnpm build        # compila los archivos finales a dist/
```

La dirección de la API se indica en la variable `VITE_API_URL` al compilar.

## Reglas del repositorio

- No se suben claves, respaldos ni datos personales.
- Ningún cambio llega a producción sin pasar antes por el ambiente de pruebas.
