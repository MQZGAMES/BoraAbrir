# Notas técnicas

## Camadas

```
data  →  sim  →  gfx / ui / audio
(o quê)  (regras)   (como se vê e se ouve)
```

`sim` não importa nada de `gfx` ou `ui`. Ela avança com `update(dt)` e deixa o que aconteceu em `sim.ev`; `main.ts` entrega esses eventos à cena e ao áudio. A física usa passos de até 34 ms, então o resultado não depende da taxa de quadros.

## Cidade

- `data/city.ts` descreve ruas, lotes, casas, objetos e faixas uma só vez; a simulação, o cenário 3D, o minimapa e o mapa leem os mesmos números.
- `sim/city.ts` move o jogador, os moradores e os carros (que param para pedestres e no semáforo) e emite eventos ao alcançar uma porta, usar um objeto ou recolher o caixa. O número de moradores cresce com os negócios abertos.
- Só uma cena está ativa por vez (loja, residência, cidade ou provador). `main.ts` troca entre elas atrás da cortina; a loja que ficou para trás rende pela mesma conta de sempre (`passive`).
- **Dinheiro parado:** sem gerente, o lucro de uma loja fica em `till` até o jogador passar pela porta; com gerente vai para a conta. Missões, níveis e conquistas pagam só estrelas; há um teste para isso.

## Construção e residências

- `sim/place.ts` descreve o posicionamento de peças e suas restrições. `sim/build.ts` usa a mesma transação de edição para `HomeSite` e `ShopSite`. A confirmação aplica a mudança e atualiza os caminhos. O histórico de desfazer pertence à sessão de edição.
- A prévia verifica dimensões, portas e o acesso às estações antes de confirmar. Máquinas essenciais e postos ligados a tarefas têm regras adicionais. Equipamentos operacionais integrados a um negócio usam as regras daquele negócio. Móveis do catálogo comum podem ser guardados e levados a outro local compatível.
- `data/homes.ts` define plantas, entradas e piscinas. `data/starters.ts` lista o mobiliário inicial. `sim/homesim.ts` controla as interações. `gfx/homeview.ts` e `gfx/estates.ts` desenham interiores e fachadas.
- O flat inicial pode ser decorado. Os móveis com que ele começa não geram dinheiro de revenda. Em uma visita, o jogador pode experimentar o ambiente antes de comprar.

## Celular, computador e gestão

- `ui/phone.ts` hospeda os aplicativos de `ui/phone-*.ts`. `ui/phonehost.ts` conecta compras, construção e viagens ao jogo. O computador usa os mesmos dados e oferece uma comparação em tabela.
- O negócio atual simula clientes e equipe. Lojas distantes estimam o lucro pela taxa observada durante as visitas, com multiplicadores por gerente, escritório e filiais. O estoque exibido dessas lojas é o último registrado. Operações remotas de melhorias, contratação e obras atualizam o estado persistente.
- As receitas e os custos de cada loja começam a ter detalhamento na v3.0. A conta registra o lucro estimado à distância separadamente do faturamento medido na cena.

## Personagem e roupas

Cada peça é uma linha em `data/wardrobe.ts`: lugar do corpo, preço, cores e as partes 3D que usa. `readLook` valida o que vem do save. O provador trabalha numa cópia do visual: sair sem pagar descarta a prova. `cut` (`'m'` ou `'f'`) só muda a ordem na vitrine: nada fica bloqueado para ninguém.

Rostos e barbas ficam em `gfx/faces.ts`: cada rosto junta formato de cabeça, olhos, sobrancelhas e boca, e a barba é moldada no formato do queixo. Roupas, cortes de cabelo e acessórios ficam em `gfx/outfit.ts`. Um teste confere que toda opção da loja tem a sua parte 3D.

## Sem piscadas

O jogo e as miniaturas usam o mesmo `WebGLRenderer`. Miniaturas são desenhadas antes do quadro do jogo, e mudança de tamanho ou de qualidade só vale no início do próximo desenho, para a tela nunca aparecer vazia entre um e outro.

## Equipe e clientes

A aba Equipe permite contratar repetidamente qualquer função do negócio, inclusive gerente. O preço cresce por função. O elenco contratado fica no save e recebe salário, inclusive na reserva. Na loja, especialistas assumem postos vagos e a equipe de salão entra conforme o espaço e o trabalho disponíveis. Os gerentes dividem os pontos de coleta e depositam cada venda uma única vez.

Em **Construir → Itens da loja**, você pode comprar os equipamentos e os enfeites do estabelecimento. Máquinas e mesas compradas entram na simulação assim que são posicionadas. A janela de entregas e o drive-thru seguem nas obras do projeto porque dependem da ligação com a rua. As mesas do Dogão têm guarda-sóis que abrem e fecham por proximidade e salvam o estado individualmente.

- **Caminhos:** A* em malha de 0,5 m (`grid.ts`), com custo extra em cima das filas para ninguém atravessá-las. Quem fica preso recalcula; quem não tem saída é retirado sem travar a loja.
- **Tarefas:** cada funcionário escolhe pela falta (prateleira vazia vale mais), distância e se alguém já está a caminho. O que foi reservado não é disputado.
- **Procura:** cliente não pede o que a loja ainda não faz, e, nas lojas de prateleira, um produto em falta não acumula mais de três pessoas esperando.
- **Sem beco sem saída:** nenhum processo depende de dinheiro para continuar; estação seca se recupera devagar (`regen`), a lixeira aceita qualquer carga, lugar de praia fechado não recebe cliente até ser montado e as obras só gastam quando o jogador para em cima da marca.

## Praia

