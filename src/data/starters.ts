/** Furniture of each home as it is delivered: [item, x, z, turn in eighths, colour]. Checked by HomeSite.audit() (npx vitest run homes). */
export type Start = [item: string, x: number, z: number, r?: number, c?: number];
export const STARTERS: Record<string, Start[]> = {
  // Honey pine, denim blue and mustard: everything cheap, everything within reach.
  flat: [
    // kitchen on the back wall
    ['fridge', .56, .49, 0, 3], ['kcounter', 1.52, .46, 0, 0], ['ksink', 2.52, .46, 0, 0], ['stove', 3.42, .47, 0, 0], ['shelfwall', 3.65, .08, 0, 0], ['fruitbowl', 1.35, .44], ['plantsmall', 1.8, .3, 0, 1], ['trash', 4.12, .36, 0, 0],
    // living corner
    ['rugrect', 1.65, 3, 2, 3], ['shelflow', .3, 3, 2, 0], ['tvsmall', .3, 3, 2], ['sofa2', 2.9, 3, 6, 1], ['monstera', .46, 1.45, 0, 0], ['plantsmall', .28, 3.52, 2, 2],
    // sleeping corner
    ['bedsingle', 1.13, 5.36, 2, 1], ['nightstand', .35, 4.55, 2, 0], ['lampdesk', .35, 4.55, 2, 3], ['framesmall', .08, 5.36, 2, 0],
    // desk
    ['desk', 3.3, 5.53, 4, 0], ['laptop', 3.3, 5.5, 4], ['books', 3.75, 5.55, 4], ['chairwood', 3.3, 4.95, 0, 0],
    // table for two
    ['dining2', 6.35, 3.9, 0, 0], ['chairwood', 6.35, 3.12, 0, 0], ['chairwood', 6.35, 4.68, 4, 0], ['vaseflower', 6.35, 3.9, 0, 2], ['clockwall', 6.4, 2.58, 0, 4], ['doormat', 5.6, 5.4, 0, 1], ['cactus', 6.66, 5.65, 0, 0],
    // bathroom
    ['shower', 6.4, .6], ['toilet', 5.5, .46], ['basin', 4.86, .75, 2, 0], ['mirrorwall', 4.58, .75, 2, 2], ['towel', 6, 1.65, 2, 1],
  ],
  // Coral, sage and oak: a first real home, warm and a bit retro.
  conv: [
    // kitchen
    ['kcounter', .62, .46, 0, 0], ['ksink', 1.62, .46, 0, 0], ['kcounter', 2.62, .46, 0, 0], ['stove', 3.5, .47, 0, 0], ['shelfwall', 3.36, .08, 0, 0], ['fridge', .5, 2.92, 2, 2], ['trash', .36, 2.2, 0, 0], ['fruitbowl', 2.62, .44], ['plantsmall', .5, .4, 0, 0], ['clockwall', .08, .5, 2, 2], ['crate', 3.5, 1.75, 0, 0],
    // bathroom
    ['basin', 4.52, .36, 0, 0], ['mirrorwall', 4.52, .08, 0, 2], ['toilet', 4.47, 1.45, 2], ['shower', 5.4, .6],
    // living and dining
    ['rugrect', 1.75, 5.55, 2, 0], ['tvstand', .32, 5.55, 2, 0], ['tvsmall', .32, 5.55, 2], ['plantsmall', .32, 6.25, 2, 1], ['puff', 1.5, 6.6, 0, 3], ['sofa2', 2.95, 5.5, 6, 0], ['framesmall', .08, 4.3, 2, 0], ['cactus', .42, 7.45, 0, 1], ['lampfloor', .42, 4.1, 0, 3], ['doormat', 2, 7.4, 0, 0],
    ['dining2', 4.65, 6.85, 0, 0], ['chairwood', 4.65, 6.07, 0, 0], ['chairwood', 4.65, 7.6, 4, 0], ['vaseflower', 4.65, 6.85, 0, 1],
    // bedroom
    ['rugrect', 8.35, 2.2, 0, 1], ['dresser', 6.76, .36, 0, 0], ['books', 7.05, .36, 1], ['plantsmall', 6.45, .36, 0, 1], ['beddouble', 8.35, 1.17, 0, 0], ['nightstand', 9.55, .34, 0, 0], ['lampdesk', 9.55, .34, 0, 0], ['framesmall', 6.08, 1.5, 2, 1], ['monstera', 9.45, 3.45, 0, 0],
    // office
    ['pcdesk', 7.7, 4.77, 0, 0], ['framesmall', 7, 4.08, 0, 1], ['clockwall', 9.1, 4.08, 0, 2], ['crate', 9.45, 4.55, 0, 0], ['books', 9.45, 4.55, 1], ['yogamat', 8.3, 6.7, 2, 1],  ['cactus', 6.5, 7.45, 0, 0],
  ],
  // Scandinavian: pale ash, white, leaf green and a dash of yellow; the balcony is the heart.
  varanda: [
    // kitchen
    ['kcounter', .62, .46, 0, 0], ['ksink', 1.62, .46, 0, 0], ['kcounter', 2.62, .46, 0, 0], ['stove', 3.5, .47, 0, 0], ['shelfwall', 3.72, .08, 0, 2], ['clockwall', .7, .08, 0, 4], ['fridge', .5, 2.92, 2, 0], ['trash', .36, 2.15, 0, 0], ['plantsmall', .5, .4, 0, 0], ['fruitbowl', 2.62, .44],
    // bathroom
    ['basin', 5.1, .36, 0, 2], ['mirrorwall', 5.1, .08, 0, 2], ['toilet', 5.95, .46], ['shower', 6.9, .6], ['towel', 6.3, 1.5, 2, 3],
    // living
    ['rugrect', 1.65, 4.75, 2, 2], ['tvstand', .32, 4.7, 2, 2], ['tvsmall', .32, 4.7, 2], ['puff', 1.65, 4.75, 0, 3], ['sofa2', 3, 4.9, 6, 2], ['lampfloor', .42, 6.05, 0, 3], ['framesmall', .08, 3.85, 2, 2],
    ['dining4', 5.65, 4.7, 2, 2], ['chairwood', 4.9, 4.35, 2, 3], ['chairwood', 4.9, 5.05, 2, 3], ['chairwood', 6.4, 4.35, 6, 3], ['chairwood', 6.4, 5.05, 6, 3], ['plantsmall', 5.65, 4.7, 0, 1], ['framesmall', 6.65, 2.08, 0, 2], ['cactus', 7.15, 6.6, 0, 1],
    // entrance
    ['crate', .46, 7.75, 0, 2], ['plantsmall', .46, 7.75, 0, 1], ['mirrorwall', .08, 7.8, 2, 2], ['doormat', 1.25, 8.75, 0, 3],
    // bedroom
    ['rugrect', 10.2, 2.2, 0, 5], ['nightstand', 9, .34, 0, 2], ['lampdesk', 9, .34, 0, 3], ['crate', 8.05, .5, 0, 2], ['books', 8.05, .5, 1], ['beddouble', 10.2, 1.17, 0, 2], ['nightstand', 11.4, .34, 0, 2], ['plantsmall', 11.4, .34, 0, 1], ['framesmall', 7.58, 1.2, 2, 2], ['monstera', 11.45, 3, 0, 1],
    // hobby room
    ['pcdesk', 8.85, 4.27, 0, 2], ['shelfwall', 10.55, 3.58, 0, 2], ['crate', 10.45, 4.05, 0, 2], ['books', 10.45, 4.05, 1], ['easel', 11.3, 4.1, 7], ['yogamat', 9.4, 6.05, 2, 1], ['puff', 11.2, 6.2, 0, 3],
    // balcony
    ['hammock', 7.75, 7.65, 0, 0], ['bistrotable', 3.6, 8.3, 0, 0], ['bistrochair', 3.6, 7.6, 0, 2], ['bistrochair', 3.6, 9.02, 4, 2], ['monstera', 11.5, 7.6, 0, 1], ['planterbox', 6.9, 9.18, 0, 2], ['cactus', 11.5, 9.05, 0, 0], ['bunting', 8, 8.4],
  ],
  // Country cottage: cherry red, sky teal and sunny yellow, patchwork and a vegetable garden.
  pequena: [
    // kitchen
    ['kcounter', .62, .46, 0, 1], ['ksink', 1.62, .46, 0, 1], ['stove', 2.5, .47, 0, 0], ['kcounter', .44, 1.31, 2, 1], ['fridgeretro', .5, 2.85, 2, 0], ['trash', 3.15, .4, 0, 0], ['plantsmall', .46, 1.35, 0, 0], ['toaster', .55, .42, 0, 2], ['clockwall', .08, .5, 2, 2],  ['framesmall', 2.95, .08, 0, 0],
    // bathroom
    ['basin', 4, .36, 0, 0], ['mirrorwall', 4, .08, 0, 2], ['toilet', 3.97, 1.2, 2], ['shower', 4.9, .6],
    // living
    ['rugstripe', 1.55, 5.6, 2, 0], ['tvstand', .32, 5.55, 2, 0], ['tvsmall', .32, 5.55, 2],  ['coffeetable', 1.45, 5.5, 2, 0], ['books', 1.45, 5.75, 1], ['sofa2', 2.6, 5.5, 6, 0], ['armchair', .9, 6.72, 3, 3], ['lampfloor', .42, 4.1, 0, 3], ['framesmall', .08, 4.3, 2, 0], ['doormat', 3, 6.95, 0, 0],
    ['dining2', 4.85, 4.45, 0, 0], ['chairwood', 4.72, 3.7, 0, 0], ['chairwood', 4.72, 5.2, 4, 0], ['vaseflower', 4.85, 4.45, 0, 1], ['monstera', 4.98, 6.95, 0, 1], ['framesmall', 3.58, 2.75, 2, 0],
    // bedroom
    ['rugrect', 7.75, 2.3, 0, 5], ['wardrobe', 5.9, 1.5, 2, 0], ['bedrustic', 7.75, 1.18, 0, 0], ['nightstand', 6.55, .34, 0, 0], ['lampdesk', 6.55, .34, 0, 3], ['nightstand', 8.95, .34, 0, 0], ['books', 8.95, .34, 1], ['framesmall', 8.95, .08, 0, 0], ['monstera', 9.05, 3.05, 0, 0],
    // studio
    ['pcdesk', 6.55, 4.27, 0, 0], ['easel', 8, 4.1, 0], ['bookshelf', 8.88, 3.78, 0, 0], ['ruground', 7.5, 6, 0, 4], ['puff', 7.9, 6.4, 0, 4],  ['framesmall', 7.4, 3.58, 0, 0], ['cactus', 9.1, 7.1, 0, 0],
    // front garden
    ['stonepath', 3, 8.15], ['stonepath', 3, 9.2], ['stonepath', 3, 10.25], ['flowerbed', 1.1, 8, 0, 0], ['flowerbed', 4.95, 8, 0, 1], ['gardenbench', 7.5, 8.05, 0, 0], ['treefruit', 1.1, 10.5],  ['birdbath', 5.3, 9.6], ['gnome', 4, 10.9, 0, 0],  ['gardenlamp', 2, 9.7], ['swing', 9.2, 9.6, 1, 0], ['treeipe', 12.1, 10.4], ['lantern', 8.5, 8, 0, 1],
    // back yard
     ['vegbed', 12.08, 3.3, 0], ['treefruit', 12.2, .8], ['bbq', 10.1, 3.75, 2, 1], ['stonepath', 10.2, 5.5], ['stonepath', 11.2, 5.5], ['bistrotable', 11.9, 7, 0, 0], ['bistrochair', 11.2, 7, 2, 1], ['bistrochair', 12.55, 7, 6, 1], ['umbrella', 12.5, 6, 0, 0], ['barrel', 10, 1, 0, 0],
  ],
  // Urban high standard: midnight navy, warm white, grey and brass.
  alto: [
    // kitchen
    ['fridge', .58, .49, 0, 1], ['kcounter', 1.52, .46, 0, 2], ['ksink', 2.52, .46, 0, 2], ['kcounter', 3.52, .46, 0, 2], ['stove', 4.41, .47, 0, 1], ['shelfwall', 4.2, .08, 0, 4], ['kcounter', .44, 3.65, 2, 2],  ['kcabinet', .08, 3.65, 2, 2], ['kisland', 2.6, 2.45, 0, 2], ['barstool', 2, 3.2, 4, 1], ['barstool', 2.6, 3.2, 4, 1], ['barstool', 3.2, 3.2, 4, 1], ['plantsmall', 2.1, 2.4, 0, 1], ['lampind', 2.1, 2.45, 0, 0],
    // dining
    ['dining6', 7, 2.35, 0, 4], ['chairshell', 6.25, 1.6, 0, 0], ['chairshell', 7, 1.6, 0, 0], ['chairshell', 7.75, 1.6, 0, 0], ['chairshell', 6.25, 3.1, 4, 0], ['chairshell', 7, 3.1, 4, 0], ['chairshell', 7.75, 3.1, 4, 0], ['plantsmall', 7, 2.35, 0, 1], ['lamppend', 6.5, 2.35, 0, 5], ['lamppend', 7.5, 2.35, 0, 5], ['sideboard', 7, .33, 0, 4], ['frameset', 5.08, 2.3, 2, 4], ['monstera', 8.5, .5, 0, 3],
    // living
     ['rugrect', 2.3, 6.75, 2, 6], ['tvcinema', .36, 6.75, 2], ['coffeeglass', 2.1, 6.6, 2, 0], ['books', 2.1, 6.85, 1], ['sofal', 3.5, 6.7, 6, 1], ['lamparc', 3.3, 5.3, 0], ['framesmall', .08, 5.1, 2, 4], ['monstera', .5, 8.5, 0, 3],
    ['rugrect', 7, 6.3, 0, 1], ['armchair', 5.95, 5.8, 1, 3], ['armchair', 7.95, 5.8, 7, 3], ['sidetable', 6.95, 5.45, 0, 4], ['plantsmall', 6.95, 5.45, 0, 1],
    // master suite
    ['rugrect', 10.75, 2.5, 0, 1], ['beddouble', 10.75, 1.17, 0, 5], ['nightstand', 9.58, .34, 0, 4], ['nightstand', 11.92, .34, 0, 4], ['lampdesk', 9.58, .34, 0, 5], ['lampdesk', 11.92, .34, 0, 5], ['framesmall', 9.08, 4.2, 2, 4], ['wardrobe', 15.25, 3.41, 0, 3], ['mirrorfloor', 12.98, 3.35, 0, 0], ['puff', 13.3, 4.5, 0, 6],
    // bathroom
    ['bathtub', 15, .56, 0], ['basin', 12.86, .7, 2, 3], ['mirrorwall', 12.58, .7, 2, 0], ['toilet', 12.96, 1.85, 2], ['shower', 15.4, 2.15, 6],
    // office
    ['bookshelf', 9.62, 5.29, 0, 4], ['bookshelf', 10.64, 5.29, 0, 4], ['filecabinet', 11.45, 5.4, 0, 1], ['monstera', 12.05, 5.5, 0, 1], ['desk', 11, 7.05, 4, 4], ['laptop', 11, 7.05, 4], ['lampdesk', 11.45, 7.05, 4, 3], ['chairoffice', 11, 6.35, 0, 0], ['rugrect', 11, 6.9, 0, 5], ['chairshell', 11, 7.85, 4, 0],
    // games room
    ['arcade', 13.1, 5.56, 0, 1], ['barrel', 14.3, 5.45, 0, 1], ['pooltable', 14.25, 8, 2, 1], ['lampind', 14.25, 7.4, 0, 1],  ['neon', 12.58, 7.1, 2, 1], ['dartboard', 12.58, 8.4, 2],  ['sofa2', 15.45, 10.6, 6, 0], ['rugrect', 14.1, 10.7, 2, 0],
    // hall
    ['doormat', 10.75, 11.3, 0, 1],  ['sconce', 9.5, 9.08, 0], ['sconce', 12, 9.08, 0], ['monstera', 9.52, 11.52, 0, 1],
    // gourmet balcony
    ['bbq', 7.6, 9.58, 0, 0],  ['sofa2', .55, 10.5, 2, 6], ['coffeetable', 1.7, 10.5, 2, 4], ['armchair', 2.9, 10.5, 6, 6], ['dining4', 6.3, 11.2, 0, 4], ['chairshell', 5.25, 11.2, 2, 1], ['chairshell', 7.35, 11.2, 6, 1],   ['monstera', .48, 9.42, 0, 3],
  ],
  // Botanical cottage: fern green, cream, terracotta and old wood; the garden walks into the house.
  jardim: [
    // kitchen
    ['kcounter', .62, .46, 0, 3], ['kcounter', 1.62, .46, 0, 3], ['ksink', 2.62, .46, 0, 3], ['stove', 3.5, .47, 0, 0], ['kcounter', 4.38, .46, 0, 3], ['kcabinet', 4.38, .08, 0, 3], ['kcabinet', .62, .08, 0, 3], ['kcounter', .44, 1.31, 2, 3], ['kcounter', .44, 2.31, 2, 3], ['fridgeretro', .5, 3.3, 2, 2], ['coffeemaker', .5, .42, 0, 2], ['toaster', .46, 1.3, 2, 0],  ['kisland', 2.9, 2.15, 0, 3], ['barstool', 2.5, 2.9, 4, 0], ['barstool', 3.3, 2.9, 4, 0], ['plantsmall', 2.6, 2.1, 0, 0],
    // bathroom
    ['clawtub', 6.95, .58, 0], ['basin', 5.36, .6, 2, 0], ['mirrorwall', 5.08, .6, 2, 2], ['toilet', 5.46, 1.7, 2],  ['monstera', 7.55, 2, 0, 1],
    // living
    ['rugpersian', 1.75, 6.25, 2, 2], ['sideboard', .34, 6.25, 2, 0], ['tvsmall', .34, 6.25, 2], ['coffeetable', 1.7, 6.2, 2, 0], ['books', 1.7, 6.2, 1], ['sofa3', 3.1, 6.2, 6, 5], ['wingchair', 1.1, 7.75, 3, 2], ['lampfloor', .42, 4.55, 0, 5], ['framebig', .08, 4.77, 2, 0], ['framesmall', .08, 7.7, 2, 0],
    ['dining4', 5.7, 5.55, 0, 0], ['chairwood', 5.35, 4.82, 0, 0], ['chairwood', 6.05, 4.82, 0, 0], ['chairwood', 5.35, 6.28, 4, 0], ['chairwood', 6.05, 6.28, 4, 0], ['plantsmall', 5.7, 5.55, 0, 1], ['lampbamboo', 5.7, 5.55], ['bookshelf', 5.28, 3.2, 2, 0], ['ficus', 7.5, 8, 0, 0], ['doormat', 6, 7.9, 0, 3], ['framesmall', 7.5, 2.58, 0, 0],
    // bedroom
    ['rugrect', 10.5, 2.5, 0, 2], ['bedrustic', 10.5, 1.2, 0, 2], ['nightstand', 9.25, .34, 0, 0], ['nightstand', 11.75, .34, 0, 0], ['lampdesk', 9.25, .34, 0, 5], ['lampdesk', 11.75, .34, 0, 5], ['wardrobe', 8.42, 1.45, 2, 0], ['monstera', 12.5, .6, 0, 0], ['desk', 12.55, 2.6, 6, 0], ['laptop', 12.55, 2.6, 6], ['chairrattan', 11.95, 2.6, 2, 0],  ['framesmall', 9.3, .08, 0, 0],
    // winter garden
    ['ruground', 10.5, 6.3, 0, 2], ['coffeetable', 10.5, 6.5, 0, 0], ['fireplace', 10.5, 4.93, 0], ['greenwall', 8.95, 4.58, 0],  ['aquarium', 12.1, 4.92, 0], ['sofa2', 10.5, 7.8, 4, 5], ['monstera', 8.55, 7.95, 0, 1], ['monstera', 12.45, 7.95, 0, 0],
    // garden
    ['stonepath', 6, 9.15], ['stonepath', 6, 10.25], ['stonepath', 6, 11.35], ['stonepath', 6, 12.45], ['stonepath', 6, 13.55], ['flowerbed', 1.9, 9.05, 0, 0],   ['flowerbed', 10.5, 9.05, 0, 2], ['pond', 11.6, 12.3, 0],  ['gardenbench', 11.6, 10.6, 0, 0], ['swing', 8.9, 11.6, 1, 2], ['firepit', 2.8, 12, 0], ['gardenbench', 1.2, 12, 2, 0],  ['rocks', .9, 14.2, 1],  ['gardenlamp', 5, 10.8], ['gardenlamp', 7, 13], ['gnome', 4.9, 13.9, 1, 0],
    ['pergola', 16.2, 11, 0, 0], ['dininground', 16.2, 11, 0, 0], ['bistrochair', 15.25, 11, 2, 2], ['bistrochair', 17.15, 11, 6, 2], ['bistrochair', 16.2, 10.1, 0, 2],
    // orchard
    ['treefruit', 15, 1.3], ['treefruit', 17.6, 1.3],   ['vegbed', 15.1, 7.2, 0], ['vegbed', 17.3, 7.2, 0],
  ],
  // White and azure with coral accents: a bright pool house.
  piscina: [
    // kitchen
    ['kcounter', .62, .46, 0, 0], ['ksink', 1.72, .46, 0, 0], ['kcounter', 2.72, .46, 0, 0], ['stove', 3.62, .47, 0, 0], ['kcabinet', 3.75, .08, 0, 0], ['kcabinet', .72, .08, 0, 0], ['kcounter', .44, 1.31, 2, 0], ['kcounter', .44, 2.31, 2, 0], ['fridge', .5, 3.28, 2, 0], ['coffeemaker', .46, .42, 1, 0], ['toaster', .46, 1.4, 2, 1], ['plantsmall', .46, 2.3, 0, 2], ['kisland', 2.75, 2.1, 0, 0], ['barstool', 2.15, 2.85, 4, 1], ['barstool', 2.75, 2.85, 4, 1], ['barstool', 3.35, 2.85, 4, 1], ['fruitbowl', 2.3, 2.05], ['lampind', 2.75, 2.1, 0, 0],
    // bathroom and passage
    ['basin', 4.86, .75, 2, 0], ['mirrorwall', 4.58, .75, 2, 2], ['toilet', 4.96, 1.85, 2], ['shower', 6.4, .6, 0],  ['framebig', 4.58, 3.75, 2, 1],
    // suite
    ['rugrect', 9.3, 2.5, 0, 1], ['beddouble', 9.3, 1.17, 0, 1], ['nightstand', 8.12, .34, 0, 3], ['nightstand', 10.48, .34, 0, 3], ['lampdesk', 8.12, .34, 0, 5], ['lampdesk', 10.48, .34, 0, 5], ['wardrobe', 7.42, 1.45, 2, 3], ['desk', 11.1, 2.5, 6, 3], ['laptop', 11.1, 2.5, 6], ['chairshell', 10.5, 2.5, 2, 1], ['monstera', 11.08, .5, 0, 2], ['armchair', 10.7, 3.75, 5, 0],
    // living
    ['rugrect', 9, 6.4, 0, 1], ['tvstand', 9, 4.85, 0, 3], ['tvwall', 9, 4.58, 0], ['speaker', 7.9, 4.85, 0], ['speaker', 10.1, 4.85, 0], ['coffeetable', 9, 6.3, 0, 3], ['books', 9, 6.3, 1], ['sofal', 9, 7.75, 4, 0], ['armchair', 7.05, 6.3, 2, 1], ['lamparc', 7, 7.6, 0], ['monstera', 11.1, 8.55, 0, 2],
    // dining
    ['dining6', 1.9, 6.75, 0, 3], ['chairshell', 1.2, 6, 0, 1], ['chairshell', 1.9, 6, 0, 1], ['chairshell', 2.6, 6, 0, 1], ['chairshell', 1.2, 7.5, 4, 1], ['chairshell', 1.9, 7.5, 4, 1], ['chairshell', 2.6, 7.5, 4, 1], ['vaseflower', 1.9, 6.75, 0, 0], ['lamppend', 1.5, 6.75, 0, 1], ['lamppend', 2.3, 6.75, 0, 1], ['ficus', .5, 8.45, 0, 2], ['framesmall', .08, 5.25, 2, 3], ['doormat', 4, 8.3, 0, 1],
    // pool deck
    ['lounger', 12.1, 3.45, 0, 1], ['umbrella', 12, 4.75, 0, 1], ['lounger', 20.5, 2.5, 0, 0], ['towel', 15.8, 1.05, 2, 1], ['towel', 18, 1.05, 2, 0],  ['topiary', 20.55, 4.25, 0, 1], ['hottub', 12.8, 1.25],  ['bbq', 12.2, 8.5, 2, 1], ['dining4', 17.2, 7.9, 0, 3], ['chairshell', 16.15, 7.9, 2, 0], ['chairshell', 18.25, 7.9, 6, 0], ['chairshell', 17.2, 8.65, 4, 0], ['umbrella', 17.2, 7.15, 0, 1],  ['topiary', 20.55, 8.55, 0, 1], ['topiary', 20.55, .5, 0, 1],
    // garden
    ['stonepath', 4, 9.6], ['stonepath', 4, 10.75], ['stonepath', 4, 11.9], ['stonepath', 4, 13.05], ['stonepath', 4, 14.2], ['gardenlamp', 3.1, 10.2], ['gardenlamp', 4.9, 13.3], ['flowerbed', 1.5, 9.6, 0, 1], ['flowerbed', 6.6, 9.6, 0, 1], ['gardenbench', 1, 12.2, 2, 3], ['treepalm', 8.2, 13.6, 1], ['treepalm', 12.4, 13.8, 0], ['hammock', 10.3, 13.4, 0, 1], ['pingpong', 16, 12, 0, 1], ['treepalm', 19.8, 13.8, 2], ['gardenlamp', 13.2, 10.2], ['hedgebox', 9.9, 9.7, 0, 0],
  ],
  // Tropical: honey rattan, bamboo, turquoise and sunny yellow by the sea.
  praia: [
    // kitchen
    ['kcounter', 3.12, .46, 0, 4],  ['ksink', 4.13, .46, 0, 4], ['kcounter', 5.14, .46, 0, 4], ['stove', 6.03, .47, 0, 0], ['shelfwall', 6.2, .08, 0, 0], ['shelfwall', 3.25, .08, 0, 0], ['kcounter', 2.94, 1.31, 2, 4], ['fridgeretro', 3, 2.3, 2, 0], ['fruitbowl', 5.3, .4], ['plantsmall', 3.1, .42, 0, 1], ['blender', 2.94, 1.35, 2, 3], ['trash', 6.68, .4, 0, 0],
    // bathroom
    ['basin', 7.36, .8, 2, 0], ['mirrorwall', 7.08, .8, 2, 0], ['toilet', 7.46, 1.95, 2], ['shower', 8.85, .62, 0], ['towel', 8.4, 2.1, 2, 1], ['cactus', 9.2, 2.9, 0, 1],
    // suite
    ['rugrect', 11.75, 2.5, 0, 3], ['beddouble', 11.75, 1.17, 0, 3], ['nightstand', 10.57, .34, 0, 0], ['nightstand', 12.93, .34, 0, 0], ['lampdesk', 10.57, .34, 0, 3], ['lampdesk', 12.93, .34, 0, 3], ['wardrobe', 9.92, 1.75, 2, 0], ['surfwall', 9.58, 3.04, 2, 0], ['aquarium', 9.85, 4.45, 2, 0], ['desk', 13.6, 2.6, 6, 0], ['laptop', 13.6, 2.6, 6], ['chairrattan', 12.95, 2.6, 2, 0], ['monstera', 13.55, .5, 0, 0], ['chairrattan', 10.2, 7.45, 3, 1], ['sidetable', 10.9, 7.5, 0, 0], ['palmpot', 13.45, 7.4, 0, 0], ['lampbamboo', 11.75, 5.2], ['ruground', 11.75, 5.6, 0, 3],
    // living
    ['ruground', 6.9, 5.6, 0, 1], ['sideboard', 6.85, 3.83, 0, 0], ['tvsmall', 6.85, 3.83, 0], ['coffeetable', 6.9, 5.5, 0, 0], ['books', 6.9, 5.5, 1], ['sofa3', 6.9, 7, 4, 1], ['chairrattan', 8.5, 4.95, 7, 3], ['chairrattan', 3.15, 7.45, 3, 3], ['lampfloor', 2.95, 3.95, 0, 5], ['surfwall', 2.58, 7.4, 2, 1], ['framesmall', 3, 3.58, 0, 0], ['dining2', 4.5, 5.75, 0, 0], ['chairrattan', 3.74, 5.75, 2, 3], ['chairrattan', 5.26, 5.75, 6, 3], ['lampbamboo', 4.5, 5.75], ['monstera', 9.1, 7.5, 0, 0],
    // veranda
    ['dining6', 8.6, 9.5, 0, 0], ['chairwood', 7.9, 8.75, 0, 0], ['chairwood', 8.6, 8.75, 0, 0], ['chairwood', 9.3, 8.75, 0, 0], ['chairwood', 7.9, 10.25, 4, 0], ['chairwood', 8.6, 10.25, 4, 0], ['chairwood', 9.3, 10.25, 4, 0], ['plantsmall', 8.6, 9.5, 0, 1], ['hammock', 1.2, 3.2, 2, 3], ['palmpot', .6, .6, 0, 0], ['palmpot', .6, 10.4, 0, 0], ['barcounter', 15.6, 9.2, 0, 0], ['barstool', 15.1, 10, 4, 0], ['barstool', 16.1, 10, 4, 0], ['bbq', 19.3, 8.1, 6, 1],  ['lounger', 17.9, 7.1, 4, 1], ['lounger', 16, 7.1, 4, 1], ['umbrella', 16.95, 7.4, 0, 3], ['towel', 19.3, 3.5, 0, 0], ['lantern', 14.5, 7.6, 0, 1],
    // sand
    ['deck', 10, 12.1, 0, 0], ['deck', 10, 14.1, 0, 0], ['treepalm', 1.4, 14.6, 0], ['treepalm', 6.2, 15, 1], ['treepalm', 18.6, 14.8, 2], ['treepalm', 13, 15.1, 3], ['towel', 2.6, 12.9, 0, 0], ['umbrella', 3.35, 12.4, 0, 3], ['towel', 4.1, 12.9, 0, 1], ['firepit', 15.8, 13.4], ['barrel', 14.5, 13.4, 0, 0], ['crate', 17.1, 13.4, 1, 0], ['lantern', 8.6, 14.5, 0, 0], ['rocks', 7.6, 12.2, 1],
  ],
  // Night skyline: charcoal and black marble, emerald velvet, gold lamps.
  cobertura: [
    // living
    ['rugpersian', 2.3, 4, 2, 2], ['tvcinema', .36, 4, 2], ['coffeeglass', 2.1, 4, 2, 0], ['books', 2.1, 4, 1], ['sofal', 3.7, 4, 6, 2], ['lamparc', 3.4, 2.4, 0], ['monstera', .5, 2.35, 0, 3],  ['grandpiano', 1.5, 6.7, 2, 0], ['frameset', 3.35, .08, 0, 4], ['armchair', 6.3, 6.5, 1, 5], ['armchair', 7.9, 6.5, 7, 5], ['sidetable', 7.1, 6.1, 0, 4], ['plantsmall', 7.1, 6.1, 0, 3], ['rugrect', 7.1, 6.95, 0, 6], ['statue', 1.7, .42, 0, 0], ['columnclassic', .5, .5, 0, 0],
    ['diningmarble', 7.1, 1.95, 0, 0], ['chairfine', 6.4, 1.1, 0, 1], ['chairfine', 7.1, 1.1, 0, 1], ['chairfine', 7.8, 1.1, 0, 1], ['chairfine', 6.4, 2.8, 4, 1], ['chairfine', 7.1, 2.8, 4, 1], ['chairfine', 7.8, 2.8, 4, 1], ['candles', 7.1, 1.95], ['chandelier', 7.1, 1.95], ['homebar', 8.5, 4.35, 4, 0], ['framebig', 6.67, .08, 0, 0],
    // kitchen
    ['kcounter', 10.6, .46, 0, 4], ['kcounter', 11.61, .46, 0, 4], ['ksink', 12.62, .46, 0, 4], ['stove', 13.51, .47, 0, 1],  ['fridge', 14.42, .49, 0, 1], ['kcabinet', 10.72, .08, 0, 4], ['kisland', 12.5, 2.35, 0, 4], ['barstool', 11.9, 3.1, 4, 1], ['barstool', 12.5, 3.1, 4, 1], ['barstool', 13.1, 3.1, 4, 1], ['lampind', 12.1, 2.35, 0, 0], ['lampind', 12.9, 2.35, 0, 0], ['coffeemaker', 10.6, .42, 0, 1], ['plantsmall', 12.9, 2.3, 0, 3],
    // office
    ['bookshelf', 10.65, 4.29, 0, 4], ['bookshelf', 11.67, 4.29, 0, 4], ['artmodern', 13.5, 4.08, 0, 0], ['deskexec', 13.3, 5.75, 4, 1], ['laptop', 13.3, 5.75, 4], ['lampdesk', 12.6, 5.75, 4, 2], ['chairboss', 13.3, 4.85, 0, 1], ['globe', 10.5, 7.45, 0], ['monstera', 14.5, 7.5, 0, 3], ['framesmall', 10.08, 7.3, 2, 4],
    // bathroom
    ['clawtub', 16.35, .58, 0, 0], ['basin', 15.36, 1.55, 2, 4], ['mirrorwall', 15.08, 1.55, 2, 1], ['toilet', 15.46, 2.7, 2], ['shower', 17.9, .6, 0],  ['monstera', 18, 3, 0, 1],
    // suite
    ['bedking', 17.05, 4.8, 0, 3], ['nightstand', 15.65, 3.85, 0, 4], ['nightstand', 18.45, 3.85, 0, 4], ['lampdesk', 15.65, 3.85, 0, 2], ['lampdesk', 18.45, 3.85, 0, 2], ['rugrect', 17.05, 6.3, 0, 6], ['dresser', 20.25, .38, 0, 4], ['radio', 20.25, .38, 0, 1], ['wardrobe', 21.6, 2.1, 6, 4],  ['mirrorfloor', 18.95, 2.9, 2, 0], ['wingchair', 21.35, 5.3, 6, 2], ['lampfloor', 21.6, 6.3, 0, 5], ['monstera', 21.5, .5, 0, 3],
    // private lobby
    ['rugpersian', 19.5, 11.5, 2, 2], ['lamppend', 19.5, 11.5, 0, 5], ['sideboard', 17.34, 9.25, 2, 4],  ['candles', 17.34, 9.25, 2], ['sculpture', 21.4, 8.7, 0, 0], ['monstera', 17.5, 14.5, 0, 3], ['monstera', 21.5, 14.5, 0, 3], ['sconce', 17.9, 8.08, 0], ['sofa2', 21.45, 11.5, 6, 6],
    // roof terrace
    ['lounger', 9.2, 10.65, 6, 0], ['lounger', 9.2, 12, 6, 0], ['umbrella', 9.6, 11.33, 0, 4], ['hottub', 9.8, 13.6], ['barcounter', 10.85, 8.75, 0, 4], ['barstool', 10.4, 9.5, 4, 1], ['barstool', 11.3, 9.5, 4, 1], ['bbq', 14.25, 8.6, 0, 0], ['sofa3', 14, 13.9, 4, 6], ['sofa2', 12.1, 12.3, 2, 6], ['armchair', 15.75, 12.3, 6, 2], ['firepit', 14, 12.3],  ['topiary', .5, 8.6, 0, 3], ['topiary', .5, 14.5, 0, 3], ['topiary', 16.5, 14.5, 0, 3], ['topiary', 11.3, 14.5, 0, 3], ['lantern', 1.1, 12, 0, 1],
  ],
  // Modern noir gallery: white marble, black lacquer, wine red and gold.
  luxo: [
    // living
    ['rugpersian', 11, 7.7, 0, 0], ['tvcinema', 11, 5.36, 0], ['coffeeglass', 11, 7.4, 0, 0], ['books', 11, 7.4, 1], ['chester', 11, 8.9, 4, 1], ['wingchair', 9.15, 7.4, 2, 5], ['wingchair', 12.85, 7.4, 6, 5], ['chandelier', 11, 7.4], ['artmodern', 6.08, 6.15, 2, 0], ['armchair', 6.7, 10.3, 3, 0], ['lampfloor', 7.75, 10.65, 0, 5], ['sidetable', 6.65, 9.35, 0, 4], ['plantsmall', 6.65, 9.35, 0, 3], ['sculpture', 15.4, 7.5, 0, 0],  ['monstera', 13.2, 10.5, 0, 3], ['doormat', 9.55, 10.4, 0, 1],
    // dining
    ['diningmarble', 2.9, 2.6, 0, 0], ['chairfine', 2.2, 1.75, 0, 2], ['chairfine', 2.9, 1.75, 0, 2], ['chairfine', 3.6, 1.75, 0, 2], ['chairfine', 2.2, 3.45, 4, 2], ['chairfine', 2.9, 3.45, 4, 2], ['chairfine', 3.6, 3.45, 4, 2], ['lamppend', 2.4, 2.6, 0, 0], ['lamppend', 3.4, 2.6, 0, 0], ['candles', 2.9, 2.6], ['artmodern', 1.15, .08, 0, 0], ['winecellar', 4.85, .41, 0, 0], ['monstera', .5, 4.5, 0, 3], ['goldstatue', .55, .55, 0, 0],
    // kitchen
    ['kcounter', 6.6, .46, 0, 0], ['kcounter', 7.61, .46, 0, 0], ['ksink', 8.62, .46, 0, 0], ['stove', 9.52, .47, 0, 1], ['fridge', 10.42, .49, 0, 1], ['kcounter', 6.44, 1.29, 2, 0], ['coffeemaker', 6.5, .42, 1, 1], ['kcabinet', 6.72, .08, 0, 0], ['kisland', 8.6, 2.45, 0, 2], ['barstool', 8, 3.2, 4, 1], ['barstool', 8.6, 3.2, 4, 1], ['barstool', 9.2, 3.2, 4, 1], ['lampind', 8.2, 2.45, 0, 0], ['lampind', 9, 2.45, 0, 0],  ['plantsmall', 6.46, 1.5, 0, 3],
    // cinema
    ['tvcinema', 13.5, .36, 0], ['sofa3', 13.5, 2.9, 4, 0], ['armchair', 11.75, 2.2, 3, 0],  ['rugrect', 13.5, 1.75, 0, 0], ['sconce', 11.8, .08, 0], ['sconce', 15.2, .08, 0], ['snackrack', 11.34, 4.2, 2], ['arcade', 15.45, 4.3, 6, 0], ['neon', 11.08, 1.4, 2, 1],
    // master suite
    ['bedking', 19, 1.25, 0, 2], ['nightstand', 17.6, .34, 0, 4], ['nightstand', 20.4, .34, 0, 4], ['lampdesk', 17.6, .34, 0, 5], ['lampdesk', 20.4, .34, 0, 5], ['rugrect', 19, 2.8, 0, 0], ['dresser', 16.35, 1.1, 2, 4], ['tvsmall', 16.35, 1.1, 2], ['aquawall', 16.42, 3.35, 2], ['wingchair', 21.4, 3.5, 6, 5], ['sidetable', 21.6, 4.4, 0, 4], ['lamppend', 21.5, 4.4, 0, 0], ['monstera', 21.5, 7, 0, 3],
    // bathroom
    ['basin', 22.75, .36, 0, 4], ['mirrorwall', 22.75, .08, 0, 1], ['clawtub', 24.6, .58, 0], ['shower', 25.4, 3.35, 6], ['toilet', 22.46, 3.45, 2], ['monstera', 25.55, 1.7, 0, 3],
    // closet
    ['wardrobemirror', 23.2, 4.43, 0, 4], ['wardrobe', 24.95, 4.42, 0, 4], ['dresser', 25.7, 5.9, 6, 4], ['rugrect', 24.1, 6.1, 0, 0], ['puff', 24.1, 6.1, 0, 0], ['mirrorfloor', 22.6, 6.95, 2, 1],
    // motor lounge
    ['locker', .7, 5.35, 0, 1], ['locker', 1.85, 5.35, 0, 1], ['sideboard', 3.5, 5.4, 0, 4], ['radio', 3.5, 5.4, 0, 1], ['neon', 3.5, 5.08, 0, 0], ['barrel', 5.4, 5.5, 0, 1], ['barrel', .5, 9.5, 0, 2], ['rugstripe', 2.4, 7.9, 2, 1], ['sofa2', .6, 7.9, 2, 6], ['coffeetable', 2, 7.9, 2, 4], ['armchair', 3.4, 7.9, 6, 0], ['books', 2, 7.9, 1], ['extinguisher', .08, 10.5, 2], ['tvwall', .08, 6.15, 2],
    // pool terrace
    ['topiary', 22.4, 7.95, 0, 3], ['topiary', 25.5, 7.95, 0, 3], ['loungerlux', 18.2, 14.7, 4, 2], ['lounger', 20.4, 14.7, 4, 0], ['umbrella', 21.35, 14.9, 0, 0], ['lounger', 22.3, 14.7, 4, 0], ['hottub', 24.9, 16.9], ['dining4', 20.4, 17.05, 0, 4],    ['chairshell', 21.45, 17.05, 6, 1], ['chairshell', 19.35, 17.05, 2, 1], ['candles', 20.4, 17.05], ['bbq', 16.9, 17.3, 2, 0], ['topiary', 16.5, 7.95, 0, 3],   ['topiary', 25.5, 13.6, 0, 3],
    // front garden
    ['classiccar', 3, 14.2, 0, 2], ['stonepath', 9.5, 11.7], ['stonepath', 9.5, 12.9], ['stonepath', 9.5, 14.1], ['stonepath', 9.5, 15.3], ['stonepath', 9.5, 16.5], ['fountain', 12.9, 14.9], ['hedgebox', 5.9, 11.6, 0, 0],  ['hedgebox', 13.4, 11.6, 0, 0], ['topiary', 7.8, 11.6, 0, 3], ['topiary', 11, 12.7, 0, 3], ['gardenlamp', 8.5, 13.5], ['gardenlamp', 10.5, 16],   ['treepalm', 7, 17, 0], ['treepalm', 15, 17, 1], ['gardenbench', 15.3, 13.6, 6, 4],
  ],
  // Old money palace: gold, burgundy and navy over marble, with a royal garden.
  mansao: [
    // great hall
     ['rugpersian', 16, 10.9, 2, 0], ['rugpersian', 16, 2.9, 2, 0], ['throne', 16, .8, 0, 0], ['column', 13.9, 4.4, 0, 0], ['column', 18.1, 4.4, 0, 0], ['goldstatue', 14.35, .6, 0, 0], ['goldstatue', 17.65, .6, 0, 0],    ['chandelier', 16, 7.5], ['artmodern', 11.08, 1.15, 2, 0], ['fireplace', 11.36, 7.6, 2], ['chester', 14.1, 7.6, 6, 0], ['coffeeglass', 12.75, 7.6, 2, 0], ['books', 12.75, 7.6, 1], ['armchair', 12.7, 6.1, 0, 5], ['rugrect', 12.8, 7.6, 2, 0], ['grandpiano', 18.9, 6.9, 0, 0], ['clocktall', 11.3, 5.2, 2, 1], ['framebig', 11.08, 11.8, 2, 2], ['monstera', 20.4, .6, 0, 1],  ['topiary', 13.8, 12.5, 0, 1], ['topiary', 18.2, 12.5, 0, 1], ['sideboard', 11.35, 11.8, 2, 1], ['candles', 11.35, 11.8, 2],
    // library
    ['bookshelf', .65, .29, 0, 1], ['bookshelf', 1.67, .29, 0, 1], ['bookshelf', 4.33, .29, 0, 1], ['bookshelf', 5.35, .29, 0, 1],  ['rugpersian', 3, 3.6, 0, 2], ['deskexec', 3, 2.6, 4, 0], ['chairboss', 3, 1.65, 0, 0], ['lampdesk', 2.3, 2.6, 4, 2], ['books', 3.5, 2.6, 5],  ['wingchair', 1.5, 4.9, 2, 2], ['wingchair', 4.4, 4.9, 6, 2],  ['framesmall', .08, 6.1, 2, 1], ['monstera', 5.5, 5.9, 0, 0],
    // dining room
     ['diningmarble', 8.5, 3.25, 0, 0], ['chairfine', 7.8, 2.4, 0, 2], ['chairfine', 8.5, 2.4, 0, 2], ['chairfine', 9.2, 2.4, 0, 2], ['chairfine', 7.8, 4.1, 4, 2], ['chairfine', 8.5, 4.1, 4, 2], ['chairfine', 9.2, 4.1, 4, 2], ['candles', 8.5, 3.25],  ['chandelier', 8.5, 3.25], ['sideboard', 10.05, .33, 0, 1], ['plantsmall', 10.05, .33, 0, 1], ['topiary', 6.6, .6, 0, 1], ['framebig', 6.08, 1.6, 2, 2], ['framebig', 6.08, 5.25, 2, 2],
    // kitchen
    ['kcounter', 6.44, 7.15, 2, 0], ['ksink', 6.44, 8.2, 2, 0], ['kcabinet', 6.08, 7.2, 2, 0], ['stove', 6.45, 11.4, 2, 1], ['kcabinet', 6.08, 12.3, 2, 0], ['kcounter', 6.44, 12.36, 2, 0], ['fridgeside', 10.2, 7, 0, 0], ['kisland', 8.5, 11.35, 2, 0], ['barstool', 9.25, 10.75, 6, 0], ['barstool', 9.25, 11.35, 6, 0], ['barstool', 9.25, 11.95, 6, 0],  ['lampind', 8.5, 11.35, 0, 0],  ['coffeemaker', 6.46, 7.1, 2, 0], ['plantsmall', 6.44, 12.5, 0, 1], ['monstera', 10.5, 12.5, 0, 1],
    // games room
    ['pooltable', 3, 9.9, 0, 0],  ['lampind', 3, 9.9, 0, 1], ['arcade', .55, 7.4, 2, 1],  ['dartboard', 1.7, 6.58, 0], ['neon', 4.9, 6.58, 0, 0], ['armchair', 5.2, 7.5, 7, 1], ['homebar', 2, 12.55, 4, 0], ['barstool', 1.5, 11.8, 0, 1], ['barstool', 2.5, 11.8, 0, 1], ['armchair', 5.3, 12.3, 5, 1],
    // royal suite
    ['rugrect', 24, 2.8, 0, 0], ['bedking', 24, 1.25, 0, 2], ['nightstand', 22.6, .34, 0, 1], ['nightstand', 25.4, .34, 0, 1], ['lampdesk', 22.6, .34, 0, 5], ['lampdesk', 25.4, .34, 0, 5], ['lamppend', 24, 4.2, 0, 5], ['wardrobemirror', 22.3, 6.1, 4, 1], ['dresser', 21.35, 1.5, 2, 1], ['mirrorwall', 21.08, 1.5, 2, 2], ['sofa2', 24.6, 5.9, 4, 5], ['framebig', 21.08, 5.3, 2, 2], ['monstera', 26.5, .6, 0, 1],
    // spa
    ['clawtub', 28.15, .58, 0], ['basin', 29.6, .36, 0, 1], ['mirrorwall', 29.6, .08, 0, 0], ['basin', 30.5, .36, 0, 1], ['mirrorwall', 30.5, .08, 0, 0], ['shower', 31.4, .6, 0], ['toilet', 27.46, 1.8, 2], ['hottub', 30.7, 5], ['greenwall', 27.08, 5.2, 2], ['yogamat', 28.5, 5.3, 0, 1], ['treadmill', 31.4, 2.6, 0],  ['monstera', 27.6, 6, 0, 1],
    // study
    ['trophycase', 21.95, 6.9, 0, 0],  ['artmodern', 23.7, 6.58, 0, 0], ['deskexec', 23.6, 8.6, 4, 1], ['chairboss', 23.6, 7.65, 0, 1], ['laptop', 23.6, 8.6, 4], ['lampdesk', 24.3, 8.6, 4, 2], ['meeting', 23.5, 11.6, 0, 0], ['chairshell', 22.9, 10.7, 0, 1], ['chairshell', 24.1, 10.7, 0, 1], ['whiteboard', 21.08, 11.7, 2], ['chairshell', 22.9, 12.5, 4, 1], ['chairshell', 24.1, 12.5, 4, 1], ['monstera', 21.5, 12.5, 0, 1],
    // guest suite
    ['rugrect', 29.5, 9, 0, 1], ['bedrustic', 29.5, 7.75, 0, 1], ['nightstand', 28.25, 6.92, 0, 1], ['nightstand', 30.75, 6.92, 0, 1], ['lampdesk', 28.25, 6.92, 0, 5], ['lampdesk', 30.75, 6.92, 0, 5], ['wardrobe', 26.42, 7.5, 2, 1], ['desk', 31.5, 10.2, 6, 1], ['tvsmall', 31.5, 10.2, 6], ['armchair', 29.3, 11.9, 3, 2], ['sidetable', 30.2, 12.2, 0, 1], ['framesmall', 26.08, 11.6, 2, 1], ['monstera', 26.5, 12.4, 0, 1],
    // royal garden
    ['stonepath', 16, 13.8], ['stonepath', 16, 14.9], ['fountain', 16, 17.4], ['stonepath', 16, 19.9], ['stonepath', 16, 21], ['topiary', 13.9, 13.6, 0, 1], ['topiary', 18.1, 13.6, 0, 1],    ['gardenlamp', 14.5, 20.5], ['gardenlamp', 17.5, 20.5],  ['classiccar', 3.2, 17.6, 2, 2], ['flowerbed', 1.4, 13.6, 0, 0],    ['pergola', 9.4, 18, 0, 3], ['dininground', 9.4, 18, 0, 0], ['bistrochair', 8.5, 18, 2, 1], ['bistrochair', 10.3, 18, 6, 1],  ['bbq', 11.6, 14, 0, 0], ['loungerlux', 30.6, 17, 6, 0],  ['lounger', 19.8, 17.4, 2, 1], ['lounger', 19.8, 19, 2, 1], ['umbrella', 19.4, 18.2, 0, 4], ['treepalm', 20, 14.6, 0], ['treepalm', 31, 14.8, 1],  ['treefruit', 1.6, 20.4], ['gardenbench', 6, 20.9, 4, 3],
  ],
};
