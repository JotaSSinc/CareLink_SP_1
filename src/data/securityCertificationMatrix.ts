export type SecurityCertStatus =
  | 'verified_local'
  | 'hardened_local'
  | 'zero_surface';

export interface SecurityCertificationItem {
  id: number;
  code: string;
  title: string;
  category: 'Injeção & Borda' | 'Acesso & Sessão' | 'Dados & Upload' | 'Superfície de IA';
  status: SecurityCertStatus;
  statusLabel: string;
  controlSummary: string;
  localEvidence: string;
  cloudPendingNote: string;
}

export const SECURITY_CERTIFICATION_SUMMARY = {
  totalAudited: 18,
  verifiedOrHardenedLocal: 16,
  zeroAiSurface: 2,
  gapsHardenedInRound: 8,
  cloudCutoverStatus: 'NÃO EXECUTADO (Trilha Crítica preservada)',
} as const;

export const SECURITY_CERTIFICATION_ITEMS: readonly SecurityCertificationItem[] = [
  {
    id: 1,
    code: '01',
    title: 'SQL Injection',
    category: 'Injeção & Borda',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local · Nuvem pendente',
    controlSummary:
      'Validador validatePostgrestQueryString em supabaseStore.ts rejeita metacaracteres SQL, aspas e filtros booleanos (or=/and=); consultas parametrizadas e políticas RLS api/app.',
    localEvidence: 'R-148a (cloudOps.test.ts)',
    cloudPendingNote: 'Aplicação de migrations e suíte pgTAP no Supabase Pro (sa-east-1) — NÃO EXECUTADO.',
  },
  {
    id: 2,
    code: '02',
    title: 'Cross-Site Scripting (XSS)',
    category: 'Injeção & Borda',
    status: 'verified_local',
    statusLabel: 'Verificado Local',
    controlSummary:
      'Sanitizador sanitizeSafeHrefUrl em links SSR /p/:slug (bloqueia javascript:, vbscript:, data:, //host), escape HTML no SSR, CSP com nonce por requisição e JSX escapado.',
    localEvidence: 'R-148b, R-122, R-126',
    cloudPendingNote: 'Entrega de headers CSP na borda Cloudflare em produção — NÃO EXECUTADO.',
  },
  {
    id: 3,
    code: '03',
    title: 'Cross-Site Request Forgery (CSRF)',
    category: 'Injeção & Borda',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Guarda fail-closed validateCsrfOriginGuard em todas as rotas mutáveis (POST/PUT/PATCH/DELETE) do roteador Edge: bloqueia Origin inválido (403) e Sec-Fetch-Site: cross-site.',
    localEvidence: 'R-148c (cloudOps.test.ts)',
    cloudPendingNote: 'Lista ALLOWED_ORIGINS no domínio final de produção — NÃO EXECUTADO.',
  },
  {
    id: 4,
    code: '04',
    title: 'Server-Side Request Forgery (SSRF)',
    category: 'Injeção & Borda',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Guardas isPrivateOrMetadataHost e assertSafeOutboundHttpsUrl no adapter Supabase, URLs assinadas e JWKS RS256: bloqueiam HTTP puro, localhost, metadados cloud e faixas privadas IPv4/IPv6.',
    localEvidence: 'R-148d (cloudOps.test.ts)',
    cloudPendingNote: 'Regras de saída de rede do Cloudflare Worker publicado — NÃO EXECUTADO.',
  },
  {
    id: 5,
    code: '05',
    title: 'Misconfigured CORS',
    category: 'Injeção & Borda',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'isAllowedCorsOrigin estrito rejeita wildcard *, credenciais embutidas, paths/queries na origem e caracteres de controle/CRLF; inclui Vary: Origin e lista fechada de métodos.',
    localEvidence: 'R-148c, R-117',
    cloudPendingNote: 'Configuração de ALLOWED_ORIGINS no ambiente Cloudflare — NÃO EXECUTADO.',
  },
  {
    id: 6,
    code: '06',
    title: 'Remote Code Execution (RCE)',
    category: 'Injeção & Borda',
    status: 'verified_local',
    statusLabel: 'Verificado Local',
    controlSummary:
      'Zero uso de eval, new Function, shell ou imports Node-only em src/server/*; runtime 100% Web Standard com guarda anti-poluição de protótipo JSON (__proto__/constructor).',
    localEvidence: 'R-148i + auditoria estática',
    cloudPendingNote: 'Execução em V8 Isolate no Cloudflare Worker em nuvem — NÃO EXECUTADO.',
  },
  {
    id: 7,
    code: '07',
    title: 'Prompt Injection',
    category: 'Superfície de IA',
    status: 'zero_surface',
    statusLabel: 'Superfície Zero (Sem LLM)',
    controlSummary:
      'Aplicativo sem chatbot, agente ou chamada a modelo de linguagem em tempo de execução; busca, CareMatch, moderação e regras clínicas (RN-09, CL-17) são 100% determinísticos.',
    localEvidence: 'R-148j (zero runtime LLM)',
    cloudPendingNote: 'Limpeza opcional do pacote não utilizado @google/genai em package.json (Trilha Crítica) — NÃO EXECUTADO.',
  },
  {
    id: 8,
    code: '08',
    title: 'Session Hijacking',
    category: 'Acesso & Sessão',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local · Nuvem pendente',
    controlSummary:
      'Verificação criptográfica Web Crypto de JWT (HS256/RS256) com expiração obrigatória, comparação em tempo constante em tokens de passagem e headers noindex/no-store.',
    localEvidence: 'R-148h, R-131..R-133',
    cloudPendingNote: 'TLS/HSTS final e gestão de sessão no Supabase Auth remoto — NÃO EXECUTADO.',
  },
  {
    id: 9,
    code: '09',
    title: 'Exposed API Keys',
    category: 'Dados & Upload',
    status: 'verified_local',
    statusLabel: 'Verificado Local',
    controlSummary:
      'Varredura de bundle no Gate E5 garante zero segredos de servidor em dist/ (chaves privadas de banco, assinatura JWT/HMAC, gateway de pagamento, mensageria e cron) e nenhum segredo em variáveis VITE_*.',
    localEvidence: 'Gate E5 (SERVER_SECRETS_IN_BUNDLE=0) + R-148j',
    cloudPendingNote: 'Provisionamento de segredos via wrangler secret put — NÃO EXECUTADO.',
  },
  {
    id: 10,
    code: '10',
    title: 'Unauthenticated Endpoints',
    category: 'Acesso & Sessão',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Rotas de avaliação, contestação, denúncia, apelação, ciclo de assinatura (evaluate_grace), unidades PJ e indicação exigem sessão autenticada (authenticatedUserId) com retorno 401/403.',
    localEvidence: 'R-148e, R-130',
    cloudPendingNote: 'Validação com JWT emitido pelo Supabase Auth remoto — NÃO EXECUTADO.',
  },
  {
    id: 11,
    code: '11',
    title: 'Mass Assignment',
    category: 'Dados & Upload',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Contadores e sinalizadores sensíveis derivados no servidor: cota PF 24h do histórico server-side, status de avaliação da conversa real, estorno automático CDC 7d travado e dias restantes limitados.',
    localEvidence: 'R-148f (cloudOps.test.ts)',
    cloudPendingNote: 'Triggers e constraints complementares no Postgres remoto — NÃO EXECUTADO.',
  },
  {
    id: 12,
    code: '12',
    title: 'Unverified Webhooks',
    category: 'Acesso & Sessão',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local · Nuvem pendente',
    controlSummary:
      'Assinatura HMAC-SHA256 em tempo constante, validação estrita de timestamp numérico anti-replay (401 se inválido), limite de 64 KB (413) e idempotência por evento.',
    localEvidence: 'R-148g, R-109..R-112',
    cloudPendingNote: 'Webhooks reais de produção (Asaas e Meta WhatsApp) — NÃO EXECUTADO.',
  },
  {
    id: 13,
    code: '13',
    title: 'Public Storage Buckets',
    category: 'Dados & Upload',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local · Nuvem pendente',
    controlSummary:
      'Cofre evidencias modelado como privado com URL assinada temporária (TTL <= 180s), retenção LGPD automática (30d verificado / 7d rejeitado / 0d anonimizado) e projeção pública A8 sem anexos.',
    localEvidence: 'R-148d, R-120 + suíte QA LGPD',
    cloudPendingNote: 'Auditoria do bucket privado evidencias no Supabase Storage remoto — NÃO EXECUTADO.',
  },
  {
    id: 14,
    code: '14',
    title: 'No Input Validation',
    category: 'Dados & Upload',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Validação fail-closed (422) de enums em disputa de assinatura, papéis PJ e etapas de roteiro; validação de CPF/CNPJ, Coren-SP, telefone E.164, filtro A4 e bloqueio anti-dados clínicos (LGPD Art. 11).',
    localEvidence: 'R-148g, R-148i + 326/326 QA',
    cloudPendingNote: 'Constraints CHECK no banco Supabase remoto — NÃO EXECUTADO.',
  },
  {
    id: 15,
    code: '15',
    title: 'No File Upload Validation',
    category: 'Dados & Upload',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Limite pré-decodificação Base64 antes de alocar memória, teto de 5 MB, allowlist PDF/JPG/PNG, verificação binária de assinatura (magic bytes) e sanitização de nome do arquivo.',
    localEvidence: 'R-148i, R-118',
    cloudPendingNote: 'Política de tamanho/MIME no bucket Supabase Storage remoto — NÃO EXECUTADO.',
  },
  {
    id: 16,
    code: '16',
    title: 'Excessive AI Permissions',
    category: 'Superfície de IA',
    status: 'zero_surface',
    statusLabel: 'Superfície Zero (Sem LLM)',
    controlSummary:
      'Nenhum modelo de IA tem permissão de leitura/escrita no banco, disparo de mensagens, acesso a cobrança ou moderação em produção — zero chamadas autônomas de IA no app.',
    localEvidence: 'R-148j (zero ferramentas LLM)',
    cloudPendingNote: 'Manutenção do isolamento de chaves de IA fora do Cloudflare Worker — NÃO EXECUTADO.',
  },
  {
    id: 17,
    code: '17',
    title: 'Privilege Escalation',
    category: 'Acesso & Sessão',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local',
    controlSummary:
      'Papel PJ imposto pela sessão autoritativa do servidor (padrão restritivo coordenador_unidade), listagem PJ isolada por instituição, revogação familiar restrita ao criador e crédito de indicação restrito ao titular/admin.',
    localEvidence: 'R-148h (cloudOps.test.ts)',
    cloudPendingNote: 'Revisão de policies RLS e roles no Supabase Pro remoto — NÃO EXECUTADO.',
  },
  {
    id: 18,
    code: '18',
    title: 'Authentication Bypass',
    category: 'Acesso & Sessão',
    status: 'hardened_local',
    statusLabel: 'Endurecido Local · Nuvem pendente',
    controlSummary:
      'JWT Web Crypto rejeita algoritmo none, assinatura inválida e token expirado em modo fail-closed; ALLOW_DEMO_RESET=false travado no build de produção; isolamento total entre rotas públicas A8 e rotas privadas.',
    localEvidence: 'R-148e, R-131..R-133 + Gate E5',
    cloudPendingNote: 'Verificação JWT live com JWKS/segredo no worker/index.ts em nuvem — NÃO EXECUTADO.',
  },
];

export const CRITICAL_TRACK_SECURITY_PENDING = [
  {
    area: 'Supabase Pro (sa-east-1)',
    files: 'infra/supabase/migrations/0001..0003.sql',
    item: 'Aplicar migrations em produção, rodar tabela_aberta.sql, executar suíte pgTAP de RLS e validar bucket privado evidencias.',
    status: 'NÃO EXECUTADO',
  },
  {
    area: 'Cloudflare Worker & Segredos',
    files: 'worker/index.ts · wrangler.toml',
    item: 'Publicar Worker em nuvem, injetar segredos server-side (wrangler secret put), configurar ALLOWED_ORIGINS, WAF e rate limit distribuído.',
    status: 'NÃO EXECUTADO',
  },
  {
    area: 'Integrações & Dependências',
    files: 'package.json · webhooks Asaas/Meta',
    item: 'Ativar webhooks reais com HMAC de produção e avaliar remoção opcional dos pacotes de template não usados (@google/genai, express) sob autorização de Trilha Crítica.',
    status: 'NÃO EXECUTADO',
  },
] as const;
