# Bora Abrir!

**Do balcão ao império.** Jogo de gerenciamento em 3D, feito para o celular e jogado com um dedo: você atende, repõe, constrói, contrata e vai de um carrinho de lanche na praça a dono da cidade.

**Jogar a versão 3.1.0:** https://mqzgames.github.io/BoraAbrir/

![Bora Abrir!](public/og.jpg)

## O que tem no jogo

- **Cidade aberta:** explore a praça, a quadra, o parque e a praia a pé. Sente no banco, use o balanço ou entre no mar. O mapa leva direto aos seus imóveis, aos negócios e às áreas de lazer.
- **11 residências:** você começa num flat mobiliado. Visite imóveis pela Imobiliária, consulte a planta, compre, alugue, venda e escolha onde morar. Dormir e relaxar dão um bônus temporário nas vendas.
- **Construção livre:** mova equipamentos, altere o acabamento e escolha entre quase 200 móveis e objetos. Gire, visualize, use a grade se quiser e desfaça alterações. Peças guardadas podem ser usadas em outros imóveis compatíveis.
- **Celular e computador:** abra o Banco, a Gestão, a Loja, a Imobiliária, os Negócios e o Mapa. Coloque um computador em casa ou na loja para ver relatórios e comparar seus negócios em uma tela maior.
- **Oito negócios, cada um com a própria mecânica, comprados na ordem que você quiser:** carrinho de lanche (o primeiro, já é seu), hamburgueria (fila e balcão, drive-thru), barraca de praia (cadeiras e guarda-sol para montar, porções na areia e aluguel do lugar), padaria (farinha → massa → forno, com aroma que atrai clientes), mercado (estoque que chega de caminhão, autoatendimento), cafeteria (serviço de mesa e louça), pizzaria (linha de quatro etapas e entrega de moto) e restaurante (pratos que voltam para a pia e clientes VIP).
- **Controle direto:** arraste em qualquer lugar da tela (ou use WASD/setas). Chegar perto pega, entrega, atende, limpa e recolhe o dinheiro. Botões contextuais aparecem para usar objetos e acessar os lugares. Roda do mouse ou pinça aproximam a câmera.
- **Equipe com IA:** caixas, cozinheiros, repositores, garçons e auxiliares de limpeza acham o caminho, dividem tarefas sem repetir, percebem o que está faltando e desviam uns dos outros.
- **Gerente:** sem ele, o lucro espera no caixa de cada loja até você passar por lá (até 2 h com você longe). Com ele, o dinheiro de todas cai direto na conta, mesmo com o jogo fechado.
- **Loja de roupas:** corpo masculino ou feminino, oito rostos, oito estilos de barba, cabelos, tons de pele, camisas, calças, saias, ternos, vestidos, moda praia, calçados, chapéus, óculos, brincos, colares, relógios e pulseiras, com cores. Prove antes de pagar; só aparência, sem vantagem no jogo.
- **Evolução:** obras no próprio cenário, expansão do salão, 10 níveis por equipamento, treinos da equipe, melhorias do dono, vantagens permanentes por estrelas e filiais sem limite depois de completar um negócio.
- **Economia:** ingredientes, salários, gorjetas, produto em alta, horário de pico, lucro dos negócios enquanto você está em outro ou com o jogo fechado, e um painel de finanças.
- **Objetivos:** missões sem prazo, conquistas em níveis e nível do dono, que pagam em estrelas. As primeiras receitas vêm do trabalho. Imóveis alugados e a poupança também podem render depois.
- **Vários jogadores:** cada um com nome, nível, dinheiro, estrelas e negócios próprios. A tela inicial mostra todos e você escolhe quem vai jogar.
- **Sem anúncios, sem compras, sem cadastro.** O progresso fica no navegador, com cópia de segurança em código nos Ajustes e, se você quiser, num repositório privado seu no GitHub.
- **Instalável (PWA)** e joga sem internet depois da primeira visita.

