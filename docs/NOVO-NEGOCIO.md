# Como adicionar um negócio

Um negócio é **um arquivo em `src/data/businesses/`**. O motor, o tutorial, os painéis, as missões, os ícones e os testes leem esse arquivo; nenhum deles cita um negócio pelo nome.

## 1. Produtos (`src/data/items.ts`)

`['acai', 'Açaí', 12]` cria um produto de preço base 12. Com `true` no fim ele é insumo ou sujeira: pode ser carregado, nunca vendido.

O desenho do produto fica em `src/gfx/models.ts`, com a mesma chave. Use as formas do `Builder` (`box`, `cyl`, `ball`, `lathe`...) ou uma peça dos kits (`b.kit('r:...')`). O ícone do menu e dos balões é tirado desse mesmo modelo.

## 2. Equipamentos

Reaproveite os que existem ou crie um: o desenho em `src/gfx/models.ts` e a ficha em `src/data/shapes.ts` (espaço no chão, altura, nome e onde os produtos ficam empilhados).

## 3. O arquivo do negócio

Copie o que tiver o atendimento mais parecido e mude os dados:

| `mode` | Como o cliente compra | Exemplo |
| --- | --- | --- |
| `counter` | Entra na fila do balcão, depois senta | `cart.ts`, `burger.ts`, `pizza.ts` |
| `shelf` | Pega nas prateleiras e paga no caixa | `bakery.ts`, `market.ts` |
| `table` | Senta e espera ser servido | `cafe.ts`, `restaurant.ts`, `beach.ts` |

Campos que mais importam (todos comentados em `src/data/types.ts`):

- `open`: dinheiro para abrir. `scale`: multiplica preços **e** custos das obras.
- `theme`: cores, piso, uniforme, móveis, andamento e tom da música.
- `start`: o que já existe no primeiro dia. Precisa dar para vender algo sem construir nada.
- `unlocks`: as obras. `after` diz quais vêm antes; cada uma pode acrescentar um equipamento (`add`), contratar (`hire`) ou ampliar (`grow`).
- `make`: a receita de um equipamento (`in` → `out`, tempo e capacidade). `truck` recebe por caminhão, `aroma` atrai clientes, `regen` evita que a loja trave sem insumo.
- `dirty`: sujeira deixada na mesa. Se um equipamento consome esse item, ela vira louça para lavar; senão vai para a lixeira.
- `setup` (numa mesa): o lugar só recebe cliente depois que alguém leva até ele o item indicado, e vale por `lasts` visitas. O preço do item é cobrado de cada cliente como aluguel. O desenho do lugar ainda fechado é o modelo com `_off` no fim do nome.
- `again`: chance de o cliente já servido pedir mais uma vez (no máximo duas).
- `outdoor`: loja sem paredes, na calçada (`'street'`) ou na areia (`'beach'`, com piso `'sand'`).

Medidas: 1 unidade = 1 metro. `x` cresce para a direita, `z` em direção à rua. `rot` é em quartos de volta.

## 4. Registrar

Acrescente o negócio em `src/data/businesses/index.ts` (a lista define só a ordem de exibição; o jogador compra na ordem que quiser) e dê a ele um lote em `LOTS`, em `src/data/city.ts`: esquerda, direita e fileira da rua (`sand: true` põe o lote na areia da praia). A placa de venda, a fachada nas cores do tema, a porta e o ponto no mapa saem daí; as casas vizinhas se ajustam sozinhas.

## 5. Conferir

```bash
npm test
```

Os testes pegam o negócio novo sozinhos: nada sobreposto, tudo alcançável em cada etapa da obra, um robô consegue completar com três sementes diferentes, sem espera longa, e a loja completa funciona sem o jogador.

Para ajustar o ritmo: `sh scripts/balance.sh 60 1 "acai"` joga 60 minutos e mostra quando cada obra ficou pronta. Para ver os modelos: `npm run dev` e abra `/gallery.html`.
