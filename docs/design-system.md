# TrueLead® — Design System (v1 · "Clean Dark")

> Modernizar e desburocratizar CRM, tráfego e gestão de leads. Menos caixas,
> mais respiro. A cor existe para **significar** algo, não para enfeitar.

Referências: Apple Human Interface Guidelines, NN/g (navegação mobile),
dashboards dark monocromáticos (Linear, Vercel, Attio), Pierre, Datacrazy, Findcom.

## 1. Princípios

1. **Monocromático primeiro.** Preto, cinzas e branco fazem 95% da interface.
2. **Cor = significado.** Verde = positivo/ganho, vermelho = perda/alerta,
   âmbar = atenção, azul = informação. Nunca degradê colorido decorativo.
3. **Hierarquia por tipografia e espaço**, não por bordas e sombras.
4. **Revelação progressiva.** Resumo primeiro, detalhe sob demanda
   (gaveta lateral, folha de baixo no celular).
5. **Um objetivo por tela** em fluxos (cadastro, onboarding): uma pergunta,
   um botão principal, um "voltar" sempre visível.
6. **Mobile-first, desktop impecável.** Tudo funciona com o polegar.

## 2. Cores (tokens em `src/app/globals.css` → `.portal-theme`)

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#0A0A0A` | Fundo da página (base) |
| `surface` | `#141414` | Cartões (elevado 1) |
| `surface-2` | `#1C1C1C` | Hover, campos, cartão dentro de cartão (elevado 2) |
| `line` | `#262626` | Bordas e divisórias (1px) |
| `line-strong` | `#3A3A3A` | Borda de foco/realce |
| `fg` | `#FAFAFA` | Texto principal, botão primário |
| `fg-2` | `#D4D4D4` | Texto secundário forte |
| `muted` | `#A3A3A3` | Rótulos, descrições (≥ 4.5:1 sobre `surface`) |
| `subtle` | `#737373` | Metadados pequenos e não essenciais |
| `positive` | `#22C55E` | Alta, ganho, concluído |
| `negative` | `#EF4444` | Queda, erro, excluir |
| `warning` | `#F59E0B` | Atenção |
| `info` | `#3B82F6` | Informação, links de ação secundária |

Contraste mínimo: 4.5:1 para texto normal, 3:1 para texto grande, ícones e
gráficos (WCAG 2.2 AA). O dark mode segue as mesmas regras.

## 3. Espaçamento (grade de 4/8)

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64`

- Padding de cartão: **20** (celular 16).
- Espaço entre cartões: **16** (celular 12).
- Entre seções da página: **32**.
- Margem lateral da página: **16** celular · **32** tablet · **40** desktop.
- Área de toque mínima: **44×44**.

## 4. Raios

`8` (selos pequenos) · `12` (campos internos) · `16` (campos) · `20` (cartões)
· `full` (botões, chips, abas, menu inferior — **tudo que é ação é pílula**).

## 5. Tipografia

Fonte do sistema (SF Pro no Apple, Inter/Segoe/Roboto nos demais).
Pesos: **400** texto · **500** rótulos/botões · **600** títulos e números.
Nunca 700+ no app.

| Estilo | Tamanho / altura | Uso |
|---|---|---|
| Display | 40 / 44, −0.03em | Título de tela de acesso |
| Title 1 | 28 / 34, −0.02em | Título de página |
| Title 2 | 20 / 26 | Título de cartão grande |
| Headline | 17 / 22, 600 | Título de cartão |
| Body | 15 / 22 | Texto padrão |
| Callout | 14 / 20 | Listas, tabelas |
| Footnote | 13 / 18 | Rótulos, metadados |
| Caption | 12 / 16 | Selos, legendas de gráfico |

Números: `tabular-nums`, unidade mais leve que o valor (ex.: **R$ 483**,95).

## 6. Componentes

- **Botão primário:** pílula branca, texto preto, 48–52 de altura. Um por tela.
- **Botão secundário:** pílula `surface-2` com borda `line`.
- **Botão fantasma:** só texto `muted`, para ações terciárias.
- **Chips/Abas:** pílulas; selecionado = branco sobre preto invertido.
- **Campos:** 48–52 de altura, raio 16, fundo `surface-2`, foco com borda `line-strong`.
- **Cartão:** `surface` + borda `line`, raio 20, sem sombra colorida.
- **Selo "Em breve":** pílula `surface-2`, caixa alta 10px.
- **Gaveta (desktop) / Folha (celular):** detalhes de lead, filtros, menus.

## 7. Navegação

- **Celular:** barra inferior com até 5 itens (NN/g: tabs visíveis são mais
  usadas que menus escondidos) **+ menu hambúrguer** no topo com todas as
  seções, perfil e sair.
- **Desktop:** barra lateral com grupos ("Principal", "Ferramentas", "Em breve"),
  recolhível pelo botão de menu.
- Toda tela interna tem caminho claro de volta; seções ficam na URL
  (o "voltar" do navegador funciona).

## 8. Movimento

Entradas de 200–350ms com `ease-out`, deslocamento de no máx. 8px.
Respeitar "Reduzir movimento" (já tratado globalmente).
