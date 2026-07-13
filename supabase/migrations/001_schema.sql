-- ============================================================
-- Sistema de Triagem Psicológica — esquema inicial do banco
-- Execute no SQL Editor do Supabase (ou via supabase db push)
-- ============================================================

-- Perfil do profissional (a senha fica no Supabase Auth, não aqui)
create table if not exists profissionais (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  crp text,
  criado_em timestamptz default now()
);

-- Triagens enviadas pelos pacientes
create table if not exists triagens (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid references profissionais(id) not null,
  respostas jsonb not null,
  prioridade text not null check (prioridade in ('Emergencial','Alta','Moderada','Baixa')),
  prioridade_ia text,
  escalado_por_regra boolean default false,
  fora_do_escopo boolean default false,
  alerta_risco_textual boolean default false,
  resumo text,
  justificativa text,
  pontos_atencao jsonb default '[]',
  consentimento_em timestamptz not null,
  status text default 'aguardando' check (status in ('aguardando','contatado','agendado','arquivado')),
  criado_em timestamptz default now()
);

-- Versões dos critérios ("ensino" da IA, versionado)
create table if not exists criterios (
  id uuid primary key default gen_random_uuid(),
  profissional_id uuid references profissionais(id) not null,
  criterios text not null,
  exemplos text default '',
  acuracia_teste numeric,
  ativo boolean default false,
  criado_em timestamptz default now()
);

-- Log de auditoria (LGPD)
create table if not exists auditoria (
  id bigint generated always as identity primary key,
  profissional_id uuid,
  acao text not null,
  triagem_id uuid,
  em timestamptz default now()
);

-- ============================================================
-- Row Level Security: o banco impõe quem vê o quê
-- ============================================================

alter table profissionais enable row level security;
alter table triagens enable row level security;
alter table criterios enable row level security;
alter table auditoria enable row level security;

-- Profissional lê e edita apenas o próprio perfil
create policy "perfil_proprio_select" on profissionais
  for select using (auth.uid() = id);
create policy "perfil_proprio_upsert" on profissionais
  for insert with check (auth.uid() = id);
create policy "perfil_proprio_update" on profissionais
  for update using (auth.uid() = id);

-- Profissional lê, atualiza status e exclui APENAS as próprias triagens.
-- Não existe política de INSERT para usuários: a inserção é feita
-- exclusivamente pela função de servidor (service role), que valida tudo.
create policy "triagens_select" on triagens
  for select using (auth.uid() = profissional_id);
create policy "triagens_update" on triagens
  for update using (auth.uid() = profissional_id);
create policy "triagens_delete" on triagens
  for delete using (auth.uid() = profissional_id);

-- Critérios: cada profissional gerencia apenas os seus
create policy "criterios_select" on criterios
  for select using (auth.uid() = profissional_id);
create policy "criterios_insert" on criterios
  for insert with check (auth.uid() = profissional_id);
create policy "criterios_update" on criterios
  for update using (auth.uid() = profissional_id);

-- Auditoria: profissional lê e registra apenas eventos próprios
create policy "auditoria_select" on auditoria
  for select using (auth.uid() = profissional_id);
create policy "auditoria_insert" on auditoria
  for insert with check (auth.uid() = profissional_id);
