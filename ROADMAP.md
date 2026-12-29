# Roadmap · MOOV

**Estado atualizado:** protótipo estático + backend operacional local (fases 1 e 2 + hardening inicial da fase 3), dados fictícios, **não implantado em produção**. Itens marcados indicam código integrado e testado, não homologação institucional.

## Etapa A — Demonstração íntegra (P0)
- [x] Aviso persistente de dados fictícios no painel e nas páginas da ponta.
- [x] Indicadores calculados a partir dos registros, com `n`; nenhum valor fixo.
- [x] Registro simulado declara armazenamento apenas local.
- [x] Testes em navegador: filtros, seleção, falha do mapa, mobile, teclado.

## Etapa B — MVP de gestão (P1)
- [x] Código por solicitação/regulação; páginas da ponta abertas pelo código.
- [x] Cronologia com perfil, horário, intervalos, barra visual das 8 etapas e lacunas explícitas.
- [x] Tempo de resposta, tempo até recebimento, retenção no destino, km, lastro documental (com mediana e P90 nas transições).
- [x] Gargalos por transição e por destino com barras proporcionais; uso da frota por veículo.
- [x] Exportação CSV (trilha de auditoria e resumo).
- [x] Mapa esquemático (não-GPS); Leaflet local; CSP; modo claro/escuro para salas de regulação.
- [x] Período/data, busca textual rápida e filtro por situação (alerta ativo, lacuna, retenção) no painel.
- [x] Página da regulação: abrir solicitação (código `SOL-aammdd-Lnnn`) e designar veículo municipal disponível.
- [x] Relatório imprimível (PDF pelo navegador) para prestação de contas.

## Gate de decisão de produto — [#4](https://github.com/joyceradis/MOOV/issues/4)
Sem decisão explícita e responsáveis institucionais, **não** implantar servidor com dados reais, autenticação em produção ou integrações.

## Etapa C — Operacional (gate aprovado em 18/10/2026, #4)
- [x] Fase 1: backend (API, banco, perfis, links temporários por código, trilha encadeada, exportação). Ver [ADR 0001](docs/adr/0001-fase-operacional-backend.md).
- [x] Fase 2: painel, regulação e ponta consumindo a API; tela de login; links da ponta gerados e revogáveis pela regulação; verificação SHA-256 pela interface; servidor entrega as páginas.
- [ ] Fase 3: backup atômico SQLite (`VACUUM INTO`) e gestão CLI de usuários implementados; pendentes adaptador PostgreSQL, observabilidade externa e ancoragem externa da trilha.
- [ ] Fase 4: PWA da ponta com fila offline.
- [ ] **Depende da fundadora:** hospedagem/custo, deploy, dados reais (LGPD), responsáveis institucionais.

**Fora do escopo:** rastreamento em tempo real, despacho, decisão clínica, automação de regulação.
