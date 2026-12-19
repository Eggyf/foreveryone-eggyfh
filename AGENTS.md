# AGENTS.md — Foreveryone

## Project Overview
Multiplayer web game built with **Angular 21** + **Supabase**. Supports realtime and turn-based matches.

## Repository Structure
```
Foreveryone/
├── foreveryone-game/          # Angular application
│   ├── src/app/
│   │   ├── core/              # Services & types (singleton)
│   │   ├── features/          # Feature modules (auth, lobby, game)
│   │   └── shared/            # Shared components
│   ├── supabase-schema.sql    # Database schema
│   └── package.json
└── AGENTS.md
```

## Key Commands

```bash
# From foreveryone-game/ directory
npm install                    # Install dependencies (use --legacy-peer-deps if needed)
npm start                      # Dev server at http://localhost:4200
npm run build                  # Production build
npx ng build                   # Alternative build command
```

## Architecture

### Frontend Stack
- **Angular 21** with standalone components and signals
- **Supabase JS** for auth, database, and realtime
- **SCSS** for styling

### Backend (Supabase)
- **PostgreSQL** with RLS (Row Level Security)
- **Auth** for user authentication
- **Realtime** for live game state sync
- Tables: `profiles`, `games`, `game_moves`

### Core Services
1. **SupabaseService** - Client initialization, auth state, profile management
2. **AuthService** - Login, signup, logout, user observable
3. **GameService** - Game CRUD, realtime subscriptions, move validation

### Component Structure
- `AuthComponent` - Login/register form
- `LobbyComponent` - Game list, create/join games
- `GameComponent` - Game board, realtime sync, turn management

## Environment Setup

Required in `src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  supabaseUrl: 'YOUR_SUPABASE_URL',
  supabaseAnonKey: 'YOUR_SUPABASE_ANON_KEY',
};
```

## Database Schema
Run `foreveryone-game/supabase-schema.sql` in Supabase SQL Editor to create:
- `profiles` table (extends auth.users)
- `games` table with board_state JSONB
- `game_moves` table
- RLS policies for security
- Realtime publication for games and game_moves

## Game Types
- **realtime**: Fast-paced, both players see moves instantly
- **turnbased**: Structured turns, players wait for opponent

## Game Logic
- 3x3 tic-tac-toe board
- Winner detection with winning line highlight
- Draw detection when board is full
- Rating system: +25 win, -25 loss, 0 draw (starts at 1000)

## Realtime Subscriptions
Game state syncs via Supabase Realtime:
- Channel: `game:{gameId}` for game updates
- Channel: `moves:{gameId}` for move updates
- Uses `postgres_changes` event type

## Common Issues

### npm install fails
Use `--legacy-peer-deps` flag due to peer dependency conflicts with Angular 21

### Build errors with Supabase types
Use `as any` type assertions for realtime subscription methods (TS2769)

### Observable in template
Use `toSignal()` to convert observables to signals for template binding

## Git Workflow
- **main**: Production-ready code
- **eggyfh-dev**: Development branch (current)
- Remote: `https://github.com/Eggyf/foreveryone-eggyfh`

## Testing Notes
- No automated tests configured yet
- Manual testing requires Supabase project with schema applied
- Test both realtime and turnbased game flows
- Verify RLS policies prevent unauthorized access