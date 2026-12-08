# Guia de Configuração — Matrícula de Graduação (Make.com + Mercado Pago Checkout Pro)

Este guia descreve os novos endpoints do sistema de matrícula da Graduação (Bacharelado, Tecnólogo e Licenciatura) e o passo a passo completo para configurar o **Mercado Pago Checkout Pro** e o **Make.com** com segurança.

---

## 1. Endpoints Criados no Cloudflare Worker

| Endpoint | Método | Finalidade |
|---|---|---|
| `/api/localidades?uf=AM` | `GET` | Proxy com cache (24h) dos municípios do IBGE por UF (evita CORS/CSP) |
| `/api/graduacao-matricula?cep=69000000` | `GET` | Consulta ViaCEP server-side |
| `/api/graduacao-matricula?ref=GRAD-...` | `GET` | Consulta segura de status resumido para a página de confirmação (sem expor CPF/RG/documentos) |
| `/api/graduacao-matricula?mp_return=1&...` | `GET` | Ponte HTTPS → `localhost` (302 validado estritamente para `localhost`/`127.0.0.1`) usada apenas no retorno do Mercado Pago em desenvolvimento local |
| `/api/graduacao-matricula` | `POST` | Recebe ficha + PDF único (`multipart/form-data`), valida CPF/regras/preços no Supabase, salva PDF no bucket privado `matriculas-documentos`, envia ao Make.com e (somente para Boleto) cria preferência Checkout Pro no Mercado Pago |
| `/api/mercadopago-webhook` | `POST` | Recebe IPN/Webhook do Mercado Pago, valida assinatura HMAC-SHA256 (`x-signature`), confirma status na API oficial, atualiza Supabase e notifica o Make.com (`evento = taxa_matricula_paga`) |

---

## 2. Passo a Passo — Configurar Mercado Pago Checkout Pro

