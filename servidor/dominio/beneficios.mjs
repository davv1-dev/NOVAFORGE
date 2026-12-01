import { categories, sectorNames } from '../../compartilhado/dados-demo.mjs';
import { escolha, exigir, inteiro, texto } from './contratos.mjs';

export function credito(estado, descricao, pontos) {
  estado.ledger.unshift([descricao, pontos]);
}

export function saldo(estado) {
  return estado.ledger.reduce((total, [, pontos]) => total + pontos, 0);
}

export function ocupacao(estado, setor) {
  if (setor !== 'Produção') return 0;
  return estado.requests.filter(pedido => pedido.category === 'Folgas' && pedido.status !== 'refused').length;
}

export function disponibilidade(estado, premio) {
  if (premio.category !== 'Folgas') return premio.quantity;
  const vagas = Math.max(0, estado.quotas.Produção - ocupacao(estado, 'Produção'));
  return Math.min(premio.quantity, vagas);
}

function proximoId(registros) {
  return Math.max(0, ...registros.map(({ id }) => id)) + 1;
}

export function solicitarResgate(estado, { premioId }) {
  inteiro(premioId, 1, Number.MAX_SAFE_INTEGER, 'Prêmio');
  const premio = estado.rewards.find(({ id }) => id === premioId);
  exigir(premio, 'Prêmio não encontrado.', 404);
  exigir(disponibilidade(estado, premio) > 0, 'Não há unidades disponíveis.', 409);
  exigir(saldo(estado) >= premio.price, 'Saldo insuficiente para este prêmio.', 409);
  premio.quantity--;
  const status = premio.category === 'Digitais' ? 'approved' : 'pending';
  estado.requests.unshift({ id: proximoId(estado.requests), key: premio.id, name: premio.name,
    category: premio.category, price: premio.price, status });
  credito(estado, 'Resgate · ' + premio.name, -premio.price);
  return 'Resgate registrado.';
}

export function decidirResgate(estado, { pedidoId, decisao }) {
  inteiro(pedidoId, 1, Number.MAX_SAFE_INTEGER, 'Pedido');
  escolha(decisao, ['approved', 'refused'], 'Decisão');
  const pedido = estado.requests.find(({ id }) => id === pedidoId);
  exigir(pedido, 'Pedido não encontrado.', 404);
  exigir(pedido.status === 'pending', 'Este pedido já foi analisado.', 409);
  pedido.status = decisao;
  if (decisao === 'approved') return 'Resgate aprovado.';
  const premio = estado.rewards.find(({ id }) => id === pedido.key);
  exigir(premio, 'O prêmio associado não está disponível.', 409);
  premio.quantity++;
  credito(estado, 'Estorno · ' + pedido.name, pedido.price);
  return 'Resgate recusado. Pontos e disponibilidade devolvidos.';
}

export function salvarPremio(estado, { premioId, nome, categoria, pontos, unidades }) {
  inteiro(premioId, 0, Number.MAX_SAFE_INTEGER, 'Prêmio');
  const premio = {
    name: texto(nome, 60, 'Nome do prêmio'),
    category: escolha(categoria, categories, 'Categoria'),
    price: inteiro(pontos, 1, 1000000, 'Valor em pontos'),
    quantity: inteiro(unidades, 0, 100000, 'Unidades'),
  };
  if (premioId === 0) {
    estado.rewards.push({ id: proximoId(estado.rewards), ...premio });
  } else {
    const atual = estado.rewards.find(({ id }) => id === premioId);
    exigir(atual, 'Prêmio não encontrado.', 404);
    exigir(atual.category === premio.category || !estado.requests.some(pedido => pedido.key === premioId && pedido.status === 'pending'),
      'Resolva os resgates pendentes antes de mudar a categoria.', 409);
    Object.assign(atual, premio);
  }
  return 'Prêmio salvo.';
}

export function configurarFolgas(estado, { setor, limite }) {
  escolha(setor, sectorNames, 'Setor');
  inteiro(limite, ocupacao(estado, setor), 10000, 'Limite');
  estado.quotas[setor] = limite;
  return 'Limite de folgas atualizado.';
}
