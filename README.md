# GeoTrace AI

Sistema de auditoria de segurança e rastreamento defensivo de visitantes. Coleta dados públicos de rede, geolocalização, dispositivo e contexto para classificação automática de risco.

---

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19, Vite 7, Tailwind CSS 4, Leaflet.js, shadcn/ui (Radix), Lucide Icons |
| Backend | Node.js, Express 4, tRPC 11, Drizzle ORM |
| Banco de dados | MySQL / TiDB |
| Autenticação | Manus OAuth |
| Storage | AWS S3 (via Manus Forge API) |
| APIs externas | ip-api.com (geolocalização), OpenWeatherMap (clima) |
| Testes | Vitest |
| Build | Vite (frontend) + esbuild (backend) |

---

## Funcionalidades

- Rastreamento automático de visitantes (IP, geolocalização, dispositivo, browser, SO)
- Detecção robusta de VPN, Proxy e IP de datacenter/hosting (ip-api.com)
- Modelo do dispositivo via Client Hints + User-Agent parsing
- Geolocalização precisa via GPS (Geolocation API com popup de consentimento)
- Classificação automática de risco: Curioso (0-19), Anônimo (20-39), Suspeito (40-100)
- Captura de foto com consentimento explícito (botão + popup do navegador)
- Painel admin protegido por role com stats, filtros e tabela paginada
- Mapa interativo com tile dark (CartoDB Dark Matter)
- Dados climáticos locais (OpenWeatherMap, opcional)

---

## Instalação local

### Pré-requisitos

- Node.js 22+
- pnpm 10+
- MySQL 8+ ou TiDB (acesso remoto)

### Passos

```bash
# 1. Clonar o repositório
git clone git@github.com:LegalTECHBR/geotrace-ai.git
cd geotrace-ai

# 2. Instalar dependências
pnpm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Preencher .env com valores reais (ver seção Variáveis de Ambiente)

# 4. Executar migrations do banco
pnpm db:push

# 5. Iniciar em modo desenvolvimento
pnpm dev
```

O servidor estará disponível em `http://localhost:3000`.

---

## Scripts disponíveis

| Script | Descrição |
|--------|-----------|
| `pnpm dev` | Inicia servidor de desenvolvimento (hot reload) |
| `pnpm build` | Build de produção (frontend + backend) |
| `pnpm start` | Inicia servidor de produção |
| `pnpm check` | Verifica tipos TypeScript |
| `pnpm test` | Executa testes (Vitest) |
| `pnpm db:push` | Gera e aplica migrations do Drizzle |
| `pnpm format` | Formata código com Prettier |

---

## Build

```bash
pnpm build
```

Gera:
- `dist/public/` — Assets estáticos do frontend (Vite)
- `dist/index.js` — Bundle do servidor Node.js (esbuild)

---

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

| Variável | Descrição | Obrigatória |
|----------|-----------|-------------|
| `DATABASE_URL` | Connection string MySQL/TiDB | Sim |
| `JWT_SECRET` | Secret para assinatura de sessão (cookie) | Sim |
| `VITE_APP_ID` | ID da aplicação OAuth Manus | Sim |
| `OAUTH_SERVER_URL` | URL do servidor OAuth Manus | Sim |
| `VITE_OAUTH_PORTAL_URL` | URL do portal de login Manus | Sim |
| `OWNER_OPEN_ID` | OpenID do owner (promovido a admin automaticamente) | Sim |
| `OWNER_NAME` | Nome do owner | Sim |
| `BUILT_IN_FORGE_API_URL` | URL da API Manus Forge (storage, LLM, maps) | Sim |
| `BUILT_IN_FORGE_API_KEY` | Token da API Manus Forge (server-side) | Sim |
| `VITE_FRONTEND_FORGE_API_KEY` | Token da API Manus Forge (frontend) | Parcial |
| `VITE_FRONTEND_FORGE_API_URL` | URL da API Manus Forge (frontend) | Parcial |
| `OPENWEATHER_API_KEY` | API key do OpenWeatherMap | Opcional |

---

## Deploy

### Deploy atual: Manus Hosting

O projeto está hospedado no Manus Hosting com domínios:
- `geotraceai-ckkixbpd.manus.space`
- `meache.live` / `www.meache.live`

O deploy é feito via checkpoint no painel Manus (botão Publish).

### Por que não GitHub Pages?

