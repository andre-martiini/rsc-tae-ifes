# Assistente RSC-TAE

Aplicação web que ajuda servidores **Técnico-Administrativos em Educação (TAE)** da Rede Federal a montar o dossiê do **RSC-PCCTAE** (Reconhecimento de Saberes e Competências), com base na Lei nº 15.367/2026 e no Decreto nº 13.048/2026. Desenvolvida no âmbito do Instituto Federal do Espírito Santo (Ifes).

Versão publicada: <https://rsc-tae-ifes.vercel.app>

> O sistema organiza e consolida o pedido. Ele não decide o mérito, não substitui os comprovantes originais nem a análise da comissão, e não protocola o processo: isso é feito no sistema de processos da instituição (no Ifes, o SIPAC).

## O que ele faz

- Calcula a pontuação a partir do rol do decreto (6 incisos, 55 itens) e confere os requisitos de cada nível (RSC-I a RSC-VI): pontos mínimos, número de critérios distintos e incisos obrigatórios.
- Recebe comprovantes (PDF, PNG, JPG, TXT, MD, JSON) ou links de repositórios documentais e extrai o texto no próprio navegador, com OCR quando a página é imagem.
- Gera **prompts prontos** para classificar documentos, auditar lançamentos e redigir o memorial (veja abaixo).
- Gera um pacote `.zip` com requerimento, memorial, documentos de instrução e o caderno de comprovantes numerado (dividido em partes quando fica grande demais).
- Exporta e importa o progresso em `.zip`, para backup ou troca de computador.

## Como funciona o fluxo

1. **Início e perfil:** crie uma sessão e informe nome, SIAPE, cargo, lotação, escolaridade e situação funcional. A escolaridade define o nível de RSC.
2. **Dossiê Inteligente (triagem):** envie os comprovantes, gere o prompt, rode-o na sua IA, cole a resposta e revise cada sugestão. Só vira lançamento o que você confirmar.
3. **Itens e Documentos:** consulte o rol, lance atividades manualmente, vincule ou mova comprovantes.
4. **Auditoria:** opcionalmente, uma segunda rodada de IA aponta duplicidades, enquadramentos, períodos e quantidades suspeitos. Cada proposta é aplicada ou rejeitada por você.
5. **Consolidar:** confira o checklist, escreva o memorial (há um prompt para a minuta) e baixe o pacote.
6. **Protocolo:** a instrução do processo é feita por você, fora do sistema. A aplicação traz um roteiro para o SIPAC.

## A abordagem de prompts: sem IA embutida

**O sistema não chama nenhum modelo de IA.** Não há SDK, chave nem endpoint de IA no código. Ele monta o texto do prompt, e o ciclo é manual:

1. o sistema gera o prompt;
2. você copia e cola na IA que preferir (ChatGPT, Claude, Gemini, DeepSeek etc.), na sua própria conta;
3. você copia a resposta e cola de volta;
4. o sistema valida a resposta e mostra as propostas para revisão.

Consequências: **não há custo de IA para quem mantém o sistema**, não há chave para configurar e cada usuário escolhe o provedor. A qualidade do resultado depende do modelo usado, e a revisão humana é obrigatória.

| Prompt | Para quê | Resposta esperada | Código |
|---|---|---|---|
| Triagem | Sugerir o item do rol para cada documento | JSON | `src/lib/triagemPrompt.ts` |
| Auditoria | Revisar o conjunto de lançamentos | JSON | `src/lib/auditoriaPrompt.ts` |
| Lançamento avulso | Revisar um único lançamento | JSON | `src/lib/llmPrompt.ts` |
| Memorial | Redigir a minuta em primeira pessoa | Markdown | `src/lib/memorialPrompt.ts` |

Ideias que valem para quem quiser replicar:

- o prompt leva o catálogo, as regras e o formato exato da resposta; a IA é instruída a **não calcular pontos**, que são calculados pelo código;
- dossiês grandes são divididos em lotes; na triagem, transcrições longas são truncadas;
- na triagem e na auditoria em lotes, as transcrições são marcadas como conteúdo não confiável, para reduzir o risco de instruções escondidas em documentos;
- as respostas em JSON são validadas antes de qualquer alteração (`triagemParser.ts`, `auditoriaParser.ts`).

## Onde ficam os dados

Não há login nem banco de dados de usuários. Perfil e lançamentos ficam no `localStorage` e os arquivos no `IndexedDB` do navegador. Limpar os dados do navegador apaga tudo, então exporte um backup.

Algumas coisas **saem** do navegador:

| Quando | O que sai | Para onde |
|---|---|---|
| Você cola um prompt na sua IA | Dados do perfil e transcrições, que podem conter dados pessoais | Provedor de IA escolhido por você |
| Você busca seu nome na tela inicial | O nome completo | Função de consulta de servidores |
| Você anexa por link | A URL, e o PDF passa pelo servidor | `api/document-proxy.ts` |
| Você envia feedback | Nome, e-mail, mensagem, dados da tela e anexos | Firebase e, se configurado, Telegram |

A página também carrega recursos de terceiros (fontes do Google, arquivos do OCR por CDN e vídeos do YouTube). Antes de colar documentos em uma IA externa, considere a LGPD e os termos do provedor.

## Tecnologias