- O mar, a espuma e a areia ficam em `gfx/shore.ts` e servem à cidade e à barraca. As ondas são um só plano com textura que se repete: não há simulação de água.
- Cada lugar guarda no estoque quantas visitas ainda cabem. Quando a última pessoa levanta, ele fecha, o gari limpa e um ajudante leva outro conjunto.
- O aluguel entra em `ledger.rent`, separado das vendas, e não tem custo de ingrediente.

## Progresso e save

`localStorage`, uma chave por jogador (`boraabrir.p.<id>`), com uma segunda cópia. O save único das versões anteriores (`boraabrir.save.v1`) vira o "Jogador 1" na primeira abertura. Salva a cada 5 s, ao trocar de negócio e ao esconder a página. A leitura valida cada campo e ignora o que não conhece, então um save antigo ou danificado não derruba o jogo. Saves anteriores preservam o negócio, saldo, personagem e configurações. A migração da v3.0 adiciona o flat inicial aos saves que ainda não têm imóveis. Duas abas abertas: a mais antiga recarrega em vez de sobrescrever. A cópia em código (Ajustes) leva o progresso para outro aparelho.

O relógio do aparelho define o lucro com o jogo fechado, com limite de horas. Não há servidor, portanto não há proteção contra quem altera o relógio ou o save.

### GitHub

Opcional. Um token e um repositório privado guardam todos os jogadores, um arquivo por jogador (`boraabrir/<id>.json`).

- O navegador grava sempre primeiro; o envio vem depois, no máximo uma versão por minuto e uma ao esconder a página. Sem internet, o jogo segue e envia quando ela voltar.
- Cada arquivo leva um vetor de versões por aparelho. Quem está só atrás é atualizado; quem está só na frente envia; se os dois andaram, o jogador escolhe entre um, outro ou os dois.
- O GitHub recusa gravação com `sha` antigo, então dois aparelhos ao mesmo tempo nunca se sobrescrevem sem comparar.
- Apagar deixa uma marca no arquivo. Um arquivo ausente nunca é entendido como exclusão.
- Repositório público é recusado. Token inválido interrompe os envios e avisa o jogador. O token fica no `localStorage`, que é comum a todos os jogos de `mqzgames.github.io`.

## Gráficos e desempenho

- Um material para quase tudo (atlas + cor por vértice) e instâncias para itens e partes dos personagens: cerca de 110 chamadas de desenho na loja mais cheia.
- O cenário é cortado em áreas de 11 m para não desenhar o que está fora da tela.
- Uma luz com sombra suave e ambiente pré-filtrado. Brilhos, sombras de contato e balões são planos no mesmo atlas.
- **Qualidade automática (`tuner.ts`):** a imagem usa até 3 pixels por ponto. Só lentidão contínua (quadros acima de 21 ms por uns 5 s) baixa um degrau, primeiro nas sombras e depois na resolução; com folga, a nitidez volta. Se baixar não acelera nada (celular em economia de energia, a 30 quadros), a imagem nítida é restaurada. Dá para fixar em Ajustes.
- Ícones de produtos e retratos são fotografias dos próprios modelos, feitas no tamanho exato em que aparecem, vezes a densidade da tela.
- Pisos e chãos são pintados com até 112 pixels por metro, e as texturas usam um nível um pouco mais fino que o padrão.

## Modelos

`scripts/build-assets.mjs <pasta dos kits>` lê no código quais peças `'r:...'`, `'f:...'`, `'c:...'`, `'k:...'`, `'b:...'` são usadas, junta as texturas num atlas e grava `public/assets`. Só é preciso rodar ao usar uma peça nova; os kits originais não ficam no repositório.

## Testes

| Arquivo | Confere |
| --- | --- |
| `layout.test.ts` | Nada sobreposto e tudo alcançável em cada etapa de cada mapa |
| `cloud.test.ts` | Vários jogadores, dois aparelhos, conflito, exclusão, token recusado, falta de internet (GitHub simulado) |
| `tuner.test.ts` | A nitidez resiste a engasgos, volta depois de um momento pesado e não fica oscilando |
| `save.test.ts` | Gravar, restaurar, save danificado, lucro offline, missões |
| `play-*.test.ts` | Um robô completa cada negócio com três sementes, sem espera longa; loja completa anda sozinha |
| `build.test.ts` | Mover, girar, guardar, vender e desfazer, com verificação das rotas |
| `homes.test.ts` e `life.test.ts` | Layouts das casas, interações, patrimônio, migração e viagens |
| `stress.test.ts` | Operação automática com diferentes combinações de móveis e estações |
| `beach.test.ts` | Montar e fechar os lugares, aluguel, pedido repetido e o que fica guardado no save |
| `campaign.test.ts` | O jogo inteiro num só save, do carrinho ao último negócio |
| `city.test.ts` | Lotes sem sobreposição, todas as portas alcançáveis a pé, ninguém atravessa parede, trânsito sem batida, caixa e gerente |

`node scripts/play.mjs <arquivo.mjs>` abre o jogo no Chrome instalado (com `npm run dev` ligado), passa da tela de jogadores e roda o roteiro em qualquer tamanho de tela, com toque, capturas e coleta de erros. Em desenvolvimento, `window.bora` expõe a simulação.

`sh scripts/balance.sh [minutos] [semente] [negócios]` mostra o ritmo das obras.

## Limites conhecidos

- Sem o GitHub conectado, o progresso vive só no navegador: limpar os dados do site apaga o jogo, salvo se houver cópia em código.
- Não há ranking nem jogo simultâneo entre jogadores. O token do GitHub vence em até 366 dias e precisa ser trocado.
- Precisa de WebGL 2.
- No iPhone, a vibração não existe no navegador e a instalação é manual (Compartilhar → Tela de Início).