## Salvar no GitHub (opcional)

Um só token guarda todos os jogadores e os leva para qualquer aparelho.

1. No jogo, abra **Salvar no GitHub → Conectar** (na tela inicial ou em Ajustes).
2. **Criar repositório:** o link já vem preenchido com o nome `boraabrir-saves`. Deixe **Private** marcado e confirme.
3. **Gerar token:** o link abre um token *fine-grained*, de 366 dias, com a permissão **Contents: Read and write**. Em **Repository access**, escolha **Only select repositories** e marque só `boraabrir-saves`.
4. Copie o token (`github_pat_…`), cole no jogo e toque em **Conectar**.
5. Escolha ou crie um jogador. Em outro aparelho, repita só o passo 4: os jogadores aparecem na lista.

O token fica apenas no navegador e só é enviado para `api.github.com`. Quem tem o token pode ler e mudar os saves: não o compartilhe. Para cancelar o acesso, apague o token em *GitHub → Settings → Developer settings*.

## Rodar

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # regras, mapas, save e robôs que jogam os oito negócios
npm run build     # dist/
```

O push na `main` testa, compila e publica no GitHub Pages (`.github/workflows/pages.yml`).

## Como o código está organizado

| Pasta | Papel |
| --- | --- |
| `src/data/` | Tudo o que é conteúdo: produtos, negócios, a cidade (`city.ts`), melhorias, conquistas, guarda-roupa (`wardrobe.ts`). |
| `src/sim/` | A simulação, sem nada de tela: `sim.ts` (uma loja em funcionamento), `game.ts` (progresso, dinheiro, missões, save), `city.ts` (a cidade em movimento), `grid.ts` (caminhos). |
| `src/gfx/` | O que se vê: `stage.ts` (câmera, luz, imagem), `tuner.ts` (qualidade automática), `models.ts` e `builder.ts` (modelos), `characters.ts`, `room.ts` e `view.ts` (loja), `beach.ts`, `beachscene.ts` e `shore.ts` (praia), `cityscape.ts` e `cityview.ts` (cidade), `studio.ts` (provador). |
| `src/cloud/` | Save no GitHub: `github.ts` (a API) e `sync.ts` (quem está na frente, conflito, exclusão). |
| `src/ui/` | Tela de jogadores (`title.ts`), painéis, HUD, mapa (`map.ts`) e loja de roupas (`boutique.ts`) em HTML/CSS. |
| `src/guide.ts` | A seta do tutorial: calcula a ação mais útil em qualquer negócio. |
| `src/audio.ts` | Música e efeitos sintetizados na hora; não há arquivo de áudio. |
| `tests/` | Testes automáticos, inclusive os robôs que jogam até o fim. |
| `scripts/` | Preparação dos modelos, ícones, balanceamento e teste no navegador. |

A simulação não conhece a tela nem o nome dos negócios. Por isso os testes jogam horas em segundos, e um negócio novo é só um arquivo de dados: veja [como adicionar um negócio](docs/NOVO-NEGOCIO.md) ou [como adicionar móveis, imóveis e áreas](docs/NOVO-CONTEUDO.md). Decisões de arquitetura, desempenho e testes estão em [docs/TECNICO.md](docs/TECNICO.md).

## Créditos

- Modelos 3D de base, CC0: [KayKit](https://kaylousberg.itch.io/) (Restaurant Bits, Furniture Bits, City Builder Bits), de Kay Lousberg, e [Tiny Treats](https://tinytreats.itch.io/) (Baked Goods, Charming Kitchen), de Isa Lousberg. Parte das peças, os personagens, os equipamentos e os cenários foram criados em código para este jogo.
- Fonte [Baloo 2](https://fonts.google.com/specimen/Baloo+2), SIL Open Font License.
- Música e efeitos: originais, gerados por código.
- [three.js](https://threejs.org/), licença MIT.
