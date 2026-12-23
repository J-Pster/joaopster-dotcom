import type { ImageMetadata } from 'astro';
import type { Lang } from '../i18n/ui';
import pexLightImg from '../assets/repos/pex-light.png';
import pexDarkImg from '../assets/repos/pex-dark.png';
import usbDashboardImg from '../assets/repos/usb-dashboard.png';
import sptLinuxKitImg from '../assets/repos/spt-linux-kit.png';
import linuxEffectWebcamImg from '../assets/repos/linux-effect-webcam.png';
import screencastToMp4Img from '../assets/repos/screencast-to-mp4.png';

export type RepoCategory = 'tooling' | 'systems' | 'apps' | 'contributions';

export interface TerminalLine {
  readonly prompt?: string;
  readonly text: string;
  readonly tone?: 'default' | 'ok' | 'muted' | 'warn';
}

export type RepoPreview =
  | { readonly kind: 'image'; readonly src: ImageMetadata; readonly alt: Record<Lang, string>; readonly fit?: 'contain' | 'cover' }
  | { readonly kind: 'image-pair'; readonly light: ImageMetadata; readonly dark: ImageMetadata; readonly alt: Record<Lang, string>; readonly fit?: 'contain' | 'cover' }
  | { readonly kind: 'terminal'; readonly lines: readonly TerminalLine[] }
  | { readonly kind: 'stat'; readonly headline: string; readonly subline: string; readonly footer: string };

export interface InstallMethod {
  readonly label: string;
  readonly cmd: string;
}

export interface OpenSourceRepo {
  readonly slug: string;
  readonly name: string;
  readonly owner: string;
  readonly url: string;
  readonly cloneUrl: string;
  readonly language: string;
  readonly platform: string;
  readonly category: RepoCategory;
  /** Flip to false to hide a repository from /repos without deleting localized copy. */
  readonly visible?: boolean;
  readonly version?: string;
  readonly highlightBadge?: string;
  readonly stars?: string;
  readonly tags: readonly string[];
  /** Real 1-line install or quick-start command (copied verbatim without leading "$ "). */
  readonly installCmd: string;
  /** Optional switcher shown when a repo supports multiple install channels (e.g. Release | Cargo). */
  readonly installMethods?: readonly InstallMethod[];
  /** Concise 2-second scan headline (<= 11 words). */
  readonly pitch: Record<Lang, string>;
  /** Supporting context used on the Lead flagship card and search index. */
  readonly summary: Record<Lang, string>;
  readonly preview: RepoPreview;
}

/**
 * Curated Top 3 pinned repositories displayed in the Spotlight Shelf.
 * Swap or reorder any 3 visible slugs here; the build fails if a slug is missing, duplicate, or hidden.
 */
export const PINNED_REPO_SLUGS = [
  'pster-plugins',
  'pex',
  'usb-dashboard',
] as const satisfies readonly [string, string, string];

/** Total public repositories on github.com/J-Pster (used to compute the "See N more on GitHub" link). */
export const GITHUB_PUBLIC_REPO_COUNT = 55;

