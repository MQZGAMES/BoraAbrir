# Adicionar móveis, imóveis e áreas

## Móveis e objetos

1. Registre o item em `src/data/catalog.ts`. Use um identificador estável, dimensões em metros, preço, categoria, estilos e a superfície em que se apoia. Para um objeto interativo, informe `use` e os pontos de contato em `at` quando a interação exigir uma pose.
2. Adicione o modelo do mesmo identificador em `src/gfx/furnish-in.ts`, `furnish-deco.ts` ou `furnish-out.ts`. O chão fica em `y = 0` e a frente aponta para `+z`. As versões de cor usam a mesma geometria.
3. Abra `gallery.html?set=furnish&ids=ID` no servidor de desenvolvimento e confira silhueta, cores e escala. Rode `npm test -- homes build` e experimente a peça no modo construção.

## Imóveis

1. Defina a propriedade e os cômodos em `src/data/homes.ts`. As portas conectam os ambientes. Registre jardins e piscinas com os limites físicos da planta.
2. Liste o mobiliário inicial em `src/data/starters.ts`. Coloque os apoios antes dos objetos que descansam sobre eles e preserve as passagens.
3. Registre o lote em `PLOTS`, em `src/data/city.ts`. Se o imóvel fica num prédio que já existe, use o mesmo identificador de edifício. Para prédio novo, crie a fachada em `src/gfx/estates.ts`, com acesso no lado da calçada.
4. Confira o interior em `homes.html?id=ID`, gere a foto em `public/homes/ID.webp` e valide a visita no catálogo da Imobiliária. O script `scripts/photos.mjs` pode atualizar a imagem com o jogo de desenvolvimento aberto.
5. Rode `npm test -- homes life city`. Visite a propriedade, compre e altere o layout, troque a moradia principal e recarregue a página.

## Cidade

Declare a localização em `src/data/city.ts`. Os pontos de viagem usam `SPOTS`. Móveis públicos interativos usam `FUN`, com um ponto de aproximação fora da área de colisão do objeto. Use `PROPS` e `SOLIDS` para o cenário e suas barreiras. Confira o acesso a pé e pelo mapa com os testes de cidade e com o navegador.

Para novos estabelecimentos, consulte [Adicionar um negócio](NOVO-NEGOCIO.md).