- React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router
- `pdfjs-dist` (leitura de PDF), `tesseract.js` (OCR), `pdf-lib` (geração de PDF), `jszip`
- Tiptap (editor do memorial)
- Vitest
- Vercel (site e funções em `api/`); Firebase (feedback); Google Cloud Functions e Firestore (consulta de servidores)

## Como rodar localmente

Requisito: Node.js 20 ou superior.

```bash
git clone https://github.com/andre-martiini/rsc-tae-ifes.git
cd rsc-tae-ifes
npm install
npm run dev        # http://localhost:4000
```

**Nenhuma configuração é obrigatória** para montar um dossiê. Sem Firebase, o feedback não é enviado (fica na fila local) e o console avisa. A busca por nome usa o serviço da instância original: se for publicar a sua, troque o endereço (veja adiante). Sem a busca, nome e SIAPE são digitados à mão.

| Comando | O que faz |
|---|---|
| `npm test` | Testes (Vitest) |
| `npm run lint` | Checagem de tipos |
| `npm run build` / `npm run preview` | Build de produção e prévia (a prévia não executa as funções de `api/`) |
| `npm run check-rol` | Confere se `shared/rol-rsc-pcctae-2026.json` bate com o rol do código |
| `npm run export-rol` | Regera esse JSON |

## Configurações opcionais

Copie `.env.example` para `.env.local`. Arquivos `.env*` são ignorados pelo git; nunca publique valores reais.

| Variável | Para quê |
|---|---|
| `VITE_FIREBASE_*` (6 variáveis) | Envio de feedback. São públicas no navegador: a proteção vem das regras do Firebase |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_MESSAGE_THREAD_ID` | Aviso de novo feedback (somente no servidor) |
| `APP_URL` | Link para o sistema no aviso do Telegram |
| `DOCUMENT_PROXY_ALLOWED_HOSTS` | Domínios aceitos ao anexar por link. Padrão: `gedoc.ifes.edu.br`, `.edu.br`, `.gov.br`, `.leg.br`, `.jus.br` |

`GEMINI_API_KEY`, que ainda aparece em `.env.example`, `vite.config.ts` e `src/vite-env.d.ts`, é sobra do modelo inicial do projeto. **Não é usada; não precisa preencher.**

### Firebase (feedback)

1. Crie um projeto no Firebase, registre um app Web e copie a configuração para as variáveis `VITE_FIREBASE_*`.
2. Ative o Firestore e o Storage. O app grava na coleção `feedbacks` e na pasta `feedbacks/` do Storage, sem login.
3. Defina regras. O repositório **não inclui** arquivos de regras; este é um ponto de partida (revise antes de usar, pois permite envio anônimo):

```
// Firestore
match /feedbacks/{id} {
  allow create: if true;
  allow read, update, delete: if false;
}

// Storage ("get" é necessário para o app obter o link do anexo)
match /feedbacks/{pasta}/{arquivo} {
  allow create: if request.resource.size < 5 * 1024 * 1024;
  allow get: if true;
}
```

### Consulta de servidor por nome (avançado)

A função `functions/servidor.ts` devolve um servidor só pelo **nome completo exato**, com limite de consultas por IP. Os dados ficam em uma coleção do Firestore fechada ao navegador e **não estão no repositório**. Para ter a sua:

1. Use um projeto Google Cloud com Firestore e uma conta de serviço só de leitura.
2. Prepare um CSV com cabeçalho e as colunas, nesta ordem: `id, nome, matricula, descricao_cargo, classe_cargo, cod_org_lotacao, org_lotacao, tipo_vinculo, situacao_vinculo` (matrícula já mascarada; sem vírgulas dentro dos campos).
3. Carregue com `npx tsx scripts/carregar-servidores.ts <csv> <id-do-projeto>` (requer `gcloud` autenticado). Mantenha o CSV fora do repositório.
4. Ajuste o projeto e as origens permitidas em `functions/servidor.ts`, o projeto e a conta de serviço em `functions/deploy-servidor.sh`, e o endereço em `src/lib/servidorApi.ts`.
5. Publique com `npm run deploy:servidor` (requer Bash e `gcloud`).

### Publicação

O projeto está preparado para a Vercel (`vercel.json`, funções em `api/`): importe o repositório e cadastre as variáveis acima no painel. Em outra hospedagem, será preciso adaptar as duas funções de `api/` e redirecionar as rotas para `index.html`.

## Adaptando para outra instituição

- Nome, logo, unidades e textos: `src/config/institution.ts`
- Rol, níveis e pontuações: `src/data/normative/rsc-pcctae-2026.ts`
- Domínios aceitos no anexo por link: `DOCUMENT_PROXY_ALLOWED_HOSTS`

Há textos e roteiros que citam o Ifes e o SIPAC; revise-os. Confira também as normas internas da sua instituição.

## Estrutura

```
src/pages, src/components   telas
src/lib                     prompts, leitura das respostas, pontuação, PDF, backup
src/data                    rol normativo e novidades
api/                        proxy de documentos e aviso de feedback
functions/                  consulta de servidor
scripts/, shared/           carga de dados, exportação do rol, código compartilhado
```

## Licença e contribuições

Sugestões e correções são bem-vindas por issues e pull requests. O repositório ainda não tem um arquivo `LICENSE`; há arquivos com o cabeçalho `SPDX-License-Identifier: Apache-2.0`. Em caso de dúvida sobre reuso, abra uma issue.
