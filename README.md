# Calc3D — Calculadora de Custos de Impressão 3D

Webapp simples, objetivo e completo para precificação de peças impressas em 3D, com banco **SQLite** local, gestão de orçamentos, estante visual de filamentos, bancada de impressoras e resumo financeiro de vendas entregues.

## Funcionalidades

- **Simulação de Preço (Tela Principal)**
  - Leitura de arquivos `.gcode`, `.3mf` (peso, tempo, material e miniatura) e `.stl`, além de extrator de links no backend (`/api/extract-link`) e colar foto via `Ctrl+V`.
  - Botões **ON/OFF** para **Multipeças**, **Extras**, **Mão de Obra**, **Taxa de Falhas**, **Impostos** e **Mais de 1 produto na impressão**.
  - Cálculo em tempo real de gramas, metros, % do rolo de 1kg, custo operacional, margem sobre preço de venda ou markup sobre custo.
  - **Simulador de Canais de Venda (Brasil 2026)**: Venda Direta (PIX e Cartão à vista/12x), Shopee Brasil (tabela escalonada 2026 com Frete Grátis), Mercado Livre Clássico/Premium e Amazon Brasil.
- **Orçamentos Salvos**
  - CRUD completo em SQLite (`server/data/calc3d.db`), busca, filtros por mês e status (`Orçado`, `Aprovado`, `Produzindo`, `Entregue`, `Cancelado`), modo edição (`Atualizar` vs `Salvar Novo`), cópia para WhatsApp e **PDF / Impressão limpa** para o cliente.
- **Estante de Filamentos**
  - Prateleiras agrupadas por material (`PLA / PLA+`, `PETG`, `ABS / ASA`, `TPU`, `Resina`) com carretéis SVG dinâmicos na cor real e nível de estoque restante, Mini-Estante clicável no Bloco 02 e sugestão opcional de baixa ao mudar orçamento para `Produzindo`.
- **Bancada de Impressoras**
  - Catálogo embutido com 26 modelos populares no Brasil, ilustrações técnicas por formato (ou foto personalizada), cálculo automático de depreciação/hora, tarifa `R$/kWh` global e Mini-Bancada no Bloco 03.
- **Resumo de Vendas (Entregues)**
  - Dashboard exclusivo para pedidos entregues (por data de entrega `delivered_at`) com KPIs, gráfico de evolução (Faturamento vs. Lucro Líquido), quebra por canal e exportação **CSV (Excel)**.
- **Backup & Execução Local**
  - Botão **Backup** no cabeçalho para baixar o arquivo `.db` completo em 1 clique.
  - Atalho `Iniciar-Calc3D.bat` no Windows para subir em modo produção rápido (`http://localhost:3001`) e abrir o navegador automaticamente.

## Como rodar

Requisitos: **Node.js 24+** (usa `node:sqlite` nativo, sem compilação C++).

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend (Express + SQLite): `http://localhost:3001`

### Modo Produção (ou duplo clique no Windows)

```bash
npm run build
npm start
```

Ou execute diretamente `Iniciar-Calc3D.bat` na raiz do projeto (`http://localhost:3001`).
