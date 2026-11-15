# SESI+ Presente

Aplicação em Angular 20 e TypeScript com as 47 telas aprovadas. O seletor no topo alterna entre Funcionário, Equipe da APS, Liderança e Empresa e RH. Os dados fictícios acompanham a sessão durante as trocas de perfil.

## Executar

Na pasta `projeto-final-hacka`, use o Node.js 22 (a partir da versão 22.13).

```powershell
npm.cmd ci
npm.cmd start
```

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). O servidor escuta somente no computador local por padrão. `PORT` modifica a porta, `HOST` modifica a interface de escuta e `SESI_DADOS` modifica o diretório do SQLite. O Angular inclui a logo e as cinco imagens do Pitaco da pasta `assets/` no build.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:navegador
```

O último comando testa o build estático no Chrome com um servidor temporário. Em outra instalação, a variável `CHROME_BIN` aponta para o executável do Chrome. Para testar o modo local com SQLite, use `npm.cmd run build:local` seguido de `npm.cmd run test:navegador -- --local`.

## Publicar na Vercel

1. Se o repositório incluir a pasta do projeto, defina **Root Directory** como `projeto-final-hacka`. Se o repositório começar nessa pasta, use a raiz. Inclua `assets/`, `src/app/dados/` e o `.vercelignore` atualizado no envio.
2. Use o preset **Angular** e o **Node.js 22.x**. O `vercel.json` define `npm run build` e a saída `dist/angular/browser`.
3. Faça um novo deploy com os arquivos atualizados. Abra `/funcionario/agenda` em uma aba nova, recarregue a página e teste a troca de perfil.

O deploy estático aceita links com hash e links diretos, como `/funcionario/agenda`. A simulação usa dados fictícios em memória e reinicia ao recarregar. A Vercel precisa apenas do build Angular.

## O que experimentar

- Em **Minha Saúde**, abra Descanso e responda no pop-up. Edite a resposta no mesmo dia e confira o crédito único de 5 pontos em **Conquistas → Carteira**.
- Abra o sino de **Notificações** do funcionário e selecione **Simular notificações no celular**. Toque no Pitaco ou no Flashcard do dia para abrir a ação correspondente.
- Em **Agenda**, remarque para a teleconsulta e solicite cobertura. Troque para **Liderança** e confirme a janela. Volte a **Funcionário** para ver a liberação.
- O perfil **Equipe da APS** permite acolher pedidos, configurar o roteiro e simular a validação do atendimento. Em **Empresa e RH** é possível ajustar o catálogo e decidir sobre resgates.

## Decisão técnica

A interface anterior da pasta foi portada para Angular 20, a mesma versão principal do protótipo existente. Os templates em `src/app/perfis` organizam as telas por perfil. O Angular Router abre links como `#/funcionario/cartoes` e `#/lideranca/l-cal`, e o serviço de sessão encapsula as chamadas HTTP com DTOs tipados. O roteiro modular e o cadastro de prêmios usam formulários reativos. A CLI gera o aplicativo em `dist/angular/browser`.

Ao rodar com `npm start`, o servidor Node grava o saldo e a operação na mesma transação do SQLite. O build da Vercel reutiliza as regras, os dados fictícios e as visões por perfil no navegador. A virada do dia usa o fuso `America/Bahia` nos dois modos. A Liderança recebe a janela de cobertura, e o RH recebe dados de benefícios e indicadores agregados.

O seletor é próprio da demonstração com dados fictícios. As notificações do celular, o QR, a teleconsulta e o canal WhatsApp são simulados. Para uso com dados reais, será necessário ligar a autenticação institucional, a entrega de notificações e as integrações de atendimento.
