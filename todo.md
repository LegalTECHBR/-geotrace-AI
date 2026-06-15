# GeoTrace AI - TODO

## Schema e Configuração
- [x] Criar tabela audit_logs no schema Drizzle
- [x] Rodar migration (pnpm db:push)
- [x] Instalar dependências (leaflet, ua-parser-js)

## Backend - Coleta e Análise
- [x] Endpoint POST /api/track para coleta de dados do visitante
- [x] Serviço de geolocalização via ipapi.co (IP → cidade, estado, país, lat, lng)
- [x] Serviço de clima via OpenWeather API
- [x] Motor de análise de risco (Curioso, Anônimo, Suspeito)
- [x] Persistência no banco audit_logs

## Backend - Admin (tRPC)
- [x] Procedure admin getLogs com paginação e filtros (IP, cidade, risco, dispositivo)
- [x] Procedure admin getStats (total visitas, visitas hoje, alto risco, países únicos)
- [x] Proteção por role ADMIN via Manus OAuth

## Frontend - Página Principal
- [x] Tema dark mode tático (CSS variables, cores, fontes)
- [x] Layout responsivo com header tático
- [x] Mapa interativo Leaflet.js com ícone adaptável ao dispositivo
- [x] Cards informativos: IP, localização, clima, navegador, SO, idioma, timer
- [x] Classificação de risco com explicação dos fatores
- [x] Coleta automática ao carregar a página (aguarda resposta para exibir dados)

## Frontend - Painel Admin
- [x] Rota /admin/audit protegida por role ADMIN
- [x] Cards de estatísticas (carregamento sob demanda)
- [x] Tabela paginada de logs de auditoria
- [x] Filtros por IP, cidade, nível de risco e tipo de dispositivo
- [x] Design consistente com dark mode tático

## Testes e Entrega
- [x] Teste vitest para motor de análise de risco (5 cenários PASS)
- [x] Teste vitest para router admin (3 cenários PASS)
- [x] Checkpoint e entrega final

## Evolução v1.1 — Precisão e Detecção
- [x] Migrar geolocalização de ipapi.co para ip-api.com (campos proxy, hosting, mobile explícitos)
- [x] Detecção robusta de VPN/Proxy/Hosting via ip-api.com
- [x] Modelo do dispositivo via Client Hints (Sec-CH-UA-Model) + UA parsing aprimorado
- [x] Geolocalização precisa via Geolocation API (GPS) com popup do browser
- [x] Salvar lat/lng reais quando visitante aceitar GPS
- [x] Atualizar schema audit_logs com campos: deviceModel, gpsLatitude, gpsLongitude, gpsAccuracy
- [x] Atualizar painel admin para exibir modelo do dispositivo e localização GPS
- [x] Atualizar testes (16 testes PASS, 4 suites)

## Evolução v1.2 — Captura de Câmera (com consentimento)
- [x] Adicionar campo photoUrl na tabela audit_logs (schema + migration)
- [x] Endpoint POST /api/upload-photo (recebe base64, salva no S3, retorna URL)
- [x] Botão "Ativar Câmera" na página principal com texto de consentimento
- [x] Preview de vídeo + captura de frame ao clicar
- [x] Vincular foto ao audit_log do visitante (retorna auditLogId do /api/track)
- [x] Exibir thumbnail da foto no painel admin (coluna Foto com hover zoom)
- [x] Testes para o endpoint de upload (7 cenários PASS)
