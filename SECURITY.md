# Segurança · MOOV

## Estado atual

O MOOV possui dois modos de execução, ambos restritos a **dados fictícios** enquanto não houver homologação institucional:
1. **Demonstração pública estática** (ex.: GitHub Pages): não possui identificação de usuários nem servidor; registros feitos nas páginas da ponta ficam apenas no `localStorage` do próprio navegador.
2. **Modo operacional local (`server/`)**: servidor Node 22 sem dependências de runtime, com login por perfil, links temporários da ponta e trilha *append-only* encadeada por SHA-256, ainda **sem deploy público**.

Nenhuma versão é homologada para uso assistencial real. Não use com dados de pacientes, documentos clínicos, identificadores pessoais (CPF, CNS, nome) ou informações sigilosas.

## Controles presentes

- **Content-Security-Policy** em todas as páginas (`<meta>` no estático e cabeçalho HTTP com `frame-ancestors 'none'` no servidor):
  - Painel (`index.html`): `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self' https://router.project-osrm.org; form-action 'none'; base-uri 'none'; object-src 'none'`.
  - Páginas da regulação e da ponta (`pages/*.html`): `connect-src 'self'` e `img-src 'self' data:`, sem contato com terceiros.
  - Zero scripts inline, zero atributos `style` inline e zero handlers `on*`.
- **Dependências locais:** Leaflet 1.9.4 versionado em `vendor/` (teste automatizado confere o hash SHA-256 contra o pacote oficial); sem CDN de scripts nem fontes remotas.
- **Privacidade nas requisições externas do mapa:** apenas `tile.openstreetmap.org` (imagens do mapa) e `router.project-osrm.org` (geometria viária entre coordenadas das unidades) são consultados no painel, sem enviar códigos de solicitação, prefixos de veículos ou observações.
- **Prevenção de XSS e CSV Injection:** saída dinâmica escapada (`escapeHtml` / `textContent`) e exportação CSV com neutralização de fórmulas (`=`, `+`, `-`, `@`, tabulação e retorno de carro).
- **CI/CD:** GitHub Actions com `permissions: contents: read` e Actions principais fixadas por SHA.

## Controles do backend (`server/`, não implantado)

- Senhas com `scrypt` (mínimo de 12 caracteres) e comparação em tempo constante (`timingSafeEqual` + `DUMMY_HASH` contra enumeração de usuários).
- Sessões opacas de 256 bits por 8 h (apenas o hash SHA-256 persiste no banco; expiradas são expurgadas no login e invalidadas ao desativar usuário).
- Links temporários da ponta (256 bits, escopo estrito de `código + perfil`, expiração configurável e revogação imediata pela regulação), trafegados em fragmento `#link=` e cabeçalho `Authorization: Link` (nunca na URL do servidor).
- Trilha `events` e `access_log` *append-only* protegidas por *triggers* SQLite e encadeadas criptograficamente por SHA-256 (`GET /api/audit/verify` e comando `verify-audit`).
- Backup atômico verificado via `VACUUM INTO` (`node server/main.mjs backup <arquivo>`), recusando backup se a cadeia SHA-256 estiver quebrada.

## Limites conhecidos

- No GitHub Pages, a CSP por `<meta>` não suporta `frame-ancestors` e a origem `joyceradis.github.io` é compartilhada com outros repositórios da mesma conta (que poderiam acessar o `localStorage`).
- Um piloto institucional exige domínio dedicado com HTTPS/HSTS, PostgreSQL gerenciado, ancoragem externa periódica do hash de topo da trilha e avaliação formal de LGPD (base legal, RIPD/DPIA e política de retenção).

## Reportar vulnerabilidades

Não publique em issues abertas dados pessoais, credenciais ou detalhes exploráveis sensíveis. Utilize **Report a vulnerability** na aba Security do repositório ou solicite um canal privado à mantenedora.
