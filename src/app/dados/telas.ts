import { Perfil } from './contratos';
import { NomeIcone } from '../icones/contornos';

export const GRUPOS = {
  worker: {
    'Trilha e agenda': [['trilha','Tela inicial'],['roteiro','Roteiro de cuidado',1],['agenda','Agenda'],['remarcar','Remarcar atendimento'],['falta','Avisar falta'],['cobertura','Cobertura de turno',2],['validados','Atendimentos validados'],['apoio','Apoio à enfermagem'],['whatsapp','Saúde Acolhe']],
    'Minha Saúde': [['saude','Menu de Minha Saúde'],['habito','Hábito do plano'],['descanso','Descanso e histórico'],['medidas','Medidas e orientações'],['biblioteca','Biblioteca de Saúde'],['licao','Lição da biblioteca'],['cartoes','Flashcards · Cartão do dia',2],['quiz','Miniquestionário'],['resultado','Resultado']],
    'Conquistas': [['conquistas','Menu de Conquistas'],['selos','Selos'],['carteira','Carteira e extrato'],['catalogo','Catálogo'],['premio','Detalhe do prêmio'],['meus-resgates','Meus resgates'],['primeiro','Primeiro resgate',1],['figurinha','Figurinha do Pitaco']],
    'Perfil e notificações': [['perfil','Perfil e acessibilidade'],['avisos','Notificações do app',1],['celular','Notificações do celular',1]]
  },
  aps: {
    'Acolhimento e agenda': [['aps-fila','Fila de acolhimento'],['aps-pedido','Detalhe do pedido'],['aps-agenda','Agenda de retornos'],['aps-vagas','Vagas liberadas'],['aps-qr','Validação por QR']],
    'Roteiros': [['aps-planos','Aprovar roteiro'],['aps-editor','Montar roteiro modular',1]]
  },
  lead: {
    'Cobertura de turno': [['l-cal','Calendário de liberações'],['l-pedido','Pedido de cobertura',2],['l-avisos','Notificações',1]],
    'Equipe': [['l-pitaco','Pitaco do setor e destaque',1]]
  },
  rh: {
    'Unidade': [['rh-indicadores','Indicadores da unidade'],['rh-janelas','Janelas de cobertura']],
    'Benefícios': [['rh-premios','Prêmios'],['rh-editar','Cadastro e edição de prêmio'],['rh-folgas','Limites de folgas'],['rh-resgates','Pedidos de resgate'],['rh-pedido','Detalhe do resgate']]
  }
};

export const SECOES: Readonly<Record<string, readonly string[]>> = {
  trilha:['roteiro','whatsapp'], agenda:['remarcar','falta','cobertura','validados','apoio'],
  saude:['habito','descanso','medidas','biblioteca','licao','cartoes','quiz','resultado'],
  conquistas:['selos','carteira','catalogo','premio','meus-resgates','primeiro','figurinha'],
  'aps-fila':['aps-pedido'], 'aps-agenda':['aps-vagas'], 'aps-planos':['aps-editor'],
  'l-cal':['l-pedido'], 'rh-premios':['rh-editar'], 'rh-resgates':['rh-pedido']
};

export { AREAS } from '../../../compartilhado/areas.mjs';

export const PERFIS = [
  { id: 'worker', nome: 'Funcionário', inicial: 'trilha' },
  { id: 'aps', nome: 'Equipe da APS', inicial: 'aps-fila' },
  { id: 'lead', nome: 'Liderança', inicial: 'l-cal' },
  { id: 'rh', nome: 'Empresa e RH', inicial: 'rh-indicadores' },
] as const;

interface Guia { tela: string; nome: string; icone?: NomeIcone }

export const GUIAS: Record<Perfil, readonly Guia[]> = {
  worker: [
    { tela: 'trilha', nome: 'Trilha', icone: 'rota' },
    { tela: 'agenda', nome: 'Agenda', icone: 'calendario' },
    { tela: 'saude', nome: 'Minha Saúde', icone: 'saude' },
    { tela: 'conquistas', nome: 'Conquistas', icone: 'trofeu' },
  ],
  aps: [
    { tela: 'aps-fila', nome: 'Acolhimento' },
    { tela: 'aps-agenda', nome: 'Agenda' },
    { tela: 'aps-planos', nome: 'Roteiros' },
    { tela: 'aps-qr', nome: 'Validar QR' },
  ],
  lead: [
    { tela: 'l-cal', nome: 'Calendário' },
    { tela: 'l-pitaco', nome: 'Pitaco do setor' },
    { tela: 'l-avisos', nome: 'Notificações' },
  ],
  rh: [
    { tela: 'rh-indicadores', nome: 'Indicadores' },
    { tela: 'rh-janelas', nome: 'Cobertura' },
    { tela: 'rh-premios', nome: 'Prêmios' },
    { tela: 'rh-folgas', nome: 'Folgas' },
    { tela: 'rh-resgates', nome: 'Resgates' },
  ],
};

export const TELAS = PERFIS.flatMap(({ id }) =>
  Object.values(GRUPOS[id]).flat().map(([tela, nome]) => ({ perfil: id, tela: String(tela), nome: String(nome) })),
);
