-- ============================================================================
-- CareLink SP — Seed Idempotente do Catálogo Oficial `public.area` (Edição 3)
-- Alinha os 17 distritos/municípios de src/data/seedData.ts usando `abc`
-- (slug oficial da Edição 3 para Grande ABC).
-- ============================================================================

insert into public.area (id, municipio, nome_exibicao, zona_macro) values
  ('sp-zs-moema', 'São Paulo', 'Moema', 'zona_sul'),
  ('sp-zs-brooklin', 'São Paulo', 'Brooklin', 'zona_sul'),
  ('sp-zs-vila-mariana', 'São Paulo', 'Vila Mariana', 'zona_sul'),
  ('sp-zs-itaim', 'São Paulo', 'Itaim Bibi', 'zona_sul'),
  ('sp-zs-santo-amaro', 'São Paulo', 'Santo Amaro', 'zona_sul'),
  ('sp-zs-saude', 'São Paulo', 'Saúde', 'zona_sul'),
  ('abc-santo-andre', 'Santo André', 'Santo André', 'abc'),
  ('abc-sbc', 'São Bernardo', 'São Bernardo do Campo', 'abc'),
  ('abc-scs', 'São Caetano', 'São Caetano do Sul', 'abc'),
  ('sp-ce-bela-vista', 'São Paulo', 'Bela Vista', 'centro'),
  ('sp-ce-higienopolis', 'São Paulo', 'Higienópolis', 'centro'),
  ('sp-zo-pinheiros', 'São Paulo', 'Pinheiros', 'zona_oeste'),
  ('sp-zo-perdizes', 'São Paulo', 'Perdizes', 'zona_oeste'),
  ('sp-zn-santana', 'São Paulo', 'Santana', 'zona_norte'),
  ('sp-zl-tatuape', 'São Paulo', 'Tatuapé', 'zona_leste'),
  ('cps-cambui', 'Campinas', 'Cambuí', 'campinas'),
  ('bs-santos-gonzaga', 'Santos', 'Gonzaga', 'baixada_santista')
on conflict (id) do update set
  municipio = excluded.municipio,
  nome_exibicao = excluded.nome_exibicao,
  zona_macro = excluded.zona_macro;

insert into public.especialidade (id, label, exige_coren, ativa) values
  ('ilpi_demencias', 'ILPI / Demências', false, true),
  ('pos_operatorio', 'Pós-operatório', false, true),
  ('acompanhamento_hospitalar', 'Acompanhamento hospitalar', false, true),
  ('cuidados_paliativos', 'Cuidados paliativos', false, true),
  ('home_care_nead', 'Home Care / NEAD', true, true),
  ('uti_adulto', 'UTI adulto', true, true),
  ('uti_ped_neo', 'UTI pediátrica / neo', true, true),
  ('curativos_complexos', 'Curativos complexos', true, true),
  ('dispositivos_invasivos', 'Dispositivos invasivos', true, true),
  ('medicacao_acesso', 'Medicação e acesso venoso', true, true)
on conflict (id) do update set
  label = excluded.label,
  exige_coren = excluded.exige_coren,
  ativa = excluded.ativa;

