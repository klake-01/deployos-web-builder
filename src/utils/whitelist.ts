export type WhitelistRole =
  | 'Solo Builder'
  | 'Indie Founder'
  | 'Engineering Lead'
  | 'Agency / Studio'
  | 'Platform Engineer';

export type WhitelistUseCase =
  | 'Single VPS Production Apps'
  | 'AI Agent Assisted Deployments'
  | 'Client Apps & Managed Databases'
  | 'Monitoring & Zero Downtime Rollouts';

export type WhitelistEnvironment =
  | 'Linux VPS ($10 to $20/mo)'
  | 'Dedicated Bare Metal Server'
  | 'Multiple Client Servers'
  | 'Evaluating Setup First';

export type AiAgentOption =
  | 'Claude Code'
  | 'OpenAI Codex'
  | 'Cursor'
  | 'Custom MCP Client'
  | 'Not using AI agents yet';

export interface WhitelistFormInput {
  fullName: string;
  email: string;
  company: string;
  role: WhitelistRole;
  useCase: WhitelistUseCase;
  environment: WhitelistEnvironment;
  aiAgents: AiAgentOption[];
  projectNotes: string;
  consent: boolean;
}

export interface WhitelistSubmission extends WhitelistFormInput {
  id: string;
  submittedAt: string;
  status: 'Pending Review';
}

export interface WhitelistValidationErrors {
  fullName?: string;
  email?: string;
  company?: string;
  aiAgents?: string;
  projectNotes?: string;
  consent?: string;
}

export interface WhitelistOptionMeta<T extends string> {
  value: T;
  label: T;
  description: string;
}

export const WHITELIST_ROLE_OPTIONS: WhitelistOptionMeta<WhitelistRole>[] = [
  {
    value: 'Solo Builder',
    label: 'Solo Builder',
    description: 'Building and shipping side projects or micro SaaS solo',
  },
  {
    value: 'Indie Founder',
    label: 'Indie Founder',
    description: 'Running production apps with lean infrastructure budgets',
  },
  {
    value: 'Engineering Lead',
    label: 'Engineering Lead',
    description: 'Managing deployments and reliability for a small team',
  },
  {
    value: 'Agency / Studio',
    label: 'Agency / Studio',
    description: 'Hosting and monitoring multiple client applications',
  },
  {
    value: 'Platform Engineer',
    label: 'Platform Engineer',
    description: 'Standardizing secure self hosted delivery pipelines',
  },
];

export const WHITELIST_USE_CASE_OPTIONS: WhitelistOptionMeta<WhitelistUseCase>[] = [
  {
    value: 'Single VPS Production Apps',
    label: 'Single VPS Production Apps',
    description: 'Host web apps, APIs, and databases on one calm server',
  },
  {
    value: 'AI Agent Assisted Deployments',
    label: 'AI Agent Assisted Deployments',
    description: 'Let Claude Code or Codex deploy with human approval gates',
  },
  {
    value: 'Client Apps & Managed Databases',
    label: 'Client Apps & Managed Databases',
    description: 'Isolate client services with built in backups and metrics',
  },
  {
    value: 'Monitoring & Zero Downtime Rollouts',
    label: 'Monitoring & Zero Downtime Rollouts',
    description: 'Ship safely with live health checks and instant rollbacks',
  },
];

export const WHITELIST_ENVIRONMENT_OPTIONS: WhitelistOptionMeta<WhitelistEnvironment>[] = [
  {
    value: 'Linux VPS ($10 to $20/mo)',
    label: 'Linux VPS ($10 to $20/mo)',
    description: 'Hetzner, DigitalOcean, Vultr, or Linode cloud server',
  },
  {
    value: 'Dedicated Bare Metal Server',
    label: 'Dedicated Bare Metal Server',
    description: 'High performance dedicated hardware with full control',
  },
  {
    value: 'Multiple Client Servers',
    label: 'Multiple Client Servers',
    description: 'Separate production hosts across client environments',
  },
  {
    value: 'Evaluating Setup First',
    label: 'Evaluating Setup First',
    description: 'Testing architecture locally before moving production',
  },
];

export const WHITELIST_ROLES: WhitelistRole[] = WHITELIST_ROLE_OPTIONS.map((o) => o.value);
export const WHITELIST_USE_CASES: WhitelistUseCase[] = WHITELIST_USE_CASE_OPTIONS.map((o) => o.value);
export const WHITELIST_ENVIRONMENTS: WhitelistEnvironment[] = WHITELIST_ENVIRONMENT_OPTIONS.map((o) => o.value);

export const AI_AGENT_OPTIONS: AiAgentOption[] = [
  'Claude Code',
  'OpenAI Codex',
  'Cursor',
  'Custom MCP Client',
  'Not using AI agents yet',
];

export const INITIAL_WHITELIST_INPUT: WhitelistFormInput = {
  fullName: '',
  email: '',
  company: '',
  role: 'Indie Founder',
  useCase: 'Single VPS Production Apps',
  environment: 'Linux VPS ($10 to $20/mo)',
  aiAgents: ['Claude Code'],
  projectNotes: '',
  consent: false,
};

export const WHITELIST_STORAGE_KEY = 'deployos_whitelist_requests_v1';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateWhitelistStepOne(
  input: Pick<WhitelistFormInput, 'fullName' | 'email' | 'company'>
): Pick<WhitelistValidationErrors, 'fullName' | 'email' | 'company'> {
  const errors: Pick<WhitelistValidationErrors, 'fullName' | 'email' | 'company'> = {};

  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }

  const trimmedEmail = input.email.trim().toLowerCase();
  if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid work or personal email address.';
  }

  if (input.company.trim().length < 2) {
    errors.company = 'Please enter your company, team, or project name.';
  }

  return errors;
}

export function validateWhitelistInput(
  input: WhitelistFormInput
): WhitelistValidationErrors {
  const errors: WhitelistValidationErrors = {
    ...validateWhitelistStepOne(input),
  };

  if (input.aiAgents.length === 0) {
    errors.aiAgents = 'Select at least one option so we can tailor your onboarding.';
  }

  if (input.projectNotes.trim().length < 10) {
    errors.projectNotes =
      'Please share a short note about what you plan to deploy (at least 10 characters).';
  }

  if (!input.consent) {
    errors.consent = 'Please confirm that we may contact you regarding whitelist access.';
  }

  return errors;
}

export function hasValidationErrors(errors: WhitelistValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function createWhitelistSubmission(
  input: WhitelistFormInput,
  now = new Date()
): WhitelistSubmission {
  const year = now.getUTCFullYear();
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    ...input,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    company: input.company.trim(),
    projectNotes: input.projectNotes.trim(),
    id: `WL-${year}-${suffix}`,
    submittedAt: now.toISOString(),
    status: 'Pending Review',
  };
}

export function loadWhitelistSubmissions(): WhitelistSubmission[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WHITELIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWhitelistSubmission(
  submission: WhitelistSubmission
): WhitelistSubmission[] {
  const existing = loadWhitelistSubmissions();
  const deduped = existing.filter(
    (item) => item.email.toLowerCase() !== submission.email.toLowerCase()
  );
  const updated = [submission, ...deduped];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WHITELIST_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }
  return updated;
}

export function formatSubmissionAsJson(submission: WhitelistSubmission): string {
  return JSON.stringify(submission, null, 2);
}