O GeoTrace AI **exige backend Node.js** para:
- Endpoint `/api/track` (geolocalização server-side via ip-api.com)
- Endpoint `/api/upload-photo` (upload para S3)
- OAuth callback (`/api/oauth/callback`)
- tRPC API protegida (`/api/trpc/*`)
- Proxy de storage (`/manus-storage/*`)
- Conexão com banco MySQL/TiDB

GitHub Pages serve apenas arquivos estáticos e não suporta nenhuma dessas funcionalidades.

### Alternativas de deploy (se necessário migrar)

| Plataforma | Suporte Node.js | Banco | Custo |
|------------|----------------|-------|-------|
| Railway | Sim | MySQL incluso | ~$5/mês |
| Render | Sim | DB separado | Free tier |
| Fly.io | Sim | DB separado | Free tier |
| VPS (Hetzner/DO) | Sim | Self-hosted | ~$5/mês |

---

## Estrutura do projeto

```
client/
  src/
    pages/          ← Páginas (Home, AdminAudit, NotFound)
    components/     ← UI reutilizável (shadcn/ui)
    contexts/       ← React contexts (Theme)
    hooks/          ← Custom hooks
    lib/            ← tRPC client, utils
    index.css       ← Tema global (dark mode tático)
  index.html        ← HTML entry point

server/
  _core/            ← Infraestrutura (OAuth, tRPC, storage, env)
  services/         ← Lógica de negócio (geo, risk, tracking, weather)
  routers/          ← tRPC routers (audit)
  db.ts             ← Query helpers
  routers.ts        ← Router principal tRPC
  storage.ts        ← Helpers S3

drizzle/
  schema.ts         ← Schema do banco (users, audit_logs)
  meta/             ← Metadados de migrations (journal + snapshots)
  *.sql             ← Migrations SQL versionadas

shared/             ← Tipos e constantes compartilhadas
```

---

## Rotas

### Frontend
| Rota | Descrição | Acesso |
|------|-----------|--------|
| `/` | Página principal (rastreamento automático) | Público |
| `/admin/audit` | Painel admin (stats, filtros, tabela) | Admin |

### Backend (API)
| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/track` | POST | Rastreamento de visitante |
| `/api/upload-photo` | POST | Upload de foto (câmera) |
| `/api/oauth/callback` | GET | Callback OAuth |
| `/api/trpc/*` | POST/GET | tRPC (auth, audit, system) |
| `/manus-storage/*` | GET | Proxy de storage S3 |

---

## Classificação de risco

| Nível | Score | Significado |
|-------|-------|-------------|
| Curioso | 0–19 | Visitante comum, sem indicadores de anonimização |
| Anônimo | 20–39 | Algum nível de ocultação (VPN, sem referrer) |
| Suspeito | 40–100 | Múltiplos indicadores de anonimização ou automação |

Fatores: VPN (+25), Proxy (+20), IP datacenter (+20), Bot UA (+20), Sem UA (+15), ISP datacenter (+20), Sem referrer (+3), Timezone inconsistente (+5), Idioma ausente (+3).

---

## Checklist de segurança

- [x] Nenhum secret hardcoded no código fonte
- [x] `.env` no `.gitignore` (nunca commitado)
- [x] `.env.example` sem valores reais
- [x] Variáveis sensíveis apenas via `process.env`
- [x] Frontend não expõe API keys do backend
- [x] Painel admin protegido por role (RBAC)
- [x] Upload de foto requer consentimento explícito (botão + popup browser)
- [x] GPS requer permissão do navegador (Geolocation API)
- [x] Repositório GitHub privado

---

## Limitações

- Geolocalização por IP tem precisão de cidade (~5-50km); GPS preciso depende de consentimento do visitante
- Se o visitante usa VPN, a localização por IP será a do servidor VPN
- ip-api.com tem limite de 45 requests/minuto no plano gratuito
- OpenWeatherMap requer API key separada (opcional)
- Autenticação depende do Manus OAuth (não funciona standalone sem adaptação)
- Storage depende da Manus Forge API (S3 gerenciado)

---

## Testes

```bash
pnpm test
```

Suites de teste:
- `server/services/riskAnalyzer.test.ts` — Motor de classificação de risco
- `server/services/geoService.test.ts` — Serviço de geolocalização
- `server/services/uploadPhoto.test.ts` — Endpoint de upload de foto
- `server/routers/audit.test.ts` — Router admin tRPC
- `server/auth.logout.test.ts` — Logout

---

## Licença

MIT
