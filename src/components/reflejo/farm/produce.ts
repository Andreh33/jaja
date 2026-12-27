// One packet fills a bed. The owner chooses the variety when sowing.
export const vegetables=['carrot','lettuce','tomato','pumpkin'] as const;
export type Vegetable=typeof vegetables[number];
export const vegetablesInfo={
  carrot:{name:'Zanahoria',plural:'zanahorias',minutes:12,unit:15,color:'#ec974d'},
  lettuce:{name:'Lechuga',plural:'lechugas',minutes:6,unit:9,color:'#a6ca66'},
  tomato:{name:'Tomate',plural:'tomates',minutes:16,unit:21,color:'#ef7763'},
  pumpkin:{name:'Calabaza',plural:'calabazas',minutes:24,unit:32,color:'#f0b547'},
} as const;
export type Produce=Partial<Record<Exclude<Vegetable,'carrot'>,number>>;
export const quantity=(farm:{carrots:number;produce?:Produce},variety:Vegetable)=>
  variety==='carrot'?farm.carrots:farm.produce?.[variety]??0;
export const growTime=(variety:Vegetable='carrot')=>vegetablesInfo[variety].minutes*60000;
export const isVegetable=(v:unknown):v is Vegetable=>vegetables.some(name=>name===v);

export const extensionPrices={pool:3250,camp:1150};
export type Extension=keyof typeof extensionPrices;
export type Leisure={pool:boolean;camp:boolean;lit:boolean;picnicUntil:number};
export function validLeisure(v:Leisure){
  return !!v&&Object.keys(v).length===4&&typeof v.pool==='boolean'&&typeof v.camp==='boolean'
    &&typeof v.lit==='boolean'&&Number.isSafeInteger(v.picnicUntil)&&v.picnicUntil>=0
    &&(v.camp||(!v.lit&&!v.picnicUntil));
}