export const OPEN_SOURCE_REPOS: readonly OpenSourceRepo[] = [
  {
    slug: 'pster-plugins',
    name: 'pster-plugins',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-plugins',
    cloneUrl: 'https://github.com/J-Pster/pster-plugins.git',
    language: 'JavaScript',
    platform: 'Agent CLI',
    category: 'tooling',
    highlightBadge: 'Claude · Codex · Cursor',
    tags: ['ui-design', 'trust-pyramid', 'writing-rules', 'performance'],
    installCmd: 'npx skills add J-Pster/pster-plugins',
    pitch: {
      en: 'Installable AI coding skills, hooks, and deterministic audit CLIs.',
      pt: 'Skills instaláveis, hooks e CLIs determinísticas para agentes de código.',
      es: 'Skills instalables, hooks y CLIs deterministas para agentes de código.',
    },
    summary: {
      en: 'Studio-grade UI craft and anti-slop linters, deterministic parity checks, blog writing rules, and safe git workflows ready in one command.',
      pt: 'Craft de UI com linter anti-slop, auditorias determinísticas de paridade, regras de escrita e workflows seguros de git em um único comando.',
      es: 'Craft de UI con linter anti-slop, auditorías deterministas de paridad, reglas de escritura y flujos seguros de git en un solo comando.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: 'npx skills add J-Pster/pster-plugins' },
        { prompt: '✓', text: 'installed ui-design, ui-explore, ui-review, ui-qa', tone: 'ok' },
        { prompt: '✓', text: 'installed writing-rules, trust-pyramid, break-probe', tone: 'ok' },
        { prompt: '$', text: 'node scripts/sync-local.mjs --check' },
        { prompt: '✓', text: '14 skills synced across Claude, Codex, Antigravity', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'pex',
    name: 'pex',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pex',
    cloneUrl: 'https://github.com/J-Pster/pex.git',
    language: 'Rust',
    platform: 'Linux + Android',
    category: 'apps',
    version: 'v3.9.1',
    tags: ['Whisper', 'Parakeet', 'QR Wi-Fi Pair'],
    installCmd: 'curl -LO https://github.com/J-Pster/pex/releases/latest/download/pex-linux-x86_64.tar.gz',
    installMethods: [
      {
        label: 'Release',
        cmd: 'curl -LO https://github.com/J-Pster/pex/releases/latest/download/pex-linux-x86_64.tar.gz',
      },
      {
        label: 'Cargo',
        cmd: 'git clone https://github.com/J-Pster/pex.git && cd pex && cargo build --release --bin hex',
      },
    ],
    pitch: {
      en: 'Local-first voice dictation linking Android bubble to desktop GPU.',
      pt: 'Ditado por voz local-first ligando bolha Android à GPU do PC.',
      es: 'Dictado por voz local-first conectando burbuja Android a la GPU del PC.',
    },
    summary: {
      en: 'Offline Whisper and Parakeet voice transcription with floating Android bubble, native PC GPU bridge, QR Wi-Fi pairing, and unified history.',
      pt: 'Transcrição offline com Whisper e Parakeet, bolha flutuante no Android, ponte nativa para GPU do PC, pareamento via QR Wi-Fi e histórico unificado.',
      es: 'Transcripción offline con Whisper y Parakeet, burbuja flotante en Android, puente nativo a la GPU del PC, emparejamiento QR Wi-Fi e historial unificado.',
    },
    preview: {
      kind: 'image-pair',
      light: pexLightImg,
      dark: pexDarkImg,
      fit: 'contain',
      alt: {
        en: 'pex desktop voice dictation interface',
        pt: 'Interface desktop do pex para ditado por voz',
        es: 'Interfaz de escritorio de pex para dictado por voz',
      },
    },
  },
  {
    slug: 'usb-dashboard',
    name: 'usb-dashboard',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/usb-dashboard',
    cloneUrl: 'https://github.com/J-Pster/usb-dashboard.git',
    language: 'Python',
    platform: 'Linux GTK4',
    category: 'systems',
    version: 'v2.0.0',
    highlightBadge: '~30 MB RAM',
    tags: ['GTK4', 'Wayland', 'Claude Quota', 'WakaTime'],
    installCmd: 'curl -LO https://github.com/J-Pster/usb-dashboard/releases/latest/download/usb-dashboard_2.0.0_all.deb && sudo apt install ./usb-dashboard_2.0.0_all.deb',
    pitch: {
      en: '30 MB GTK4 hardware and AI-quota HUD for mini displays.',
      pt: 'HUD nativo GTK4 de 30 MB com hardware e cotas de IA para mini telas.',
      es: 'HUD nativo GTK4 de 30 MB con hardware y cuotas de IA para pantallas mini.',
    },
    summary: {
      en: 'Native GTK 4 and Libadwaita kiosk dashboard for secondary USB displays tracking CPU, GPU, Linear, WakaTime, Sentry, and Claude quotas.',
      pt: 'Dashboard kiosk nativo em GTK 4 e Libadwaita para tela USB secundária monitorando CPU, GPU, Linear, WakaTime, Sentry e cotas do Claude.',
      es: 'Dashboard kiosk nativo en GTK 4 y Libadwaita para pantallas USB secundarias mostrando CPU, GPU, Linear, WakaTime, Sentry y cuotas de Claude.',
    },
    preview: {
      kind: 'image',
      src: usbDashboardImg,
      fit: 'contain',
      alt: {
        en: 'usb-dashboard retro GTK4 hardware and AI quota HUD',
        pt: 'HUD retro GTK4 do usb-dashboard com métricas de hardware e IA',
        es: 'HUD retro GTK4 de usb-dashboard con métricas de hardware e IA',
      },
    },
  },
  {
    slug: 'spt-linux-kit',
    name: 'spt-linux-kit',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/spt-linux-kit',
    cloneUrl: 'https://github.com/J-Pster/spt-linux-kit.git',
    language: 'Rust',
    platform: 'Linux + Win',
    category: 'apps',
    version: 'v1.0',
    tags: ['Rust', 'Tauri 2', '24 mods'],
    installCmd: 'curl -fsSL https://raw.githubusercontent.com/J-Pster/spt-linux-kit/main/scripts/install.sh | bash',
    pitch: {
      en: 'Tauri 2 control panel and scripts running SPT 5.0 on Linux.',
      pt: 'Painel desktop Tauri 2 e scripts para rodar SPT 5.0 no Linux.',
      es: 'Panel de escritorio Tauri 2 y scripts para ejecutar SPT 5.0 en Linux.',
    },
    summary: {
      en: 'Single Player Tarkov 5.0 setup automation, Tauri 2 desktop control panel for Linux and Windows, and an optional 24-mod Fika-ready PvE modpack.',
      pt: 'Automação de setup do Single Player Tarkov 5.0, painel desktop em Tauri 2 para Linux e Windows e modpack PvE opcional de 24 mods pronto para Fika.',
      es: 'Automatización de SPT 5.0, panel de control en Tauri 2 para Linux y Windows y modpack PvE opcional de 24 mods listo para Fika.',
    },
    preview: {
      kind: 'image',
      src: sptLinuxKitImg,
      fit: 'cover',
      alt: {
        en: 'spt-linux-kit Tauri 2 desktop control panel',
        pt: 'Painel desktop Tauri 2 do spt-linux-kit',
        es: 'Panel de control Tauri 2 de spt-linux-kit',
      },
    },
  },
  {
    slug: 'linux-effect-webcam',
    name: 'linux-effect-webcam',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/linux-effect-webcam',
    cloneUrl: 'https://github.com/J-Pster/linux-effect-webcam.git',
    language: 'Shell',
    platform: 'Linux',
    category: 'systems',
    visible: false,
    highlightBadge: '0 MB idle',
    tags: ['Shell', 'v4l2', 'OBS'],
    installCmd: 'git clone https://github.com/J-Pster/linux-effect-webcam.git && cd linux-effect-webcam && ./install.sh',
    pitch: {
      en: 'On-demand AI webcam blur toggle with Ctrl+Alt+C and zero standby RAM.',
      pt: 'Desfoque de webcam com IA sob demanda (Ctrl+Alt+C) e zero RAM ociosa.',
      es: 'Desenfoque de webcam con IA bajo demanda (Ctrl+Alt+C) y cero RAM en reposo.',
    },
    summary: {
      en: 'One-script Linux virtual webcam setup using OBS and v4l2loopback with instant keyboard toggle and zero idle CPU or memory usage.',
      pt: 'Setup de webcam virtual no Linux com OBS e v4l2loopback, atalho instantâneo no teclado e zero consumo de CPU ou RAM quando desligada.',
      es: 'Configuración de webcam virtual en Linux con OBS y v4l2loopback, atajo instantáneo y cero consumo en reposo.',
    },
    preview: {
      kind: 'image',
      src: linuxEffectWebcamImg,
      fit: 'contain',
      alt: {
        en: 'linux-effect-webcam camera controls interface',
        pt: 'Interface de controles de câmera do linux-effect-webcam',
        es: 'Interfaz de controles de cámara de linux-effect-webcam',
      },
    },
  },
  {
    slug: 'screencast-to-mp4',
    name: 'screencast-to-mp4',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/screencast-to-mp4',
    cloneUrl: 'https://github.com/J-Pster/screencast-to-mp4.git',
    language: 'Python',
    platform: 'Linux',
    category: 'systems',
    highlightBadge: 'systemd',
    tags: ['Python', 'NVENC', 'ffmpeg'],
    installCmd: 'git clone https://github.com/J-Pster/screencast-to-mp4.git && cd screencast-to-mp4 && ./install.sh',
    pitch: {
      en: 'Zero-idle watcher auto-converting GNOME .webm recordings to .mp4.',
      pt: 'Watcher zero-idle que converte gravações .webm do GNOME para .mp4.',
      es: 'Watcher sin consumo en reposo que convierte capturas .webm de GNOME a .mp4.',
    },
    summary: {
      en: 'Event-driven systemd.path Linux watcher converting GNOME screencasts from webm to mp4 using GPU NVENC or CPU ffmpeg.',
      pt: 'Watcher orientado a eventos via systemd.path que converte screencasts do GNOME para mp4 usando NVENC na GPU ou ffmpeg na CPU.',
      es: 'Observador basado en systemd.path que convierte screencasts de GNOME a mp4 usando GPU NVENC o ffmpeg.',
    },
    preview: {
      kind: 'image',
      src: screencastToMp4Img,
      fit: 'contain',
      alt: {
        en: 'screencast-to-mp4 pipeline visual',
        pt: 'Fluxo de conversão do screencast-to-mp4',
        es: 'Flujo de conversión de screencast-to-mp4',
      },
    },
  },
  {
    slug: 'whonix-shield',
    name: 'whonix-shield',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/whonix-shield',
    cloneUrl: 'https://github.com/J-Pster/whonix-shield.git',
    language: 'Python',
    platform: 'Linux KVM',
    category: 'systems',
    highlightBadge: 'GTK4',
    tags: ['Python', 'QEMU/KVM', 'Security'],
    installCmd: 'git clone https://github.com/J-Pster/whonix-shield.git && cd whonix-shield && ./install.sh --with-deps',
    pitch: {
      en: 'Hardened Whonix KVM desktop UI compatible with VPN kill switches.',
      pt: 'Gerenciador Whonix KVM endurecido compatível com kill switch de VPN.',
      es: 'Gestor endurecido de Whonix en KVM compatible con kill switch de VPN.',
    },
    summary: {
      en: 'One-click self-healing Whonix KVM manager, CLI watchdog, and native GTK 4 / Libadwaita desktop UI built to coexist with strict VPN kill switches.',
      pt: 'Gerenciador Whonix KVM com autocorreção, watchdog em CLI e app nativo GTK 4 / Libadwaita pronto para coexistir com kill switch de VPN.',
      es: 'Gestor Whonix KVM con autorrecuperación, watchdog por CLI e interfaz nativa GTK 4 / Libadwaita compatible con kill switch de VPN.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: 'whonix heal' },
        { prompt: '✓', text: 'Gateway SLIRP isolated', tone: 'ok' },
        { prompt: '✓', text: 'VPN kill-switch intact', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'tailscale-killswitch-bypass',
    name: 'tailscale-killswitch-bypass',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/tailscale-killswitch-bypass',
    cloneUrl: 'https://github.com/J-Pster/tailscale-killswitch-bypass.git',
    language: 'Shell',
    platform: 'Linux',
    category: 'systems',
    visible: false,
    tags: ['Shell', 'iproute2', 'WireGuard'],
    installCmd: 'git clone https://github.com/J-Pster/tailscale-killswitch-bypass.git && cd tailscale-killswitch-bypass && ./install.sh',
    pitch: {
      en: 'Keeps Tailscale online behind active WireGuard VPN kill switches.',
      pt: 'Mantém o Tailscale conectado sem desligar o kill switch da VPN WireGuard.',
      es: 'Mantiene Tailscale conectado detrás de un kill switch VPN WireGuard activo.',
    },
    summary: {
      en: 'Systemd and iproute2 policy-routing helper letting Tailscale traffic bypass Proton VPN and WireGuard kill switches safely.',
      pt: 'Helper de roteamento via systemd e iproute2 para rodar Tailscale ao lado de Proton VPN e kill switches WireGuard sem perder a proteção.',
      es: 'Utilidad de enrutamiento con systemd e iproute2 para usar Tailscale junto a Proton VPN y kill switches WireGuard sin desactivarlos.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: 'tailscale-bypass status' },
        { prompt: '5200:', text: 'to 100.64/10 lookup ts', tone: 'ok' },
        { text: 'wg0 kill-switch: ACTIVE', tone: 'muted' },
      ],
    },
  },
  {
    slug: 'mx-master-3s-linux-gestures',
    name: 'mx-master-3s-linux-gestures',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/mx-master-3s-linux-gestures',
    cloneUrl: 'https://github.com/J-Pster/mx-master-3s-linux-gestures.git',
    language: 'Python',
    platform: 'Wayland',
    category: 'systems',
    visible: false,
    tags: ['Python', 'Wayland', 'evdev'],
    installCmd: 'git clone https://github.com/J-Pster/mx-master-3s-linux-gestures.git && cd mx-master-3s-linux-gestures && sudo ./install.sh',
    pitch: {
      en: 'Restores Logitech MX Master 3S thumb gestures on GNOME Wayland.',
      pt: 'Restaura os gestos do botão lateral do MX Master 3S no GNOME Wayland.',
      es: 'Restaura los gestos del botón de pulgar del MX Master 3S en GNOME Wayland.',
    },
    summary: {
      en: 'Lightweight evdev and uinput daemon bringing native thumb-button workspace gestures to Logitech MX Master 3S on GNOME Wayland.',
      pt: 'Daemon leve em evdev e uinput trazendo gestos nativos de troca de workspace no botão lateral do MX Master 3S no GNOME Wayland.',
      es: 'Daemon ligero con evdev y uinput que devuelve los gestos del botón lateral del MX Master 3S en GNOME Wayland.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: 'thumb+◀', text: 'workspace_prev' },
        { prompt: 'thumb+▶', text: 'workspace_next' },
        { prompt: '✓', text: 'evdev + uinput · Wayland', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'pster-setup',
    name: 'pster-setup',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-setup',
    cloneUrl: 'https://github.com/J-Pster/pster-setup.git',
    language: 'Shell',
    platform: 'Ubuntu 26.04',
    category: 'systems',
    tags: ['Shell', 'Ubuntu 26.04', 'LUKS2'],
    installCmd: 'git clone https://github.com/J-Pster/pster-setup.git && cd pster-setup && ./scripts/audit.sh',
    pitch: {
      en: 'Reproducible Ubuntu 26.04 desktop blueprint: LUKS2, Wayland, audio, dev stack.',
      pt: 'Blueprint reproduzível de Ubuntu 26.04: LUKS2, Wayland, áudio e stack dev.',
      es: 'Blueprint reproducible de Ubuntu 26.04: LUKS2, Wayland, audio y stack dev.',
    },
    summary: {
      en: 'Personal Ubuntu 26.04 LTS desktop provisioning and audit scripts covering LUKS2 + FIDO2 encryption, GNOME 50 Wayland, NVIDIA 160Hz VRR, and Kernel 7.0.',
      pt: 'Scripts de provisionamento e auditoria do meu Ubuntu 26.04 LTS com LUKS2 + FIDO2, GNOME 50 Wayland, NVIDIA 160Hz VRR e Kernel 7.0.',
      es: 'Scripts de configuración y auditoría para Ubuntu 26.04 LTS con LUKS2 + FIDO2, GNOME 50 Wayland, NVIDIA 160Hz VRR y Kernel 7.0.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: './scripts/audit.sh' },
        { prompt: '✓', text: 'LUKS2+FIDO2 · Kernel 7.0', tone: 'ok' },
        { prompt: '✓', text: 'GNOME 50 · 160Hz VRR', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'pster-cliping',
    name: 'pster-cliping',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-cliping',
    cloneUrl: 'https://github.com/J-Pster/pster-cliping.git',
    language: 'Python',
    platform: 'Desktop + CLI',
    category: 'apps',
    stars: '1',
    tags: ['Python', 'Electron', 'Video AI'],
    installCmd: 'git clone https://github.com/J-Pster/pster-cliping.git && cd pster-cliping/engine && pip install -e .',
    pitch: {
      en: 'Turns YouTube videos into subtitled 9:16 & 16:9 clips with AI thumbnails.',
      pt: 'Transforma vídeos do YouTube em cortes 9:16 e 16:9 com legendas e thumbs.',
      es: 'Convierte videos de YouTube en clips 9:16 y 16:9 con subtítulos y miniaturas.',
    },
    summary: {
      en: 'Electron desktop app and Python video engine for AI cut selection, burned-in subtitles, AI thumbnails, and ready-to-post metadata.',
      pt: 'App desktop em Electron e motor Python para seleção de cortes por IA, legendas embutidas, thumbnails e metadados prontos para publicar.',
      es: 'Aplicación Electron y motor Python para selección de cortes con IA, subtítulos incrustados, miniaturas y metadatos.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: 'clipador "youtu.be/..."' },
        { prompt: '✓', text: '6 viral cuts (9:16 + 16:9)', tone: 'ok' },
        { prompt: '✓', text: 'burned subs + AI thumbs', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'licitahawk',
    name: 'LicitaHawk',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/LicitaHawk',
    cloneUrl: 'https://github.com/J-Pster/LicitaHawk.git',
    language: 'TypeScript',
    platform: 'Node + Docker',
    category: 'apps',
    visible: false,
    tags: ['TypeScript', 'MCP', 'Docker'],
    installCmd: 'git clone https://github.com/J-Pster/LicitaHawk.git && cd LicitaHawk/backend && docker compose up -d',
    pitch: {
      en: 'REST API and MCP server indexing Brazil public procurement data (PNCP).',
      pt: 'API REST e servidor MCP sobre dados públicos de licitações do PNCP.',
      es: 'API REST y servidor MCP sobre datos públicos de licitaciones de Brasil (PNCP).',
    },
    summary: {
      en: 'TypeScript REST API and Model Context Protocol server over Brazil official public procurement data with webhook alerts and recurring billing.',
      pt: 'API REST em TypeScript e servidor MCP sobre licitações oficiais do PNCP, com alertas por webhook, e-mail e cobrança recorrente.',
      es: 'API REST en TypeScript y servidor MCP sobre licitaciones oficiales del PNCP con alertas por webhook y facturación recurrente.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: 'MCP', text: 'search_tenders(uf="SP")' },
        { prompt: '200', text: '142 PNCP matches', tone: 'ok' },
        { text: 'webhooks + email alerts', tone: 'muted' },
      ],
    },
  },
  {
    slug: 'pster-live-avatar',
    name: 'pster-live-avatar',
    owner: 'J-Pster',
    url: 'https://github.com/J-Pster/pster-live-avatar',
    cloneUrl: 'https://github.com/J-Pster/pster-live-avatar.git',
    language: 'HTML',
    platform: 'OBS Offline',
    category: 'apps',
    stars: '2',
    tags: ['Three.js', 'MediaPipe', 'OBS'],
    installCmd: 'git clone https://github.com/J-Pster/pster-live-avatar.git && python pster-live-avatar/avatar/serve.py',
    pitch: {
      en: 'Offline Three.js + MediaPipe 3D face-tracking avatar overlay for OBS.',
      pt: 'Avatar 3D com face-tracking offline (Three.js + MediaPipe) para OBS.',
      es: 'Avatar 3D offline con seguimiento facial (Three.js + MediaPipe) para OBS.',
    },
    summary: {
      en: 'Real-time 3D face-tracking procedural avatar and keyboard/mouse input overlay for OBS Browser Source, running 100% locally.',
      pt: 'Avatar 3D procedural com rastreamento facial em tempo real e overlay de mouse/teclado para OBS Browser Source, 100% offline.',
      es: 'Avatar 3D procedural con seguimiento facial en tiempo real y overlay de teclado/ratón para OBS Browser Source, 100% offline.',
    },
    preview: {
      kind: 'terminal',
      lines: [
        { prompt: '$', text: 'python avatar/serve.py' },
        { prompt: '✓', text: 'MediaPipe 468 landmarks', tone: 'ok' },
        { prompt: '✓', text: 'OBS 60fps · 100% offline', tone: 'ok' },
      ],
    },
  },
  {
    slug: 'oh-my-claudecode',
    name: 'oh-my-claudecode',
    owner: 'Yeachan-Heo',
    url: 'https://github.com/Yeachan-Heo/oh-my-claudecode',
    cloneUrl: 'https://github.com/Yeachan-Heo/oh-my-claudecode.git',
    language: 'TypeScript',
    platform: 'Upstream PR',
    category: 'contributions',
    stars: '41.4k',
    tags: ['Upstream PR', 'TypeScript'],
    installCmd: 'git clone https://github.com/Yeachan-Heo/oh-my-claudecode.git',
    pitch: {
      en: 'Designed and shipped multi-repo workspace orchestration to Claude Code.',
      pt: 'Projetei e entreguei suporte a workspaces multi-repo no Claude Code.',
      es: 'Diseñé e implementé soporte para workspaces multirrepositorio en Claude Code.',
    },
    summary: {
      en: 'Multi-agent orchestration for Claude Code. Contributed 15k-line multi-repo workspace support across 376 files, merged in May 2026.',
      pt: 'Orquestração multi-agente para Claude Code. Contribuição de 15 mil linhas em 376 arquivos com suporte multi-repo, aceita em maio de 2026.',
      es: 'Orquestación multi-agente para Claude Code. Contribución de 15 mil líneas en 376 archivos con soporte multirrepositorio, aceptada en mayo de 2026.',
    },
    preview: {
      kind: 'stat',
      headline: '+15,240 LOC',
      subline: '376 files · merged May 2026',
      footer: '★ 41.4k upstream PR',
    },
  },
  {
    slug: 'cake-wallet',
    name: 'cake_wallet',
    owner: 'cake-tech',
    url: 'https://github.com/cake-tech/cake_wallet',
    cloneUrl: 'https://github.com/cake-tech/cake_wallet.git',
    language: 'Dart',
    platform: 'Upstream PR',
    category: 'contributions',
    visible: false,
    stars: '2.1k',
    tags: ['Upstream PR', 'Dart'],
    installCmd: 'git clone https://github.com/cake-tech/cake_wallet.git',
    pitch: {
      en: 'Contributed full Brazilian Portuguese translation to noncustodial wallet.',
      pt: 'Tradução completa para português do Brasil na carteira open source.',
      es: 'Traducción completa al portugués de Brasil en la billetera open source.',
    },
    summary: {
      en: 'Open-source noncustodial cryptocurrency wallet. Contributed the complete Brazilian Portuguese localization, merged in December 2025.',
      pt: 'Carteira open source de criptomoedas. Contribuição da localização completa para português do Brasil, aceita em dezembro de 2025.',
      es: 'Billetera open source de criptomonedas. Contribución de la localización completa al portugués de Brasil, aceptada en diciembre de 2025.',
    },
    preview: {
      kind: 'stat',
      headline: 'pt-BR 100%',
      subline: 'full localization · Dec 2025',
      footer: '★ 2.1k upstream PR',
    },
  },
];

export function getVisibleRepos(): readonly OpenSourceRepo[] {
  return OPEN_SOURCE_REPOS.filter((repo) => repo.visible !== false);
}

export function getPinnedRepos(): readonly [OpenSourceRepo, OpenSourceRepo, OpenSourceRepo] {
  const visible = getVisibleRepos();
  const bySlug = new Map(visible.map((repo) => [repo.slug, repo]));
  const seen = new Set<string>();
  const resolved = PINNED_REPO_SLUGS.map((slug) => {
    if (seen.has(slug)) {
      throw new Error(`Duplicate pinned repository slug: "${slug}"`);
    }
    seen.add(slug);
    const match = bySlug.get(slug);
    if (!match) {
      throw new Error(`Pinned repository slug "${slug}" is missing or hidden in OPEN_SOURCE_REPOS`);
    }
    return match;
  });
  return [resolved[0], resolved[1], resolved[2]];
}

export function getOtherRepos(): readonly OpenSourceRepo[] {
  const pinned = new Set<string>(PINNED_REPO_SLUGS);
  return getVisibleRepos().filter((repo) => !pinned.has(repo.slug));
}

export function getRemainingGithubRepoCount(): number {
  const shownOwned = getVisibleRepos().filter((repo) => repo.owner === 'J-Pster').length;
  return Math.max(0, GITHUB_PUBLIC_REPO_COUNT - shownOwned);
}
