import type { Lang } from '../i18n/ui';

export type RepoCategory = 'tooling' | 'systems' | 'contributions';

export interface OpenSourceRepo {
  slug: string;
  name: string;
  owner: string;
  url: string;
  cloneUrl: string;
  language: string;
  category: RepoCategory;
  featured?: boolean;
  stars?: string;
  summary: Record<Lang, string>;
}

export const OPEN_SOURCE_REPOS: readonly OpenSourceRepo[] = [
  {
    slug: 'pster-plugins',
    name: 'pster-plugins',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-plugins',
    cloneUrl: 'https://github.com/J-Pster/pster-plugins.git',
    language: 'JavaScript',
    category: 'tooling',
    featured: true,
    summary: {
      en: 'Plugin marketplace for AI coding agents: studio-grade UI craft, deterministic parity checks, blog writing rules, performance audits, and safe git workflows.',
      pt: 'Marketplace de plugins para agentes de código: craft de UI em nível de estúdio, auditorias determinísticas de paridade, regras de escrita, performance e git seguro.',
      es: 'Marketplace de plugins para agentes de código: craft de UI nivel estudio, auditorías deterministas de paridad, reglas de escritura, rendimiento y git seguro.',
    },
  },
  {
    slug: 'pex',
    name: 'pex',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pex',
    cloneUrl: 'https://github.com/J-Pster/pex.git',
    language: 'Rust',
    category: 'tooling',
    featured: true,
    summary: {
      en: 'Local-first voice dictation for Desktop and Android (Hex fork) with a floating bubble, native PC GPU bridge, QR/Wi-Fi quick pair, and unified history.',
      pt: 'Ditado por voz local-first para Desktop e Android (fork do Hex) com bolha flutuante, ponte nativa para GPU do PC, pareamento via QR/Wi-Fi e histórico unificado.',
      es: 'Dictado por voz local-first para escritorio y Android (fork de Hex) con burbuja flotante, puente nativo a GPU del PC, emparejamiento QR/Wi-Fi e historial unificado.',
    },
  },
  {
    slug: 'licitahawk',
    name: 'LicitaHawk',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/LicitaHawk',
    cloneUrl: 'https://github.com/J-Pster/LicitaHawk.git',
    language: 'TypeScript',
    category: 'tooling',
    summary: {
      en: 'REST API and MCP server over Brazil public procurement data (PNCP), with webhook and email alerts plus recurring billing.',
      pt: 'API REST e servidor MCP sobre os dados públicos do PNCP, com alertas por webhook e e-mail e cobrança recorrente.',
      es: 'API REST y servidor MCP sobre los datos públicos de licitaciones de Brasil (PNCP), con alertas por webhook y correo y facturación recurrente.',
    },
  },
  {
    slug: 'pster-cliping',
    name: 'pster-cliping',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-cliping',
    cloneUrl: 'https://github.com/J-Pster/pster-cliping.git',
    language: 'Python',
    category: 'tooling',
    summary: {
      en: 'Turns YouTube videos into 9:16 and 16:9 clips with AI cut selection, burned-in subtitles, thumbnails, and metadata. Python engine, NestJS API, Angular web.',
      pt: 'Transforma vídeos do YouTube em cortes 9:16 e 16:9 com seleção por IA, legendas embutidas, thumbnails e metadados. Motor em Python, API NestJS e front Angular.',
      es: 'Convierte videos de YouTube en clips 9:16 y 16:9 con selección por IA, subtítulos incrustados, miniaturas y metadatos. Motor Python, API NestJS y front Angular.',
    },
  },
  {
    slug: 'joaopster-dotcom',
    name: 'joaopster-dotcom',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/joaopster-dotcom',
    cloneUrl: 'https://github.com/J-Pster/joaopster-dotcom.git',
    language: 'TypeScript',
    category: 'tooling',
    summary: {
      en: 'This site: Astro + Cloudflare Workers, multilingual blog (EN/PT/ES), R2-backed interactive courses, D1 progress sync, and automated syndication.',
      pt: 'Este site: Astro + Cloudflare Workers, blog multilíngue (PT/EN/ES), cursos interativos via R2, sincronização em D1 e republicação automática.',
      es: 'Este sitio: Astro + Cloudflare Workers, blog multilingüe (ES/EN/PT), cursos interactivos desde R2, sincronización en D1 y sindicación automática.',
    },
  },
  {
    slug: 'whonix-shield',
    name: 'whonix-shield',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/whonix-shield',
    cloneUrl: 'https://github.com/J-Pster/whonix-shield.git',
    language: 'Python',
    category: 'systems',
    featured: true,
    summary: {
      en: 'One-click hardened Whonix KVM manager, CLI watchdog, and native GTK 4 / Libadwaita Linux desktop UI compatible with VPN kill switches.',
      pt: 'Gerenciador Whonix KVM endurecido com watchdog em CLI e interface nativa GTK 4 / Libadwaita para Linux, compatível com kill switch de VPN.',
      es: 'Gestor endurecido de Whonix en KVM, watchdog por CLI e interfaz nativa GTK 4 / Libadwaita para Linux compatible con kill switch de VPN.',
    },
  },
  {
    slug: 'usb-dashboard',
    name: 'usb-dashboard',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/usb-dashboard',
    cloneUrl: 'https://github.com/J-Pster/usb-dashboard.git',
    language: 'Python',
    category: 'systems',
    summary: {
      en: 'Kiosk telemetry dashboard for a secondary USB screen: CPU, RAM, GPU, processes, Claude usage, Linear, WakaTime, and Sentry at a glance.',
      pt: 'Dashboard kiosk de telemetria para tela secundária USB: CPU, RAM, GPU, processos, uso do Claude, Linear, WakaTime e Sentry em um só lugar.',
      es: 'Dashboard kiosk de telemetría para pantalla secundaria USB: CPU, RAM, GPU, procesos, uso de Claude, Linear, WakaTime y Sentry de un vistazo.',
    },
  },
  {
    slug: 'pster-setup',
    name: 'pster-setup',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-setup',
    cloneUrl: 'https://github.com/J-Pster/pster-setup.git',
    language: 'Shell',
    category: 'systems',
    summary: {
      en: 'Ubuntu 26.04 LTS desktop blueprint: LUKS2 + FIDO2 encryption, GNOME Wayland, NVIDIA VRR, kernel tuning, fonts, audio, and dev stack.',
      pt: 'Blueprint de setup Ubuntu 26.04 LTS: criptografia LUKS2 + FIDO2, GNOME Wayland, NVIDIA VRR, ajustes de kernel, fontes, áudio e stack dev.',
      es: 'Blueprint de escritorio Ubuntu 26.04 LTS: cifrado LUKS2 + FIDO2, GNOME Wayland, NVIDIA VRR, ajustes de kernel, fuentes, audio y stack dev.',
    },
  },
  {
    slug: 'tailscale-killswitch-bypass',
    name: 'tailscale-killswitch-bypass',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/tailscale-killswitch-bypass',
    cloneUrl: 'https://github.com/J-Pster/tailscale-killswitch-bypass.git',
    language: 'Shell',
    category: 'systems',
    summary: {
      en: 'Run Tailscale on Linux alongside a WireGuard VPN kill switch without disabling the kill switch.',
      pt: 'Roda Tailscale no Linux junto com um kill switch de VPN WireGuard sem precisar desativar o kill switch.',
      es: 'Ejecuta Tailscale en Linux junto con un kill switch de VPN WireGuard sin desactivar la protección.',
    },
  },
  {
    slug: 'mx-master-3s-linux-gestures',
    name: 'mx-master-3s-linux-gestures',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/mx-master-3s-linux-gestures',
    cloneUrl: 'https://github.com/J-Pster/mx-master-3s-linux-gestures.git',
    language: 'Python',
    category: 'systems',
    summary: {
      en: 'Logitech MX Master 3S thumb button gestures for GNOME Wayland via evdev and uinput.',
      pt: 'Gestos do botão lateral do Logitech MX Master 3S para GNOME Wayland usando evdev e uinput.',
      es: 'Gestos del botón de pulgar del Logitech MX Master 3S para GNOME Wayland mediante evdev y uinput.',
    },
  },
  {
    slug: 'screencast-to-mp4',
    name: 'screencast-to-mp4',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/screencast-to-mp4',
    cloneUrl: 'https://github.com/J-Pster/screencast-to-mp4.git',
    language: 'Python',
    category: 'systems',
    summary: {
      en: 'Zero-idle Linux folder watcher that auto-converts GNOME .webm screencasts to .mp4 using systemd.path and GPU/CPU ffmpeg.',
      pt: 'Watcher zero-idle no Linux que converte screencasts .webm do GNOME para .mp4 automaticamente via systemd.path e ffmpeg.',
      es: 'Observador sin consumo en reposo para Linux que convierte capturas .webm de GNOME a .mp4 con systemd.path y ffmpeg.',
    },
  },
  {
    slug: 'spt-linux-kit',
    name: 'spt-linux-kit',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/spt-linux-kit',
    cloneUrl: 'https://github.com/J-Pster/spt-linux-kit.git',
    language: 'Rust',
    category: 'systems',
    summary: {
      en: 'Single Player Tarkov (SPT 5.0) Linux setup scripts, unified TUI pre-launcher, and 22-mod Fika-ready PvE modpack.',
      pt: 'Scripts de setup Linux para SPT 5.0, pré-launcher TUI unificado e modpack PvE de 22 mods pronto para Fika.',
      es: 'Scripts de instalación Linux para SPT 5.0, pre-launcher TUI unificado y modpack PvE de 22 mods listo para Fika.',
    },
  },
  {
    slug: 'oh-my-claudecode',
    name: 'oh-my-claudecode',
    owner: 'Yeachan-Heo',
    url: 'https://github.com/Yeachan-Heo/oh-my-claudecode',
    cloneUrl: 'https://github.com/Yeachan-Heo/oh-my-claudecode.git',
    language: 'TypeScript',
    category: 'contributions',
    featured: true,
    stars: '41k+',
    summary: {
      en: 'Multi-agent orchestration for Claude Code. Designed and built multi-repo workspace support (15k-line PR across 376 files merged in May 2026).',
      pt: 'Orquestração multi-agente para Claude Code. Projetei e implementei suporte a workspaces multi-repositório (PR de 15 mil linhas em 376 arquivos aceito em maio de 2026).',
      es: 'Orquestación multi-agente para Claude Code. Diseñé e implementé soporte para workspaces multirrepositorio (PR de 15 mil líneas en 376 archivos aceptado en mayo de 2026).',
    },
  },
  {
    slug: 'cake-wallet',
    name: 'cake_wallet',
    owner: 'cake-tech',
    url: 'https://github.com/cake-tech/cake_wallet',
    cloneUrl: 'https://github.com/cake-tech/cake_wallet.git',
    language: 'Dart',
    category: 'contributions',
    stars: '2k+',
    summary: {
      en: 'Open-source cryptocurrency wallet. Contributed the full Brazilian Portuguese translation, merged in December 2025.',
      pt: 'Carteira de criptomoedas open source. Contribuí com a tradução completa para português do Brasil, aceita em dezembro de 2025.',
      es: 'Billetera de criptomonedas open source. Contribuí con la traducción completa al portugués de Brasil, aceptada en diciembre de 2025.',
    },
  },
];
