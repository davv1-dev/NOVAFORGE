export type Perfil = 'worker' | 'aps' | 'lead' | 'rh';
export type Disposicao = 'happy' | 'calm' | 'tired';
export type RoteiroBase = 'lombar' | 'pressao';
export type SituacaoConsulta = 'scheduled' | 'confirmed' | 'absent' | 'validated';
export type SituacaoCobertura = 'none' | 'pending' | 'approved';
export type SituacaoResgate = 'pending' | 'approved' | 'refused';
export type Categoria = 'Folgas' | 'Produtos' | 'Viagens' | 'Digitais';
export type Setor = 'Produção' | 'Logística' | 'Manutenção' | 'Administrativo';
export type Preferencia = 'shared' | 'largeText' | 'contrast';

export interface Etapa { type: string; name: string; deadline: string }
export interface Roteiro { objective: string; steps: Etapa[] }
export interface Premio { id: number; name: string; category: Categoria; price: number; quantity: number; available?: number }
export interface Resgate { id: number; key: number; name: string; category: Categoria; price: number; status: SituacaoResgate }
export interface Aviso { id: string; titulo: string; descricao: string; tela: string }
export interface Marcadores {
  slot: number; visit: SituacaoConsulta; shared: boolean; coverage: SituacaoCobertura; window: string;
  released: { when: string; reason: string }[];
  changes: { id: string; kind: 'request' | 'change' | 'cancel'; window: string }[];
  agendaLideranca?: { dia: string; janela: string; situacao: SituacaoCobertura | 'compartilhado'; solicitacao: boolean } | null;
  support: 'none' | 'waiting' | 'active'; topic: string; plan: RoteiroBase; modular: Roteiro | null;
  habit: string; habitDone: boolean; restEntries: Partial<Record<string, { mood: Disposicao; credited: boolean }>>;
  restNoticeDay: string; cardReview: { day: string; plan: RoteiroBase; title: string } | null;
  cardNoticeDay: string; answers: number[] | null; largeText: boolean; contrast: boolean;
  dia?: string; balance: number; ledger: [string, number][]; read: Partial<Record<Perfil, string[]>>;
  quotas: Partial<Record<Setor, number>>; quotaOccupied: Partial<Record<Setor, number>>;
  rewards: Premio[]; requests: Resgate[];
}
export interface RespostaSessao { perfil: Perfil; visao: Partial<Marcadores>; mensagem: string }
export interface FonteSessao {
  carregar(): Promise<RespostaSessao>;
  mudarPerfil(perfil: Perfil): Promise<RespostaSessao>;
  operar<N extends keyof Comandos>(nome: N, id: string, perfil: Perfil, comando: Comandos[N]): Promise<RespostaSessao>;
}
type SemDados = Record<string, never>;
export interface Comandos {
  'confirmar-consulta': SemDados;
  'remarcar-consulta': { horario: number };
  'avisar-falta': { motivo: string };
  'solicitar-cobertura': SemDados;
  'cancelar-cobertura': SemDados;
  'confirmar-cobertura': SemDados;
  'ajustar-janela': { janela: string };
  'pedir-apoio': { assunto: string };
  'assumir-apoio': SemDados;
  'validar-atendimento': SemDados;
  'aprovar-roteiro': { roteiro: string };
  'aprovar-roteiro-modular': { objetivo: string; etapas: Etapa[] };
  'registrar-descanso': { disposicao: Disposicao };
  'revisar-flashcard': SemDados;
  'registrar-habito': SemDados;
  'escolher-habito': { habito: string };
  'responder-questionario': { respostas: number[] };
  'abrir-aviso-celular': { aviso: 'descanso' | 'flashcard' };
  'solicitar-resgate': { premioId: number };
  'decidir-resgate': { pedidoId: number; decisao: 'approved' | 'refused' };
  'salvar-premio': { premioId: number; nome: string; categoria: string; pontos: number; unidades: number };
  'configurar-folgas': { setor: Setor; limite: number };
  'marcar-aviso': { aviso: string };
  'preferencia': { chave: Preferencia; valor: boolean };
}