### Etapa 1: Criar a Aplicação no Mercado Pago Developers
1. Acesse [https://www.mercadopago.com.br/developers/panel/app](https://www.mercadopago.com.br/developers/panel/app) com a conta Mercado Pago do Polo.
2. Clique em **Criar aplicação**.
3. Preencha:
   - **Nome da aplicação**: `Site Unicive Polo Flores - Matrículas`
   - **Tipo de solução de pagamento**: **Pagamentos online**
   - **Produto a integrar**: **Checkout Pro**
   - **Usa plataforma de e-commerce?** **Não**
4. Aceite os termos e conclua a criação.

### Etapa 2: Obter o Access Token
1. Dentro da aplicação criada, abra **Credenciais de produção** (ou **Credenciais de teste** para validar primeiro com cartões de teste).
2. Copie o **Access Token** (`APP_USR-...` em produção ou `TEST-...` em sandbox).
3. *(Nunca coloque esse token no código nem no frontend — ele vai apenas nos Secrets do Cloudflare Worker!)*

### Etapa 3: Configurar o Webhook com Assinatura Secreta
1. No menu lateral da aplicação no Mercado Pago, clique em **Webhooks** → **Configurar notificações**.
2. Em **URL de produção**, informe:
   ```text
   https://api.unicivepoloam.com.br/api/mercadopago-webhook
   ```
3. Em **Eventos**, marque:
   - **`Pagamentos (payment)`**
4. Salve a configuração e copie a **Assinatura secreta** gerada pelo Mercado Pago.

---

## 3. Passo a Passo — Configurar Cenário Seguro no Make.com

1. No painel do Make.com, clique em **Create a new scenario**.
2. No rodapé, clique nos três pontinhos (**More `•••`**) → **Import Blueprint**.
3. Selecione o arquivo `docs/make-blueprint-matricula-graduacao.json` deste repositório.
4. Clique no módulo **1 (Custom Webhook)** → **Add** → crie um novo webhook:
   - **Importante (Segurança):** marque **Get request headers** nas opções avançadas do webhook!
   - Copie a URL gerada (`https://hook.us2.make.com/...`).
5. Crie uma senha aleatória forte para autenticação (ex.: 32 caracteres aleatórios) — essa será a `MAKE_WEBHOOK_AUTH_TOKEN`.
6. No Make.com, clique na linha de conexão entre o **Módulo 1 (Webhook)** e o **Módulo 2 (Router)** e adicione um **Filter** de segurança:
   - Nome: `Validar Token Secreto`
   - Condição: `Headers -> x-webhook-token` **Equal to** `<sua-MAKE_WEBHOOK_AUTH_TOKEN>`
   - Assim, qualquer chamada externa que não venha do seu Cloudflare Worker é descartada automaticamente!
7. Nos módulos de e-mail (**3, 4 e 5**):
   - Conecte sua conta Gmail / SMTP institucional.
   - Substitua `SUBSTITUIR_EMAIL_EQUIPE@unicivepoloam.com.br` pelo e-mail real da secretaria/comercial do polo.
   - Observe que o módulo **3** já recebe tanto o link seguro de 7 dias (`documentos_pdf_url` dentro do HTML) quanto o anexo direto (`documentos_pdf_base64` quando o PDF consolidado tiver até 3,5 MB).
8. Salve e ative o cenário (**Scheduling: ON / Immediately as data arrives**).

---

## 4. Cadastrar os Secrets no Cloudflare Worker

Na raiz do projeto, execute cada comando abaixo no terminal (colando o valor real quando solicitado):

```bash
npx wrangler secret put MERCADO_PAGO_ACCESS_TOKEN
npx wrangler secret put MERCADO_PAGO_WEBHOOK_SECRET
npx wrangler secret put MAKE_GRADUACAO_MATRICULA_WEBHOOK_URL
npx wrangler secret put MAKE_WEBHOOK_AUTH_TOKEN
```

*(Opcional: `PUBLIC_SITE_URL` já assume `https://www.unicivepoloam.com.br` e `PUBLIC_API_URL` já assume `https://api.unicivepoloam.com.br` por padrão. Durante testes com conta Vendedor de Teste do Mercado Pago, defina `MERCADO_PAGO_TEST_MODE=true` para evitar conflito de `payer.email`/CPF real no Checkout Pro e permitir validação do webhook de teste; ao subir para produção, remova esse secret com `npx wrangler secret delete MERCADO_PAGO_TEST_MODE` e atualize `MERCADO_PAGO_ACCESS_TOKEN` para o token de produção.)*

Depois, sempre que publicar atualizações do Worker, use:

```bash
npm run cf:deploy
```

Isso executa `npx wrangler deploy --keep-vars`, preservando todas as variáveis e secrets configurados no Cloudflare.

---

## 5. Como Testar Ponta a Ponta

1. **Teste À Vista (Rota 1 do Make.com)**:
   - Acesse `/bacharelado`, clique em **Fazer Matrícula** em um curso, preencha os 4 passos, anexe os documentos e escolha **À Vista**.
   - Confirme que vai direto para `/graduacao/matricula/confirmacao?modo=avista&ref=GRAD-...` (sem passar pelo Mercado Pago), que o registro foi gravado em `public.graduacao_matriculas` com `mp_status = 'isento_avista'`, o PDF único subiu para o bucket privado `matriculas-documentos` e os e-mails chegaram pelo Make.com (`evento = ficha_avista_recebida`).
2. **Teste Boleto + Mercado Pago Checkout Pro (Rota 2 do Make.com)**:
   - Em uma **janela anônima** do navegador, faça login no Mercado Pago com a conta **Comprador de Teste** (`TESTUSER...`) — não use sua conta pessoal real.
   - Preencha o formulário escolhendo **Parcelado no Boleto**, selecione uma data para a 1ª mensalidade dentro de 45 dias e o dia de vencimento (5/10/15/20/25/30).
   - Confirme o redirecionamento para o **Mercado Pago Checkout Pro** (`www.mercadopago.com.br/checkout/v1/redirect?pref_id=<TEST_SELLER_ID>-...` — no Checkout Pro com Vendedor de Teste `APP_USR-...`, a URL oficial de teste usa `init_point`) no valor de `R$ 99,00`, finalize o pagamento de teste (com saldo fictício ou cartão de teste oficial + titular `APRO` + CPF `12345678909`) e verifique o retorno automático para `/graduacao/matricula/confirmacao?modo=boleto&status=approved&ref=...`, a atualização de `mp_status = 'approved'` no Supabase e o disparo da Rota 2 (`evento = taxa_matricula_paga`) no Make.com.
