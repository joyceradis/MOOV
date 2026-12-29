# Arquitetura MOOV

## Objeto

Apoio à governança de frotas de ambulâncias contratadas: rastreabilidade de **solicitações** (código), **etapas** (horário, perfil, km) e **uso do recurso** (tempo em serviço, retenção no destino, km). O objeto determina o método: o MOOV mede registros auditáveis de etapas logísticas, não rastreamento GPS em tempo real nem condição clínica.

## Camadas implementadas

| Camada | Arquivo | Papel |
| --- | --- | --- |
| Dados fictícios | `js/data.js` | Unidades, frota, solicitações de exemplo, `referenceTime` e parâmetros `config` |
| Cálculo puro | `js/metrics.js` | Etapas, tempos, média/mediana/P90, retenção, lastro, durações, frota, data e CSV |
| Armazenamento demo | `js/store.js` | `localStorage` do navegador; valida sequência, perfil e km; relógio da demonstração |
| Cliente API e tema | `js/api.js` | Detecção do servidor, login, links revogáveis da ponta (`#link=`) e modo escuro |
| Roteamento viário | `js/routes.js` | Trajeto pelas ruas via OSRM usando apenas coordenadas das unidades, com cache local |
| Painel da gestão | `index.html` + `js/app.js` | Mapa ao vivo, trilha visual de 8 etapas, filtros (data, busca, situação), KPIs, tabelas, auditoria SHA-256 e impressão |
| Regulação e ponta | `pages/*.html` + `js/regulacao.js` + `js/registro.js` | Abertura/designação pela regulação e registro estrito da próxima etapa na ponta |
| Servidor operacional | `server/*.mjs` | API HTTP pura em Node 22 + SQLite, RBAC, trilha *append-only* SHA-256 e CLI de backup/auditoria |

### Etapas do fluxo municipal

`solicitada → designada → chegada_origem → embarque → saida_origem (km) → chegada_destino (km) → recebido → liberado`

| Perfil | Etapas que registra |
| --- | --- |
| Regulação | `solicitada` (abre solicitação), `designada` (somente veículo municipal disponível) |
| Motorista | `chegada_origem`, `saida_origem` (km), `chegada_destino` (km ≥ saída), `liberado` |
| Equipe | `embarque` |
| Destino | `recebido` |

### Definições e regras metodológicas

- **Tempo de resposta:** `solicitada → chegada_origem` (média e mediana sobre pares registrados, sempre informando `n`).
- **Tempo até recebimento:** `solicitada → recebido` (somente solicitações concluídas entram na média/mediana do KPI).
- **Retenção no destino:** `chegada_destino → liberado` (ou até o relógio atual, quando em aberto). Veículo retido permanece indisponível para nova designação.
- **Lastro documental:** cada etapa alcançada exige todas as etapas anteriores registradas e leituras válidas de hodômetro na saída e na chegada. Lacunas nunca são preenchidas por inferência.
- **SAMU 192:** identificado visualmente em separado, fora dos indicadores da frota municipal contratada e sem registro pelas páginas da ponta.
