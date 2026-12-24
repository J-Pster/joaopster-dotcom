import type { Lang } from '../i18n/ui';

type Localized = Readonly<Record<Lang, string>>;

/** A tool or product name reads the same in every language; a concept is translated. */
export type Skill = string | Localized;

export interface SkillArea {
  readonly label: Localized;
  readonly skills: readonly Skill[];
}

export interface SkillGroup {
  readonly id: string;
  readonly shortTitle: Localized;
  readonly title: Localized;
  readonly summary: Localized;
  readonly areas: readonly SkillArea[];
}

export interface SkillGraphCluster {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly summary: string;
  readonly colorVar: string;
}

export interface SkillGraphNode {
  readonly id: string;
  readonly label: string;
  readonly cluster: string;
  readonly area: string;
  readonly core: 1 | 2 | 3;
  readonly searchText: string;
}

export interface SkillGraphData {
  readonly clusters: readonly SkillGraphCluster[];
  readonly nodes: readonly SkillGraphNode[];
  readonly edges: readonly (readonly [string, string])[];
}

const l = (pt: string, en: string, es: string): Localized => ({ pt, en, es });

export function skillName(skill: Skill, lang: Lang): string {
  return typeof skill === 'string' ? skill : skill[lang];
}

/** Stable English slug used to deduplicate skills and connect cross-domain edges across locales. */
export function skillSlug(skill: Skill): string {
  return skillName(skill, 'en')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A skill listed under two groups (Cognito, AWS WAF, Tauri 2) counts once. */
export function countUniqueSkills(lang: Lang): number {
  return new Set(
    skillGroups.flatMap((group) => group.areas.flatMap((area) => area.skills.map((skill) => skillName(skill, lang)))),
  ).size;
}

export const skillGroups: readonly SkillGroup[] = [
  {
    id: 'aws',
    shortTitle: l('AWS & Nuvem', 'Cloud & AWS', 'AWS y Nube'),
    title: l('Infraestrutura em nuvem (AWS)', 'Cloud infrastructure (AWS)', 'Infraestructura en la nube (AWS)'),
    summary: l(
      'Arquitetura na AWS que eu projetei e opero em produção, toda definida como código.',
      'AWS architecture I designed and run in production, all defined as code.',
      'Arquitectura en AWS que diseñé y opero en producción, toda definida como código.',
    ),
    areas: [
      {
        label: l('Computação e containers', 'Compute and containers', 'Cómputo y contenedores'),
        skills: ['ECS Fargate', 'AWS Lambda', 'Auto Scaling', 'ECR', 'Docker', 'Serverless'],
      },
      {
        label: l('Rede e entrega', 'Networking and delivery', 'Red y entrega'),
        skills: ['VPC', 'Subnets', 'Security Groups', 'NAT', 'VPC Endpoints', 'API Gateway', 'CloudFront', 'Route 53'],
      },
      {
        label: l('Mensageria e eventos', 'Messaging and events', 'Mensajería y eventos'),
        skills: ['SQS', 'SNS', 'EventBridge', 'EventBridge Scheduler', 'Step Functions'],
      },
      {
        label: l('Dados e armazenamento', 'Data and storage', 'Datos y almacenamiento'),
        skills: ['RDS PostgreSQL', 'S3', 'ElastiCache (Redis)'],
      },
      {
        label: l('Identidade, criptografia e segredos', 'Identity, encryption and secrets', 'Identidad, cifrado y secretos'),
        skills: [l('IAM com menor privilégio', 'IAM least privilege', 'IAM con mínimo privilegio'), 'Cognito', 'KMS', 'Secrets Manager', 'AWS WAF'],
      },
      {
        label: l('Infraestrutura como código e CI/CD', 'Infrastructure as code and CI/CD', 'Infraestructura como código y CI/CD'),
        skills: ['OpenTofu', 'AWS CDK (TypeScript)', 'CodePipeline', 'CodeBuild', 'GitHub Actions'],
      },
      {
        label: l('Observabilidade e operação', 'Observability and operations', 'Observabilidad y operación'),
        skills: ['CloudWatch', 'X-Ray', 'Sentry', l('Controle de custo de nuvem', 'Cloud cost control', 'Control de costos de nube')],
      },
      {
        label: l('Outras nuvens e plataformas', 'Other clouds and platforms', 'Otras nubes y plataformas'),
        skills: ['Cloudflare Workers & R2', 'Google Cloud', 'Firebase', 'Azure', 'DigitalOcean', 'Cloudflare'],
      },
    ],
  },
  {
    id: 'architecture',
    shortTitle: l('Backend & Arq', 'Backend & Arch', 'Backend y Arq'),
    title: l('Engenharia e arquitetura de software', 'Software engineering and architecture', 'Ingeniería y arquitectura de software'),
    summary: l(
      'Arquitetura escolhida pelos trade-offs de cada produto, com backend tipado e testes automatizados.',
      'Architecture chosen by the trade-offs of each product, with typed backends and automated tests.',
      'Arquitectura elegida por los trade-offs de cada producto, con backends tipados y pruebas automatizadas.',
    ),
    areas: [
      {
        label: l('Estilos de arquitetura', 'Architecture styles', 'Estilos de arquitectura'),
        skills: [
          l('Monólito modular', 'Modular monolith', 'Monolito modular'),
          l('Microsserviços', 'Microservices', 'Microservicios'),
          l('Arquitetura orientada a eventos', 'Event-driven architecture', 'Arquitectura orientada a eventos'),
          'Serverless',
        ],
      },
      {
        label: l('Design e padrões', 'Design and patterns', 'Diseño y patrones'),
        skills: [
          'Domain-Driven Design',
          'Clean Architecture',
          l('Arquitetura hexagonal (ports and adapters)', 'Hexagonal architecture (ports and adapters)', 'Arquitectura hexagonal (ports and adapters)'),
          'SOLID',
          'GRASP',
          'GoF Design Patterns',
          'Enterprise Integration Patterns',
        ],
      },
      {
        label: l('Backend', 'Backend', 'Backend'),
        skills: ['Node.js', 'NestJS', 'Express', 'TypeORM', 'Django'],
      },
      {
        label: l('APIs e comunicação', 'APIs and communication', 'APIs y comunicación'),
        skills: [
          'REST',
          'WebSocket',
          l('Mensageria assíncrona', 'Async messaging', 'Mensajería asíncrona'),
          l('Idempotência', 'Idempotency', 'Idempotencia'),
          'Webhooks',
        ],
      },
      {
        label: l('Dados', 'Data', 'Datos'),
        skills: [
          'PostgreSQL',
          'Redis',
          'SQL',
          l('Modelagem de dados relacional', 'Relational data modeling', 'Modelado de datos relacional'),
          l('Migrations seguras', 'Safe migrations', 'Migraciones seguras'),
        ],
      },
      {
        label: l('Testes e qualidade', 'Testing and quality', 'Pruebas y calidad'),
        skills: [
          'Jest',
          'Playwright',
          l('Testes unitários, de integração e end-to-end', 'Unit, integration and end-to-end tests', 'Pruebas unitarias, de integración y end-to-end'),
          'Code review',
          l('Segurança de tipos', 'Type safety', 'Seguridad de tipos'),
        ],
      },
    ],
  },
  {
    id: 'languages',
    shortTitle: l('Linguagens', 'Languages', 'Lenguajes'),
    title: l('Linguagens de programação', 'Programming languages', 'Lenguajes de programación'),
    summary: l(
      'TypeScript é a principal, de ponta a ponta. Rust, Python e as outras entram quando o projeto pede.',
      'TypeScript is the main one, end to end. Rust, Python and the others come in when a project needs them.',
      'TypeScript es el principal, de punta a punta. Rust, Python y los otros entran cuando el proyecto lo pide.',
    ),
    areas: [
      {
        label: l('Principais', 'Main', 'Principales'),
        skills: ['TypeScript', 'JavaScript', 'Rust', 'SQL'],
      },
      {
        label: l('Também uso', 'Also used', 'También uso'),
        skills: ['Python', 'Bash / Shell', 'C# (.NET)', 'PHP', 'Kotlin', 'HTML', 'CSS', 'SCSS'],
      },
    ],
  },
  {
    id: 'frontend',
    shortTitle: l('Frontend & UI', 'Frontend & UI', 'Frontend y UI'),
    title: l('Frontend, mobile e desktop', 'Frontend, mobile and desktop', 'Frontend, mobile y desktop'),
    summary: l(
      'Apps web, iOS, Android, TV e desktop, incluindo design systems e modernização de frontends legados.',
      'Web, iOS, Android, TV and desktop apps, including design systems and modernization of legacy frontends.',
      'Apps web, iOS, Android, TV y desktop, incluidos design systems y modernización de frontends legacy.',
    ),
    areas: [
      {
        label: l('Web', 'Web', 'Web'),
        skills: ['Angular', 'React', 'Next.js', 'Vue', 'Astro', 'Three.js / WebGL', 'Vanilla JavaScript'],
      },
      {
        label: l('Mobile', 'Mobile', 'Mobile'),
        skills: [
          'React Native',
          'Expo',
          l('Atualizações over-the-air', 'Over-the-air updates', 'Actualizaciones over-the-air'),
          'iOS',
          'Android',
          'Flutter',
        ],
      },
      {
        label: l('Desktop', 'Desktop', 'Desktop'),
        skills: ['Tauri 2', 'Electron'],
      },
      {
        label: l('Interface e design', 'Interface and design', 'Interfaz y diseño'),
        skills: [
          'Design systems',
          'Atomic Design',
          'Figma',
          l('Modernização de frontends legados', 'Legacy frontend modernization', 'Modernización de frontends legacy'),
        ],
      },
      {
        label: l('Performance e SEO', 'Performance and SEO', 'Rendimiento y SEO'),
        skills: [l('SEO técnico', 'Technical SEO', 'SEO técnico'), 'Core Web Vitals'],
      },
    ],
  },
  {
    id: 'ai',
    shortTitle: l('IA Produção', 'AI in Prod', 'IA en Prod'),
    title: l('IA em produção', 'AI in production', 'IA en producción'),
    summary: l(
      'Funcionalidades de IA rodando com usuários reais: voz, documentos, busca e classificação.',
      'AI features running with real users: voice, documents, search and classification.',
      'Funcionalidades de IA funcionando con usuarios reales: voz, documentos, búsqueda y clasificación.',
    ),
    areas: [
      {
        label: l('Voz e áudio', 'Voice and audio', 'Voz y audio'),
        skills: [
          l('Agentes de voz em tempo real', 'Real-time voice agents', 'Agentes de voz en tiempo real'),
          'Gemini Live API',
          'Twilio Voice',
          'ElevenLabs',
          'Whisper & Parakeet',
          l('Transcrição de áudio', 'Audio transcription', 'Transcripción de audio'),
          l('Atas de reunião automáticas', 'Automatic meeting minutes', 'Actas de reunión automáticas'),
        ],
      },
      {
        label: l('Documentos, imagem e vídeo', 'Documents, image and video', 'Documentos, imagen y video'),
        skills: [
          'Gemini multimodal',
          'Google Cloud Vision OCR',
          l('Processamento de documentos', 'Document processing', 'Procesamiento de documentos'),
          'FFmpeg',
          l('Detecção de rosto e de quem fala', 'Face and active speaker detection', 'Detección de rostro y de quien habla'),
        ],
      },
      {
        label: l('Modelos e APIs', 'Models and APIs', 'Modelos y APIs'),
        skills: ['Anthropic Claude API', 'Google Gemini', 'LangChain'],
      },
      {
        label: l('Busca e recuperação', 'Search and retrieval', 'Búsqueda y recuperación'),
        skills: [
          'RAG',
          'Embeddings',
          l('Busca semântica', 'Semantic search', 'Búsqueda semántica'),
          'Grounding',
        ],
      },
      {
        label: l('LLMs no fluxo do produto', 'LLMs in the product flow', 'LLMs en el flujo del producto'),
        skills: [
          l('Classificação e roteamento com LLM', 'LLM classification and routing', 'Clasificación y enrutamiento con LLM'),
          l('Matching de entidades', 'Entity matching', 'Matching de entidades'),
          'Prompt engineering',
          l('Pipelines de várias etapas', 'Multi-step pipelines', 'Pipelines de varias etapas'),
          'Tool use',
          l('Saída estruturada em JSON tipado', 'Structured output as typed JSON', 'Salida estructurada en JSON tipado'),
          l('Confiança por campo', 'Per-field confidence', 'Confianza por campo'),
        ],
      },
      {
        label: l('Confiabilidade e custo', 'Reliability and cost', 'Confiabilidad y costo'),
        skills: [
          'Guardrails',
          l('Determinismo', 'Determinism', 'Determinismo'),
          l('Controle de custo de modelos', 'Model cost control', 'Control de costo de modelos'),
        ],
      },
    ],
  },
  {
    id: 'ai-engineering',
    shortTitle: l('Agentes IA', 'AI Agents', 'Agentes IA'),
    title: l('Engenharia com IA', 'AI engineering workflow', 'Ingeniería con IA'),
    summary: l(
      'Como eu trabalho com agentes no dia a dia: especificação primeiro, orquestração multi-agente e gates determinísticos.',
      'How I work with agents day to day: spec first, multi-agent orchestration and deterministic verification gates.',
      'Cómo trabajo con agentes en el día a día: especificación primero, orquestación multi-agente y gates determinísticos.',
    ),
    areas: [
      {
        label: l('Método', 'Method', 'Método'),
        skills: [
          'Spec-driven development',
          l('Orquestração multi-agente', 'Multi-agent orchestration', 'Orquestación multi-agente'),
          l('Workflows agênticos', 'Agentic workflows', 'Workflows agénticos'),
          l('Skills, rules e hooks', 'Skills, rules and hooks', 'Skills, rules y hooks'),
          l('Servidores MCP', 'MCP servers', 'Servidores MCP'),
          l('Gates determinísticos de UI e lint', 'Deterministic UI and lint gates', 'Gates determinísticos de UI y lint'),
        ],
      },
      {
        label: l('Ferramentas', 'Tools', 'Herramientas'),
        skills: ['Claude Code', 'Codex', 'Gemini CLI / Antigravity', 'Serena', 'Context7', 'Exa', 'ai-memory'],
      },
    ],
  },
  {
    id: 'integrations',
    shortTitle: l('Integrações', 'FinTech & APIs', 'Integraciones'),
    title: l('Integração de sistemas e automação', 'Systems integration and automation', 'Integración de sistemas y automatización'),
    summary: l(
      'Integrações com plataformas de terceiros e jobs que precisam rodar certo mesmo quando algo falha.',
      'Integrations with third-party platforms and jobs that have to run correctly even when something fails.',
      'Integraciones con plataformas de terceros y jobs que tienen que funcionar bien incluso cuando algo falla.',
    ),
    areas: [
      {
        label: l('Pagamentos e finanças', 'Payments and finance', 'Pagos y finanzas'),
        skills: ['Stripe', 'Stripe Connect', 'ACH', 'QuickBooks Online', 'QuickBooks Desktop', 'Xero', 'Open Finance (Pluggy)', 'Wise'],
      },
      {
        label: l('Comunicação', 'Communication', 'Comunicación'),
        skills: [
          'Twilio (voice, SMS)',
          l('E-mail', 'Email', 'Email'),
          l('Notificações push', 'Push notifications', 'Notificaciones push'),
          l('Processamento de e-mails recebidos', 'Inbound email processing', 'Procesamiento de emails entrantes'),
        ],
      },
      {
        label: l('Hardware e outras APIs', 'Hardware and other APIs', 'Hardware y otras APIs'),
        skills: [
          l('Integrações de hardware', 'Hardware integrations', 'Integraciones de hardware'),
          l('APIs de terceiros', 'Third-party APIs', 'APIs de terceros'),
        ],
      },
      {
        label: l('Confiabilidade', 'Reliability', 'Confiabilidad'),
        skills: [
          l('Webhooks com validação de assinatura', 'Webhooks with signature validation', 'Webhooks con validación de firma'),
          l('Jobs agendados', 'Scheduled jobs', 'Jobs programados'),
          l('Orquestração serverless', 'Serverless orchestration', 'Orquestación serverless'),
          l('Retries e dead-letter queues', 'Retries and dead-letter queues', 'Retries y dead-letter queues'),
          l('Sincronização idempotente', 'Idempotent sync', 'Sincronización idempotente'),
          l('Replay seguro', 'Replay safety', 'Replay seguro'),
          l('Reconciliação de dados', 'Data reconciliation', 'Conciliación de datos'),
        ],
      },
    ],
  },
  {
    id: 'security',
    shortTitle: l('Segurança', 'Security', 'Seguridad'),
    title: l('Segurança', 'Security', 'Seguridad'),
    summary: l(
      'Autenticação, autorização, criptografia pós-quântica e proteção de dados pensadas desde o desenho do sistema.',
      'Authentication, authorization, post-quantum encryption and data protection planned from the system design onward.',
      'Autenticación, autorización, cifrado poscuántico y protección de datos pensadas desde el diseño del sistema.',
    ),
    areas: [
      {
        label: l('Autenticação', 'Authentication', 'Autenticación'),
        skills: [
          'Cognito',
          'JWT',
          l('Revogação de tokens', 'Token revocation', 'Revocación de tokens'),
          l('Autenticação assinada entre serviços (IAM)', 'Signed service-to-service auth (IAM)', 'Autenticación firmada entre servicios (IAM)'),
        ],
      },
      {
        label: l('Autorização', 'Authorization', 'Autorización'),
        skills: [
          l('Controle de acesso por perfil (RBAC)', 'Role-based access control (RBAC)', 'Control de acceso por rol (RBAC)'),
          l('Prevenção de escalada de privilégio', 'Privilege escalation prevention', 'Prevención de escalada de privilegios'),
          l('Prevenção de IDOR', 'IDOR prevention', 'Prevención de IDOR'),
        ],
      },
      {
        label: l('Revisão e proteção de APIs', 'Reviews and API protection', 'Revisión y protección de APIs'),
        skills: [
          'Threat modeling',
          'OWASP',
          'AWS WAF',
          'Rate limiting',
          l('Defesa contra força bruta', 'Brute-force defense', 'Defensa contra fuerza bruta'),
        ],
      },
      {
        label: l('Dados e criptografia', 'Data and encryption', 'Datos y cifrado'),
        skills: [
          l('Criptografia por campo com KMS', 'Field-level encryption with KMS', 'Cifrado por campo con KMS'),
          'Post-Quantum Vault (ML-KEM)',
          l('Gestão de segredos', 'Secrets management', 'Gestión de secretos'),
          l('Mascaramento de dados', 'Data masking', 'Enmascaramiento de datos'),
          l('Trilhas de auditoria', 'Audit trails', 'Registros de auditoría'),
          l('Integridade sob concorrência', 'Data integrity under concurrency', 'Integridad bajo concurrencia'),
        ],
      },
    ],
  },
  {
    id: 'systems',
    shortTitle: l('Linux & Sistemas', 'Linux & Systems', 'Linux y Sistemas'),
    title: l('Linux, sistemas e apps local-first', 'Linux, systems and local-first apps', 'Linux, sistemas y apps local-first'),
    summary: l(
      'Utilitários nativos no Linux, Wayland, virtualização com isolamento de rede e ferramentas que rodo todo dia.',
      'Native Linux utilities, Wayland, network-isolated virtualization and local-first tools I run daily.',
      'Utilidades nativas en Linux, Wayland, virtualización con aislamiento de red y herramientas local-first que uso a diario.',
    ),
    areas: [
      {
        label: l('Desktop Linux e sistema', 'Linux desktop and system', 'Desktop Linux y sistema'),
        skills: ['Wayland', 'GTK4 & Libadwaita', 'systemd', 'LUKS2 + FIDO2'],
      },
      {
        label: l('Virtualização e vídeo', 'Virtualization and video', 'Virtualización y video'),
        skills: ['QEMU / KVM & Whonix', 'MediaPipe & OBS', 'Tauri 2'],
      },
    ],
  },
  {
    id: 'leadership',
    shortTitle: l('Liderança', 'Leadership', 'Liderazgo'),
    title: l('Liderança técnica e entrega', 'Technical leadership and delivery', 'Liderazgo técnico y entrega'),
    summary: l(
      'Do MVP à produção, com responsabilidade pela arquitetura, pela infraestrutura e pelo código.',
      'From MVP to production, owning the architecture, the infrastructure and the code.',
      'Del MVP a producción, con responsabilidad por la arquitectura, la infraestructura y el código.',
    ),
    areas: [
      {
        label: l('Produto e decisões', 'Product and decisions', 'Producto y decisiones'),
        skills: [
          l('Responsabilidade ponta a ponta', 'End-to-end ownership', 'Responsabilidad de punta a punta'),
          l('Do MVP à produção', 'MVP to production', 'Del MVP a producción'),
          l('Necessidade de negócio em decisão técnica', 'Business needs into technical decisions', 'Necesidades de negocio en decisiones técnicas'),
          l('Gestão de dívida técnica', 'Technical debt management', 'Gestión de deuda técnica'),
        ],
      },
      {
        label: l('Operação', 'Operations', 'Operación'),
        skills: [
          l('Monitoramento', 'Monitoring', 'Monitoreo'),
          l('Resposta a incidentes', 'Incident response', 'Respuesta a incidentes'),
          l('Confiabilidade', 'Reliability', 'Confiabilidad'),
        ],
      },
      {
        label: l('Pessoas', 'People', 'Personas'),
        skills: [
          l('Contratação de desenvolvedores', 'Hiring developers', 'Contratación de desarrolladores'),
          l('Liderança de times de até 8 pessoas', 'Leading teams of up to 8 people', 'Liderazgo de equipos de hasta 8 personas'),
          l('Ensino e mentoria (mais de 100 alunos)', 'Teaching and mentoring (100+ students)', 'Enseñanza y mentoría (más de 100 alumnos)'),
        ],
      },
      {
        label: l('Processo e ferramentas', 'Process and tools', 'Proceso y herramientas'),
        skills: ['Scrum', 'Kanban', 'Git', 'Git Flow', 'GitHub', 'Bitbucket', 'Jira', 'Linear'],
      },
    ],
  },
  {
    id: 'spoken-languages',
    shortTitle: l('Idiomas', 'Spoken', 'Idiomas'),
    title: l('Idiomas', 'Languages', 'Idiomas'),
    summary: l('Trabalho em inglês com empresas dos Estados Unidos.', 'I work in English with US companies.', 'Trabajo en inglés con empresas de Estados Unidos.'),
    areas: [
      {
        label: l('Fluência', 'Proficiency', 'Nivel'),
        skills: [
          l('Português (nativo)', 'Portuguese (native)', 'Portugués (nativo)'),
          l('Inglês (fluente)', 'English (fluent)', 'Inglés (fluido)'),
          l('Espanhol (básico)', 'Spanish (basic)', 'Español (básico)'),
        ],
      },
    ],
  },
];

// Core tier determines visual node prominence and which flagship labels render at default zoom.
const CORE_TIER_3 = new Set([
  'typescript',
  'rust',
  'angular',
  'react',
  'react-native',
  'figma',
  'design-systems',
  'node-js',
  'nestjs',
  'postgresql',
  'event-driven-architecture',
  'ecs-fargate',
  'aws-lambda',
  'docker',
  'sqs',
  'rds-postgresql',
  'opentofu',
  'anthropic-claude-api',
  'google-gemini',
  'real-time-voice-agents',
  'rag',
  'guardrails',
  'claude-code',
  'multi-agent-orchestration',
  'agentic-workflows',
  'skills-rules-and-hooks',
  'stripe',
  'cognito',
  'role-based-access-control-rbac',
  'wayland',
  'tauri-2',
  'end-to-end-ownership',
  'leading-teams-of-up-to-8-people',
  'english-fluent',
]);

const CORE_TIER_2 = new Set([
  'javascript',
  'sql',
  'python',
  'bash-shell',
  'next-js',
  'astro',
  'expo',
  'electron',
  'core-web-vitals',
  'legacy-frontend-modernization',
  'typeorm',
  'redis',
  'domain-driven-design',
  'clean-architecture',
  'hexagonal-architecture-ports-and-adapters',
  'modular-monolith',
  'microservices',
  'rest',
  'websocket',
  'idempotency',
  'safe-migrations',
  'jest',
  'playwright',
  'vpc',
  'api-gateway',
  'cloudfront',
  'eventbridge',
  'step-functions',
  's3',
  'aws-cdk-typescript',
  'codepipeline',
  'github-actions',
  'cloudwatch',
  'sentry',
  'cloudflare-workers-r2',
  'google-cloud',
  'gemini-live-api',
  'gemini-multimodal',
  'whisper-parakeet',
  'ffmpeg',
  'embeddings',
  'tool-use',
  'structured-output-as-typed-json',
  'spec-driven-development',
  'mcp-servers',
  'deterministic-ui-and-lint-gates',
  'codex',
  'gemini-cli-antigravity',
  'stripe-connect',
  'quickbooks-online',
  'twilio-voice-sms',
  'webhooks-with-signature-validation',
  'retries-and-dead-letter-queues',
  'data-reconciliation',
  'iam-least-privilege',
  'jwt',
  'kms',
  'secrets-manager',
  'aws-waf',
  'owasp',
  'threat-modeling',
  'post-quantum-vault-ml-kem',
  'gtk4-libadwaita',
  'qemu-kvm-whonix',
  'systemd',
  'mvp-to-production',
  'incident-response',
  'teaching-and-mentoring-100-students',
]);

// Curated cross-domain relationships so clicking or searching any key skill illuminates real production connections.
const CURATED_EDGES: readonly (readonly [string, string])[] = [
  // Languages <-> Stacks
  ['typescript', 'nestjs'],
  ['typescript', 'angular'],
  ['typescript', 'react'],
  ['typescript', 'aws-cdk-typescript'],
  ['typescript', 'playwright'],
  ['typescript', 'claude-code'],
  ['typescript', 'type-safety'],
  ['javascript', 'node-js'],
  ['javascript', 'vanilla-javascript'],
  ['javascript', 'astro'],
  ['rust', 'tauri-2'],
  ['rust', 'wayland'],
  ['rust', 'whisper-parakeet'],
  ['rust', 'post-quantum-vault-ml-kem'],
  ['python', 'django'],
  ['python', 'gtk4-libadwaita'],
  ['python', 'ffmpeg'],
  ['python', 'whisper-parakeet'],
  ['python', 'rag'],
  ['sql', 'postgresql'],
  ['sql', 'typeorm'],
  ['sql', 'safe-migrations'],
  ['bash-shell', 'systemd'],
  ['bash-shell', 'luks2-fido2'],
  ['bash-shell', 'docker'],
  ['kotlin', 'android'],
  ['php', 'legacy-frontend-modernization'],
  ['css', 'design-systems'],
  ['scss', 'design-systems'],

  // Frontend & Design <-> Backend / Infra / AI
  ['figma', 'design-systems'],
  ['figma', 'atomic-design'],
  ['figma', 'react'],
  ['figma', 'angular'],
  ['figma', 'css'],
  ['design-systems', 'atomic-design'],
  ['design-systems', 'angular'],
  ['design-systems', 'react'],
  ['design-systems', 'deterministic-ui-and-lint-gates'],
  ['angular', 'nestjs'],
  ['angular', 'playwright'],
  ['angular', 'core-web-vitals'],
  ['angular', 'sentry'],
  ['react', 'next-js'],
  ['react', 'react-native'],
  ['react', 'playwright'],
  ['astro', 'cloudflare-workers-r2'],
  ['astro', 'technical-seo'],
  ['astro', 'core-web-vitals'],
  ['react-native', 'expo'],
  ['react-native', 'ios'],
  ['react-native', 'android'],
  ['react-native', 'push-notifications'],
  ['three-js-webgl', 'mediapipe-obs'],
  ['electron', 'node-js'],
  ['electron', 'ffmpeg'],
  ['tauri-2', 'wayland'],
  ['tauri-2', 'typescript'],
  ['core-web-vitals', 'cloudfront'],

  // Backend & Architecture <-> AWS / FinTech / Security
  ['node-js', 'nestjs'],
  ['node-js', 'ecs-fargate'],
  ['node-js', 'aws-lambda'],
  ['nestjs', 'typeorm'],
  ['nestjs', 'postgresql'],
  ['nestjs', 'sqs'],
  ['nestjs', 'cognito'],
  ['nestjs', 'jest'],
  ['nestjs', 'sentry'],
  ['postgresql', 'rds-postgresql'],
  ['postgresql', 'typeorm'],
  ['postgresql', 'safe-migrations'],
  ['postgresql', 'audit-trails'],
  ['redis', 'elasticache-redis'],
  ['redis', 'aws-waf'],
  ['redis', 'websocket'],
  ['event-driven-architecture', 'sqs'],
  ['event-driven-architecture', 'sns'],
  ['event-driven-architecture', 'eventbridge'],
  ['event-driven-architecture', 'idempotency'],
  ['event-driven-architecture', 'retries-and-dead-letter-queues'],
  ['microservices', 'ecs-fargate'],
  ['microservices', 'event-driven-architecture'],
  ['modular-monolith', 'domain-driven-design'],
  ['modular-monolith', 'nestjs'],
  ['rest', 'api-gateway'],
  ['rest', 'webhooks'],
  ['websocket', 'real-time-voice-agents'],
  ['idempotency', 'stripe'],
  ['idempotency', 'webhooks-with-signature-validation'],
  ['idempotency', 'idempotent-sync'],
  ['safe-migrations', 'codepipeline'],

  // AWS <-> Security / Observability / AI
  ['ecs-fargate', 'docker'],
  ['ecs-fargate', 'vpc'],
  ['ecs-fargate', 'opentofu'],
  ['ecs-fargate', 'secrets-manager'],
  ['aws-lambda', 'api-gateway'],
  ['aws-lambda', 'sqs'],
  ['aws-lambda', 'eventbridge'],
  ['aws-lambda', 'step-functions'],
  ['opentofu', 'vpc'],
  ['opentofu', 'rds-postgresql'],
  ['opentofu', 'aws-cdk-typescript'],
  ['opentofu', 'iam-least-privilege'],
  ['api-gateway', 'cognito'],
  ['api-gateway', 'aws-waf'],
  ['cloudfront', 's3'],
  ['cloudfront', 'aws-waf'],
  ['rds-postgresql', 'vpc'],
  ['rds-postgresql', 'kms'],
  ['s3', 'kms'],
  ['s3', 'document-processing'],
  ['step-functions', 'multi-step-pipelines'],
  ['cloudwatch', 'sentry'],
  ['cloudwatch', 'incident-response'],
  ['cloud-cost-control', 'model-cost-control'],
  ['github-actions', 'codepipeline'],
  ['github-actions', 'agentic-workflows'],
  ['google-cloud', 'google-gemini'],
  ['google-cloud', 'google-cloud-vision-ocr'],

  // AI in Production & AI Engineering
  ['anthropic-claude-api', 'claude-code'],
  ['anthropic-claude-api', 'tool-use'],
  ['anthropic-claude-api', 'structured-output-as-typed-json'],
  ['anthropic-claude-api', 'guardrails'],
  ['google-gemini', 'gemini-multimodal'],
  ['google-gemini', 'gemini-live-api'],
  ['google-gemini', 'rag'],
  ['real-time-voice-agents', 'gemini-live-api'],
  ['real-time-voice-agents', 'twilio-voice'],
  ['real-time-voice-agents', 'twilio-voice-sms'],
  ['real-time-voice-agents', 'elevenlabs'],
  ['whisper-parakeet', 'audio-transcription'],
  ['document-processing', 'google-cloud-vision-ocr'],
  ['document-processing', 'gemini-multimodal'],
  ['document-processing', 'structured-output-as-typed-json'],
  ['rag', 'embeddings'],
  ['rag', 'semantic-search'],
  ['rag', 'postgresql'],
  ['structured-output-as-typed-json', 'type-safety'],
  ['llm-classification-and-routing', 'inbound-email-processing'],
  ['claude-code', 'codex'],
  ['claude-code', 'gemini-cli-antigravity'],
  ['claude-code', 'multi-agent-orchestration'],
  ['claude-code', 'agentic-workflows'],
  ['claude-code', 'skills-rules-and-hooks'],
  ['claude-code', 'mcp-servers'],
  ['multi-agent-orchestration', 'agentic-workflows'],
  ['multi-agent-orchestration', 'post-quantum-vault-ml-kem'],
  ['multi-agent-orchestration', 'mcp-servers'],
  ['mcp-servers', 'tool-use'],
  ['skills-rules-and-hooks', 'deterministic-ui-and-lint-gates'],
  ['deterministic-ui-and-lint-gates', 'guardrails'],

  // Integrations & Security
  ['stripe', 'stripe-connect'],
  ['stripe', 'ach'],
  ['stripe', 'webhooks-with-signature-validation'],
  ['stripe', 'data-reconciliation'],
  ['stripe', 'nestjs'],
  ['quickbooks-online', 'quickbooks-desktop'],
  ['quickbooks-online', 'xero'],
  ['quickbooks-online', 'data-reconciliation'],
  ['open-finance-pluggy', 'wise'],
  ['retries-and-dead-letter-queues', 'sqs'],
  ['cognito', 'jwt'],
  ['cognito', 'role-based-access-control-rbac'],
  ['role-based-access-control-rbac', 'idor-prevention'],
  ['role-based-access-control-rbac', 'owasp'],
  ['kms', 'field-level-encryption-with-kms'],
  ['kms', 'post-quantum-vault-ml-kem'],
  ['owasp', 'threat-modeling'],

  // Linux & Systems
  ['wayland', 'gtk4-libadwaita'],
  ['wayland', 'systemd'],
  ['wayland', 'luks2-fido2'],
  ['gtk4-libadwaita', 'qemu-kvm-whonix'],
  ['systemd', 'ffmpeg'],
  ['mediapipe-obs', 'python'],

  // Leadership & Spoken Languages
  ['end-to-end-ownership', 'mvp-to-production'],
  ['end-to-end-ownership', 'opentofu'],
  ['end-to-end-ownership', 'leading-teams-of-up-to-8-people'],
  ['end-to-end-ownership', 'english-fluent'],
  ['technical-debt-management', 'legacy-frontend-modernization'],
  ['leading-teams-of-up-to-8-people', 'teaching-and-mentoring-100-students'],
  ['english-fluent', 'leading-teams-of-up-to-8-people'],
];

/** Builds the deduplicated neural graph data (clusters, nodes, and zero-orphan edges) for a locale. */
export function buildSkillGraph(lang: Lang): SkillGraphData {
  const clusters: SkillGraphCluster[] = skillGroups.map((group) => ({
    id: group.id,
    name: group.title[lang],
    shortName: group.shortTitle[lang],
    summary: group.summary[lang],
    colorVar: `--color-skill-${group.id}`,
  }));

  const nodeMap = new Map<string, SkillGraphNode>();
  const clusterHubs = new Map<string, string>();
  const areaNodeIds: { clusterId: string; ids: string[] }[] = [];

  for (const group of skillGroups) {
    for (const area of group.areas) {
      const idsInArea: string[] = [];
      for (const skill of area.skills) {
        const id = skillSlug(skill);
        idsInArea.push(id);
        if (!nodeMap.has(id)) {
          const localized = skillName(skill, lang);
          const english = skillName(skill, 'en');
          const core: 1 | 2 | 3 = CORE_TIER_3.has(id) ? 3 : CORE_TIER_2.has(id) ? 2 : 1;
          nodeMap.set(id, {
            id,
            label: localized,
            cluster: group.id,
            area: area.label[lang],
            core,
            searchText: `${localized} ${english} ${area.label[lang]} ${group.title[lang]} ${group.shortTitle[lang]}`.toLowerCase(),
          });
          if (!clusterHubs.has(group.id) || core === 3) {
            const currentHubId = clusterHubs.get(group.id);
            const currentHub = currentHubId ? nodeMap.get(currentHubId) : undefined;
            if (!currentHub || core > currentHub.core) {
              clusterHubs.set(group.id, id);
            }
          }
        }
      }
      areaNodeIds.push({ clusterId: group.id, ids: idsInArea });
    }
  }

  const edgeSet = new Set<string>();
  const edges: [string, string][] = [];
  const addEdge = (a: string, b: string) => {
    if (a === b || !nodeMap.has(a) || !nodeMap.has(b)) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push([a, b]);
    }
  };

  for (const [a, b] of CURATED_EDGES) {
    addEdge(a, b);
  }

  // Ensure every node is connected to its area anchor and every area links into its cluster hub.
  for (const { clusterId, ids } of areaNodeIds) {
    const valid = ids.filter((id) => nodeMap.has(id));
    if (valid.length === 0) continue;
    const anchor = valid.reduce((best, id) => ((nodeMap.get(id)?.core ?? 1) > (nodeMap.get(best)?.core ?? 1) ? id : best), valid[0]);
    const clusterHub = clusterHubs.get(clusterId);
    if (clusterHub) addEdge(clusterHub, anchor);
    for (const id of valid) {
      if (id !== anchor) addEdge(anchor, id);
    }
  }

  return {
    clusters,
    nodes: Array.from(nodeMap.values()),
    edges,
  };
}
