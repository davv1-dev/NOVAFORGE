export function criarDemonstracao() {
  return {
  version:1, slot:0, visit:'scheduled', shared:true, coverage:'none', window:'', released:[], changes:[],
  support:'none', topic:'', plan:'lombar', modular:null, habit:'Alongar 2 min no DDS',
  habitDone:false, restEntries:{}, restNoticeDay:'', cardReview:null, cardNoticeDay:'', answers:null, largeText:false, contrast:false,
  ledger:[['Pontuação de demonstração',160],['Reserva de kit bem-estar',-45]],
  read:{ worker:[],lead:[] }, quotas:{ 'Produção':3,'Logística':2,'Manutenção':2,'Administrativo':1 },
  rewards:[
    { id:1,name:'Folga de um dia',category:'Folgas',price:90,quantity:3 },
    { id:2,name:'Kit bem-estar',category:'Produtos',price:45,quantity:5 },
    { id:3,name:'Passeio regional',category:'Viagens',price:130,quantity:2 },
    { id:4,name:'Figurinha digital do Pitaco',category:'Digitais',price:20,quantity:10 },
    { id:5,name:'Selo Cuidado em Dia',category:'Digitais',price:25,quantity:10 }
  ],
  requests:[{ id:1, key:2, name:'Kit bem-estar', category:'Produtos', price:45, status:'pending' }]
  };
}
