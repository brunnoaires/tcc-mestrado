# Sistema de Triagem Psicológica Assistida por IA

Versão profissional do projeto: triagem inicial digital para pacientes + painel autenticado
para o profissional + área de "ensino" da IA com testes de qualidade. A IA atua apenas como
apoio à organização e priorização — toda decisão clínica é do profissional.

## O que você vai precisar (tudo tem plano gratuito)

1. **Node.js** instalado no computador (nodejs.org, versão 18 ou superior)
2. Uma conta no **Supabase** (supabase.com) — banco de dados e login
3. Uma chave de API da **Anthropic** (console.anthropic.com) — a IA que classifica

## Passo a passo

### 1. Instalar as dependências

Abra o terminal na pasta do projeto e rode:

```bash
npm install
```

### 2. Criar o projeto no Supabase

1. Em supabase.com, crie um projeto novo (anote a senha do banco).
2. No menu **SQL Editor**, cole todo o conteúdo do arquivo
   `supabase/migrations/001_schema.sql` e execute. Isso cria as tabelas e as
   regras de acesso (Row Level Security).
3. No menu **Authentication > Users**, clique em **Add user** e crie o usuário
   do profissional (e-mail + senha). Não habilite cadastro público.
4. Copie o **ID** desse usuário e, de volta ao SQL Editor, registre o perfil:

```sql
insert into profissionais (id, nome, crp)
values ('COLE-O-ID-AQUI', 'Seu Nome', 'CRP 00/00000');
```

### 3. Configurar as variáveis do frontend

Copie `.env.local.example` para `.env.local` e preencha com a URL e a chave
**anon** do seu projeto (Supabase > Project Settings > API).

### 4. Publicar a função de servidor (onde mora a IA)

Instale a CLI do Supabase (supabase.com/docs/guides/cli) e rode na pasta do projeto:

```bash
supabase login
supabase link --project-ref SEU-PROJECT-REF
supabase secrets set ANTHROPIC_API_KEY=sk-ant-SUA-CHAVE
supabase functions deploy analisar-triagem
```

A chave da Anthropic fica guardada só no servidor — nunca aparece no navegador.

### 5. Rodar

```bash
npm run dev
```

Abra http://localhost:3000. O link **/triagem** é o que você compartilha com
pacientes; **/login** leva ao painel do profissional.

### 6. Primeiro uso

1. Entre no painel, vá em **Ensinar a IA** e clique em **Testar e publicar versão** —
   isso roda os casos de teste e ativa a primeira versão dos critérios.
2. Faça uma triagem de teste em /triagem e veja o cartão aparecer no painel.
3. A partir daí, o ciclo de "alimentar a IA" é: editar critérios/exemplos →
   testar → comparar a acurácia com as versões anteriores → publicar.

## Arquitetura em uma frase

O navegador do paciente nunca fala com a IA: ele envia as respostas para a função
de servidor (`supabase/functions/analisar-triagem`), que valida a entrada, aplica a
regra determinística de risco, chama a IA com defesa contra injeção de prompt,
combina os resultados e grava no banco — onde as políticas de Row Level Security
garantem que só o profissional autenticado consegue ler.

## Decisões de segurança que não devem ser alteradas

- Relato de risco com plano/tentativa vira **Emergencial** por regra fixa; ideação
  sem plano ou indício de risco no texto livre vira no mínimo **Alta** — a IA nunca
  pode rebaixar isso.
- O sistema não conversa com o paciente, não responde perguntas e não dá devolutivas
  clínicas; em risco, encaminha para CVV (188) e SAMU (192).
- O paciente nunca vê a classificação de prioridade.
- Exclusão de triagem é real (delete), com registro em auditoria — atende pedidos
  de exclusão da LGPD.

## Antes de usar com pacientes reais

Publique uma política de privacidade junto ao link da triagem, defina uma política de
retenção de dados, considere validar as perguntas com instrumentos consolidados
(ex.: PHQ-9, GAD-7 validados no Brasil) com seu orientador, adicione limitação de
requisições (rate limiting) na função de servidor e consulte o CRP da sua região
sobre a operação. Este código é um ponto de partida sólido, mas uso clínico real
pede revisão profissional de segurança e jurídica.
