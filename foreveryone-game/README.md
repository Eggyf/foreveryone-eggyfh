# Foreveryone Game

Juego multijugador web con Angular + Supabase. Soporta partidas en tiempo real y por turnos.

## Stack

- **Frontend**: Angular 21 (standalone components, signals)
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **Estilos**: SCSS

## Estructura

```
src/
├── app/
│   ├── core/
│   │   ├── services/
│   │   │   ├── supabase.service.ts    # Cliente Supabase
│   │   │   ├── auth.service.ts        # Autenticación
│   │   │   └── game.service.ts        # Lógica del juego
│   │   └── types/
│   │       └── game.types.ts          # Tipos TypeScript
│   ├── features/
│   │   ├── auth/                      # Login/Registro
│   │   ├── lobby/                     # Lista de partidas
│   │   └── game/                      # Tablero de juego
│   ├── app.ts                         # Componente raíz
│   ├── app.config.ts                  # Configuración
│   └── app.routes.ts                  # Rutas
├── environments/
│   └── environment.ts                 # Config Supabase
└── styles.scss                        # Estilos globales
```

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Supabase

1. Crear proyecto en [supabase.com](https://supabase.com)
2. Ejecutar `supabase-schema.sql` en el SQL Editor de Supabase
3. Copiar URL y anon key de Settings > API
4. Editar `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  supabaseUrl: 'TU_SUPABASE_URL',
  supabaseAnonKey: 'TU_SUPABASE_ANON_KEY',
};
```

### 3. Ejecutar en desarrollo

```bash
npm start
```

Abre [http://localhost:4200](http://localhost:4200)

### 4. Build para producción

```bash
npm run build
```

## Funcionalidades

- ✅ Autenticación (registro/login con email)
- ✅ Lobby con partidas disponibles
- ✅ Crear partidas (tiempo real o por turnos)
- ✅ Unirse a partidas existentes
- ✅ Tablero 3x3 (tic-tac-toe)
- ✅ Sincronización en tiempo real con Supabase Realtime
- ✅ Sistema de rating y estadísticas
- ✅ Historial de partidas

## Comandos

```bash
npm start          # Servidor de desarrollo
npm run build      # Build de producción
npm run watch      # Build en modo watch
```

## Notas

- El juego usa Supabase Realtime para sincronizar estados del juego
- Las partidas "turnbased" y "realtime" usan la misma lógica, solo cambia la UX
- El rating se actualiza automáticamente (+25 victoria, -25 derrota, 0 empate)
- Las políticas RLS protegen los datos de cada usuario