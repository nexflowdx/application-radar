# Application Radar

[![CI](https://github.com/nexflowdx/application-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/nexflowdx/application-radar/actions/workflows/ci.yml)

[English](README.md) · **Português (Brasil)**

Painel pensado para celular, para acompanhar candidaturas a vagas e propostas de freela. Ele separa avanço, recusa e falta de retorno, em vez de tratar tudo como se fosse a mesma coisa. Eu uso ele todo dia para me organizar diante dos meus processos seletivos; a demonstração pública usa **apenas dados fictícios** e não se conecta a plataformas de vagas nem a contas de e-mail.

## Video demo

[![Application Radar video demo cover. Built with AI using Dot.](media/Application_Radar_Cover_EN.jpg)](https://github.com/nexflowdx/application-radar/blob/main/media/Application_Radar_Demo_EN.mp4)

[Watch the demo (31 seconds, English)](https://github.com/nexflowdx/application-radar/blob/main/media/Application_Radar_Demo_EN.mp4) · [Download MP4](https://github.com/nexflowdx/application-radar/raw/refs/heads/main/media/Application_Radar_Demo_EN.mp4)

## Como o projeto começou

Eu queria agilizar minhas candidaturas e a busca por freelas sem perder de vista o que já tinha enviado. A ideia foi minha e eu usei IA com o **Dot** para construir a aplicação. Antes de escolher a stack ou pedir o painel, montei uma skill para organizar a rotina.

A leitura de [*Engenharia de IA: Construindo aplicações com modelos de fundação*](https://novatec.com.br/livros/engenharia-de-ia/), da Chip Huyen, melhorou muito a forma como montei a skill. Consultei o [capítulo 5, “Engenharia de prompt”, a partir da página 211 da edição brasileira](https://s3.novatec.com.br/sumarios/sumario-9788575229965.pdf#page=5), para escrever e refinar as instruções da skill.

### O que planejei na skill

1. **Onde e quando buscar.** Planejei três buscas por dia, às 9h, 13h e 18h, no horário de São Paulo. Para emprego: LinkedIn, Gupy, Remotar e Himalayas. Para freela: 99Freelas, Upwork, Fiverr e Workana.
2. **Como filtrar oportunidades.** Conferir se estão abertas, comparar os requisitos com o que eu realmente sei fazer, verificar remuneração e localização quando possível e evitar duplicatas. Se faltasse uma informação, deixar para revisar em vez de chutar.
3. **O que registrar.** Guardar a origem, o envio e cada mudança de etapa confirmada. Separar plataformas bloqueadas ou não verificadas das que foram consultadas sem resultados.
4. **O que olhar toda semana.** Comparar respostas e avanços por plataforma, ver o que os clientes mais pedem e escolher uma melhoria para testar na semana seguinte.

A skill era uma rotina à parte. O app de código aberto não faz as buscas nem envia candidaturas.

### Da skill ao primeiro protótipo

Escolhi como queria ver o painel no celular, usei React na interface e deixei a API com um Worker. Minha primeira escolha para o banco era PostgreSQL, mas ele não estava disponível na configuração do Dot que eu usava. Optei pelo Cloudflare D1, com SQLite para rodar a versão pública localmente. Em cerca de 10 minutos, a primeira versão já estava funcionando e eu tinha testado. Gostei do resultado porque encaixou na minha rotina de verdade. O repositório público e a documentação vieram depois.

## Por que um painel web?

A planilha é útil para conferir registros e editá-los em lote. No celular, porém, cruzar abas e filtrar linhas atrapalha três perguntas simples: **o que eu enviei, o que avançou e quais plataformas ainda preciso verificar?** O painel traz essas respostas para a primeira tela. Os filtros de período, tipo de oportunidade, origem e situação mantêm a lista, o histórico e os indicadores alinhados. O histórico de etapas fica separado da situação atual.

## Como rodar a demonstração

Você precisa de **Node.js 24 ou superior** e npm.

```sh
git clone https://github.com/nexflowdx/application-radar.git
cd application-radar
npm ci
npm test
npm start
```

Abra [http://127.0.0.1:4173](http://127.0.0.1:4173). O servidor local só aceita conexões da própria máquina e guarda os exemplos em um arquivo SQLite ignorado pelo Git. Não é preciso ter conta na Cloudflare.

Experimente filtrar por **Gupy** na semana de exemplo. Uma candidatura avançou antes de ser recusada. A situação atual aparece como **Rejected**, mas o avanço continua no histórico. A interface da demonstração permanece em inglês.

## Arquitetura e decisões técnicas

```mermaid
flowchart LR
    B["Navegador · React"] -->|"GET /api/snapshot"| W["Worker · HTTP e acesso aos dados"]
    W -->|"SQL parametrizado · nuvem"| D["Cloudflare D1"]
    W -->|"Mesmo formato de dados · local"| S["SQLite"]
    W -->|"HTML, CSS, JavaScript e ícones"| B
```

| Decisão | Por que faz sentido | Limite |
| --- | --- | --- |
| **React e JavaScript** | O mesmo estado dos filtros controla a lista, o histórico e os indicadores, sem recarregar a página. | Exige mais ferramentas que HTML puro, mas não precisa de roteador no navegador. |
| **Layout pensado para celular** | Os números principais aparecem primeiro. A lista e a cobertura ficam abaixo, sem rolar uma planilha larga na horizontal. | É um painel de acompanhamento, não uma ferramenta de edição em lote. |
| **Cloudflare Worker** | Entrega a interface e concentra o acesso ao banco no servidor. O navegador não recebe credenciais do banco. | A demo não inclui login. Dados reais exigem controle de acesso antes da publicação. |
| **D1 na nuvem, SQLite no modo local** | SQL basta para relacionar candidaturas e etapas sem operar um servidor PostgreSQL separado. A API devolve o mesmo formato no modo local. | Testar localmente não substitui validar a publicação na nuvem. Outro banco pode ser usado sem mudar o formato da API. |
| **Situação atual e histórico separados** | Uma recusa não apaga uma entrevista anterior. Confirmação automática de recebimento não conta como avanço. | A taxa de 14 dias só compara envios com uma janela completa de observação. |

A **taxa de avanço em 14 dias** é a proporção de envios que avançaram ou foram aceitos até 14 dias corridos após o envio, entre os que já completaram esses 14 dias na data de referência do painel. Uma plataforma bloqueada ou não verificada não é contabilizada como se tivesse zero oportunidades.

### Estrutura do projeto

- `app.jsx`, `app.css`: interface responsiva e filtros.
- `model.mjs`, `model.test.mjs`: cálculos do painel e testes.
- `worker.mjs`: entrega da interface e endpoint JSON somente leitura.
- `schema.sql`: tabelas de candidaturas, etapas, cobertura e configurações.
- `snapshot.json`: registros fictícios de demonstração.
- `local.mjs`: adaptador SQLite para rodar sem Cloudflare.

## Como testar com Cloudflare D1

Crie um **banco de demonstração** na sua conta Cloudflare. Copie `wrangler.example.jsonc` para `wrangler.jsonc` e troque o ID de exemplo pelo ID do seu banco. Gere o projeto e aplique o esquema antes de iniciar o Worker localmente:

```sh
npm run build
npx wrangler d1 execute radar-demo --local --file=./schema.sql
npx wrangler dev
```

Para publicar na nuvem, siga o [guia oficial do Cloudflare D1](https://developers.cloudflare.com/d1/get-started/). Mantenha o banco da demo separado: não aponte uma demonstração pública para um banco privado.

## Escopo e privacidade

O painel não envia candidaturas ou propostas, não coleta anúncios automaticamente, não sincroniza e-mail e não permite editar registros pela interface. Os exemplos são inseridos na primeira leitura do banco. Para testar um `snapshot.json` editado, inicie a demo com um banco local novo.

Não coloque credenciais, currículos ou registros pessoais no repositório. Antes de usar dados reais, proteja tanto o site quanto a API com autenticação e autorização.

[Licença MIT](LICENSE).
