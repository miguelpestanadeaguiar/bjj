# Controle da Academia BJJ — PWA

App de gestão da academia (alunos, mensalidades, presença e cobranças),
pronto para ser instalado como aplicativo no celular via PWA.

## O que mudou em relação à versão do artefato

O armazenamento de dados foi trocado de `window.storage` (exclusivo do
ambiente Claude) para `localStorage` do navegador. Isso significa que:

- Os dados ficam salvos **no aparelho/navegador** em que o app for usado.
- Se você limpar os dados do navegador (ou do app instalado), os dados do
  app são apagados. Vale considerar um backup manual periódico (isso pode
  ser adicionado depois, com um botão de exportar/importar JSON).
- Cada navegador/aparelho tem seu próprio conjunto de dados — não há
  sincronização entre dispositivos nesta versão.

## Como publicar (passo a passo)

### Opção A — Vercel (recomendado, gratuito)

1. Crie uma conta em https://vercel.com (dá pra entrar com GitHub, Google, etc).
2. Suba esta pasta para um repositório no GitHub (ou use `vercel` pelo
   terminal, veja Opção C).
3. Na Vercel, clique em **Add New → Project**, selecione o repositório.
4. Framework preset: **Vite** (a Vercel detecta sozinha). Não precisa mexer
   em mais nada — clique em **Deploy**.
5. Em alguns minutos você recebe uma URL tipo `seu-app.vercel.app`.

### Opção B — Netlify (gratuito)

1. Crie uma conta em https://app.netlify.com
2. **Add new site → Import an existing project**, conecte o repositório.
3. Build command: `npm run build` · Publish directory: `dist`
4. Deploy. Você recebe uma URL tipo `seu-app.netlify.app`.

### Opção C — sem GitHub (deploy direto pelo terminal)

Se preferir não usar GitHub, com o Node.js instalado no seu computador:

```bash
npm install
npm run build
npx vercel --prod
```

(na primeira vez o comando `vercel` vai pedir login e algumas perguntas —
pode aceitar as opções padrão)

## Instalar no celular

Depois de publicado, abra a URL no navegador do celular:

- **Android (Chrome):** aparece um banner "Adicionar à tela inicial" ou
  vá em ⋮ → **Instalar aplicativo**.
- **iPhone (Safari):** toque em Compartilhar → **Adicionar à Tela de Início**.

O app abre em tela cheia, com ícone próprio, e funciona **offline** depois
da primeira visita (os dados continuam sendo salvos localmente mesmo sem
internet).

## Rodando localmente (opcional, para testar antes de publicar)

Precisa ter o [Node.js](https://nodejs.org) instalado (versão 18 ou mais recente).

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`. Para gerar a versão de produção e testá-la
como ficaria publicada:

```bash
npm run build
npm run preview
```

## Estrutura do projeto

```
├── index.html          # HTML principal + metatags de PWA
├── vite.config.js       # build + configuração do Service Worker/manifest
├── tailwind.config.js
├── postcss.config.js
├── src/
│   ├── main.jsx         # ponto de entrada React
│   ├── App.jsx           # o app (mesmo do artefato, com localStorage)
│   └── index.css         # Tailwind
└── public/
    ├── favicon.ico
    └── icons/            # ícones em vários tamanhos (192, 512, maskable, apple)
```

## Próximos passos possíveis

- Botão de exportar/importar dados (JSON) para backup manual.
- Sincronização entre dispositivos via um backend (ex: Supabase/Firebase),
  caso mais de uma pessoa precise acessar os mesmos dados ao mesmo tempo.
