export const AREAS = {
  worker: 'funcionario', aps: 'aps', lead: 'lideranca', rh: 'empresa-rh',
};

const rotaInterface = new RegExp('^/(' + Object.values(AREAS).join('|') + ')(?:/[a-z0-9-]+)?/?$');

export function caminhoDaInterface(caminho) {
  return rotaInterface.test(caminho);
}
