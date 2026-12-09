import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Layers,
  Lock,
  Mail,
  Server,
  Sparkles,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AUTHOR } from '../../data/deployos';
import {
  AI_AGENT_OPTIONS,
  INITIAL_WHITELIST_INPUT,
  WHITELIST_ENVIRONMENT_OPTIONS,
  WHITELIST_ROLE_OPTIONS,
  WHITELIST_USE_CASE_OPTIONS,
  createWhitelistSubmission,
  formatSubmissionAsJson,
  hasValidationErrors,
  loadWhitelistSubmissions,
  saveWhitelistSubmission,
  validateWhitelistInput,
  validateWhitelistStepOne,
  type AiAgentOption,
  type WhitelistEnvironment,
  type WhitelistFormInput,
  type WhitelistRole,
  type WhitelistSubmission,
  type WhitelistUseCase,
  type WhitelistValidationErrors,
} from '../../utils/whitelist';
import { DeployOSLogo } from './DeployOSLogo';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../ui/dialog';
import { ScrollArea } from '../ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { submitWhitelistToServer } from '../../lib/adminApi';
import { createWhitelistRequestInFirestore } from '../../lib/firebase';
import { cn } from '../../lib/utils';

interface WhitelistRequestFormProps {
  mode?: 'inline' | 'modal';
  onSubmitted?: (submission: WhitelistSubmission) => void;
  onStepChange?: (step: 1 | 2) => void;
  step?: 1 | 2;
}

export function WhitelistRequestForm({
  mode = 'inline',
  onSubmitted,
  onStepChange,
  step: controlledStep,
}: WhitelistRequestFormProps) {
  const isModal = mode === 'modal';
  const [internalStep, setInternalStep] = useState<1 | 2>(1);
  const currentStep = controlledStep ?? internalStep;

  const setStep = (next: 1 | 2) => {
    setInternalStep(next);
    onStepChange?.(next);
  };

  const [form, setForm] = useState<WhitelistFormInput>(INITIAL_WHITELIST_INPUT);
  const [errors, setErrors] = useState<WhitelistValidationErrors>({});
  const [submitted, setSubmitted] = useState<WhitelistSubmission | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedCount, setSavedCount] = useState<number>(() => loadWhitelistSubmissions().length);
  const [copiedJson, setCopiedJson] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState({ top: false, bottom: false });

  const updateScrollEdges = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const top = el.scrollTop > 6;
    const bottom = el.scrollHeight - el.clientHeight - el.scrollTop > 6;
    setScrollEdges((prev) =>
      prev.top === top && prev.bottom === bottom ? prev : { top, bottom }
    );
  }, []);

  useEffect(() => {
    if (!isModal) return;
    const el = viewportRef.current;
    if (!el) return;

    el.scrollTo({ top: 0, behavior: 'smooth' });
    const raf = window.requestAnimationFrame(updateScrollEdges);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateScrollEdges())
        : null;
    resizeObserver?.observe(el);
    if (el.firstElementChild) {
      resizeObserver?.observe(el.firstElementChild);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
    };
  }, [isModal, currentStep, submitted, updateScrollEdges]);

  const scrollFirstErrorIntoView = useCallback(() => {
    if (!isModal) return;
    window.requestAnimationFrame(() => {
      const container = viewportRef.current;
      const firstInvalid = container?.querySelector<HTMLElement>(
        '[aria-invalid="true"], [role="alert"]'
      );
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      updateScrollEdges();
    });
  }, [isModal, updateScrollEdges]);

  const idPrefix = isModal ? 'wl-modal' : 'wl-inline';
  const notesLength = form.projectNotes.trim().length;

  const toggleAgent = (agent: AiAgentOption) => {
    setForm((prev) => {
      const exists = prev.aiAgents.includes(agent);
      const nextAgents = exists
        ? prev.aiAgents.filter((a) => a !== agent)
        : [...prev.aiAgents, agent];
      return { ...prev, aiAgents: nextAgents };
    });
    if (errors.aiAgents) {
      setErrors((prev) => ({ ...prev, aiAgents: undefined }));
    }
  };

  const handleContinueToStepTwo = (e?: MouseEvent<HTMLButtonElement>) => {
    e?.preventDefault();
    const stepOneErrors = validateWhitelistStepOne(form);
    setErrors((prev) => ({
      ...prev,
      fullName: stepOneErrors.fullName,
      email: stepOneErrors.email,
      company: stepOneErrors.company,
    }));
    if (hasValidationErrors(stepOneErrors)) {
      toast.error('Please complete your contact details to continue.');
      scrollFirstErrorIntoView();
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (isModal && currentStep === 1) {
      handleContinueToStepTwo();
      return;
    }

    const validationErrors = validateWhitelistInput(form);
    setErrors(validationErrors);
    if (hasValidationErrors(validationErrors)) {
      if (isModal && (validationErrors.fullName || validationErrors.email || validationErrors.company)) {
        setStep(1);
      }
      toast.error('Please review the highlighted fields before submitting.');
      scrollFirstErrorIntoView();
      return;
    }

    setSubmitting(true);
    const localRecord = createWhitelistSubmission(form);
    const safeDocId = localRecord.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const source = isModal ? 'modal_dialog' : 'landing_inline';

    const payload = {
      id: safeDocId,
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      company: form.company.trim(),
      role: form.role,
      useCase: form.useCase,
      serverSetup: form.environment,
      aiAgents: form.aiAgents,
      notes: form.projectNotes.trim(),
      source,
    } as const;

    try {
      const [serverRes] = await Promise.allSettled([
        submitWhitelistToServer(payload),
        createWhitelistRequestInFirestore(payload),
      ]);

      if (serverRes.status === 'rejected') {
        throw serverRes.reason;
      }

      const finalRecord: WhitelistSubmission = {
        ...localRecord,
        id: serverRes.value.client.id,
        submittedAt: serverRes.value.client.submittedAt,
      };
      const updatedList = saveWhitelistSubmission(finalRecord);
      setSavedCount(updatedList.length);
      setSubmitted(finalRecord);
      toast.success(`Whitelist request ${finalRecord.id} received`);
      onSubmitted?.(finalRecord);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit whitelist request.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySubmission = async () => {
    if (!submitted) return;
    try {
      await navigator.clipboard.writeText(formatSubmissionAsJson(submitted));
    } catch {
      // Fallback ignored
    }
    setCopiedJson(true);
    toast.success('Request details copied as JSON');
    window.setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleDownloadSubmission = () => {
    if (!submitted) return;
    const blob = new Blob([formatSubmissionAsJson(submitted)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deployos-whitelist-${submitted.id.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Whitelist request JSON downloaded');
  };

  const handleReset = () => {
    setForm(INITIAL_WHITELIST_INPUT);
    setErrors({});
    setSubmitted(null);
    setStep(1);
  };

  const inputBaseClass = (hasError?: boolean) =>
    cn(
      'h-10 sm:h-10.5 w-full rounded-xl border bg-slate-50/60 pl-9.5 pr-3.5 text-base sm:text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-700 dark:hover:bg-[#0E1629] dark:focus:bg-[#0E1629]',
      hasError
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70'
        : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15 dark:border-slate-800 dark:focus:border-sky-400 dark:focus:ring-sky-400/15'
    );

  if (submitted) {
    const confirmationContent = (
      <div className={cn(isModal ? 'p-4 sm:p-6 space-y-4 sm:space-y-5' : 'space-y-5')}>
        <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-semibold text-slate-950 dark:text-white">
                Whitelist request received
              </div>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Thank you, {submitted.fullName}. Your access request for{' '}
                <strong className="font-medium text-slate-900 dark:text-white">
                  {submitted.company}
                </strong>{' '}
                is queued for review. Onboarding credentials will be sent to{' '}
                <span className="font-mono text-xs text-slate-900 dark:text-sky-300">
                  {submitted.email}
                </span>
                .
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-[#090D16] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Recorded Client Application
            </span>
            <span className="font-mono text-xs font-medium text-[#2563EB] dark:text-sky-400 tabular-nums">
              {submitted.id} · {submitted.status}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Role</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {submitted.role}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Primary Use Case</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {submitted.useCase}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Server Environment</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {submitted.environment}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">AI Coding Agents</dt>
              <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                {submitted.aiAgents.join(', ')}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleCopySubmission}>
              {copiedJson ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied JSON</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy JSON</span>
                </>
              )}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadSubmission}>
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </Button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
            >
              Submit another
            </button>
          </div>

          <Button asChild variant="brand" size="sm">
            <a href={AUTHOR.url} target="_blank" rel="noreferrer">
              <span>Explore Creator Portfolio</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>
      </div>
    );

    if (isModal) {
      return (
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-white to-transparent transition-opacity duration-200 dark:from-[#0D1322]',
              scrollEdges.top ? 'opacity-100' : 'opacity-0'
            )}
          />
          <ScrollArea
            type="auto"
            className="flex min-h-0 flex-1 flex-col"
            viewportRef={viewportRef}
            onViewportScroll={updateScrollEdges}
            viewportClassName="min-h-0 flex-1 overscroll-contain scroll-smooth"
          >
            {confirmationContent}
          </ScrollArea>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-0 z-10 h-7 bg-gradient-to-t from-white via-white/80 to-transparent transition-opacity duration-200 dark:from-[#0D1322] dark:via-[#0D1322]/80',
              scrollEdges.bottom ? 'opacity-100' : 'opacity-0'
            )}
          />
        </div>
      );
    }

    return confirmationContent;
  }

  const renderProfileFields = () => (
    <div className="space-y-3.5 sm:space-y-4">
      {!isModal && (
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
          <span className="font-mono text-[#2563EB] dark:text-sky-400">01</span>
          <span>Contact &amp; Role</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Full Name <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id={`${idPrefix}-name`}
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={form.fullName}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, fullName: e.target.value }));
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
              }}
              aria-invalid={Boolean(errors.fullName)}
              className={inputBaseClass(Boolean(errors.fullName))}
            />
          </div>
          {errors.fullName && (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.fullName}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Work Email <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id={`${idPrefix}-email`}
              type="email"
              autoComplete="email"
              placeholder="alex@company.com"
              value={form.email}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, email: e.target.value }));
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              className={inputBaseClass(Boolean(errors.email))}
            />
          </div>
          {errors.email && (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-company`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Company or Project <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id={`${idPrefix}-company`}
              type="text"
              placeholder="Acme SaaS"
              value={form.company}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, company: e.target.value }));
                if (errors.company) setErrors((prev) => ({ ...prev, company: undefined }));
              }}
              aria-invalid={Boolean(errors.company)}
              className={inputBaseClass(Boolean(errors.company))}
            />
          </div>
          {errors.company && (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.company}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-role`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Your Role
          </label>
          <Select
            value={form.role}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, role: value as WhitelistRole }))
            }
          >
            <SelectTrigger
              id={`${idPrefix}-role`}
              aria-label="Your Role"
              icon={<Briefcase className="h-4 w-4" />}
            >
              <SelectValue placeholder="Select your role" />
            </SelectTrigger>
            <SelectContent>
              {WHITELIST_ROLE_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  description={option.description}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );

  const renderStackFields = () => (
    <div className="space-y-3.5 sm:space-y-4">
      {!isModal && (
        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-xs font-semibold text-slate-900 dark:text-slate-100">
          <span className="font-mono text-[#2563EB] dark:text-sky-400">02</span>
          <span>Infrastructure &amp; AI Stack</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-usecase`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Primary Use Case
          </label>
          <Select
            value={form.useCase}
            onValueChange={(value) =>
              setForm((prev) => ({ ...prev, useCase: value as WhitelistUseCase }))
            }
          >
            <SelectTrigger
              id={`${idPrefix}-usecase`}
              aria-label="Primary Use Case"
              icon={<Layers className="h-4 w-4" />}
            >
              <SelectValue placeholder="Select primary use case" />
            </SelectTrigger>
            <SelectContent>
              {WHITELIST_USE_CASE_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  description={option.description}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-env`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Target Server Setup
          </label>
          <Select
            value={form.environment}
            onValueChange={(value) =>
              setForm((prev) => ({
                ...prev,
                environment: value as WhitelistEnvironment,
              }))
            }
          >
            <SelectTrigger
              id={`${idPrefix}-env`}
              aria-label="Target Server Setup"
              icon={<Server className="h-4 w-4" />}
            >
              <SelectValue placeholder="Select target server" />
            </SelectTrigger>
            <SelectContent>
              {WHITELIST_ENVIRONMENT_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  description={option.description}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            AI Coding Agents You Use <span className="text-rose-500">*</span>
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {form.aiAgents.length} selected
          </span>
        </div>
        <div
          role="group"
          aria-label="Select AI coding agents"
          className="flex flex-wrap gap-1.5 sm:gap-2"
        >
          {AI_AGENT_OPTIONS.map((agent) => {
            const active = form.aiAgents.includes(agent);
            return (
              <button
                key={agent}
                type="button"
                onClick={() => toggleAgent(agent)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-all cursor-pointer whitespace-nowrap',
                  active
                    ? 'border-[#2563EB] bg-blue-50/90 text-[#2563EB] shadow-2xs dark:border-sky-400 dark:bg-blue-950/60 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-[#0E1629] dark:hover:text-slate-200'
                )}
              >
                {active ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Sparkles className="h-3 w-3 opacity-50 shrink-0" />
                )}
                <span>{agent}</span>
              </button>
            );
          })}
        </div>
        {errors.aiAgents && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.aiAgents}</span>
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-notes`}
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            What are you planning to deploy? <span className="text-rose-500">*</span>
          </label>
          <span
            className={cn(
              'font-mono text-[11px] tabular-nums',
              notesLength >= 10
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500'
            )}
          >
            {notesLength >= 10 ? `${notesLength} chars · Ready` : `${notesLength}/10 min`}
          </span>
        </div>
        <textarea
          id={`${idPrefix}-notes`}
          rows={isModal ? 2 : 3}
          placeholder="Tell us about your stack, number of apps, databases, and timeline..."
          value={form.projectNotes}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, projectNotes: e.target.value }));
            if (errors.projectNotes) {
              setErrors((prev) => ({ ...prev, projectNotes: undefined }));
            }
          }}
          aria-invalid={Boolean(errors.projectNotes)}
          className={cn(
            'w-full min-h-[72px] sm:min-h-[82px] rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-base sm:text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#0B1120] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-700 dark:hover:bg-[#0E1629] dark:focus:bg-[#0E1629] resize-none',
            errors.projectNotes
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/70'
              : 'border-slate-200 focus:border-[#2563EB] focus:ring-[#2563EB]/15 dark:border-slate-800 dark:focus:border-sky-400 dark:focus:ring-sky-400/15'
          )}
        />
        {errors.projectNotes && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.projectNotes}</span>
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          className={cn(
            'flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs leading-relaxed transition-colors cursor-pointer select-none',
            form.consent
              ? 'border-[#2563EB]/40 bg-blue-50/40 text-slate-700 dark:border-sky-400/35 dark:bg-blue-950/25 dark:text-slate-200'
              : errors.consent
                ? 'border-rose-400 bg-rose-50/40 text-slate-600 dark:border-rose-500/70 dark:bg-rose-950/20 dark:text-slate-300'
                : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:border-slate-700'
          )}
        >
          <input
            type="checkbox"
            checked={form.consent}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, consent: e.target.checked }));
              if (errors.consent) setErrors((prev) => ({ ...prev, consent: undefined }));
            }}
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors',
              form.consent
                ? 'border-[#2563EB] bg-[#2563EB] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-[#0D1322]'
            )}
          >
            {form.consent && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
          <span>
            I agree to share this onboarding information to receive DeployOS whitelist access and private setup instructions.
          </span>
        </label>
        {errors.consent && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.consent}</span>
          </p>
        )}
      </div>
    </div>
  );

  if (isModal) {
    return (
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 h-5 bg-gradient-to-b from-white to-transparent transition-opacity duration-200 dark:from-[#0D1322]',
              scrollEdges.top ? 'opacity-100' : 'opacity-0'
            )}
          />
          <ScrollArea
            type="auto"
            className="flex min-h-0 flex-1 flex-col"
            viewportRef={viewportRef}
            onViewportScroll={updateScrollEdges}
            viewportClassName="min-h-0 flex-1 overscroll-contain scroll-smooth"
          >
            <div className="px-4 sm:px-6 py-4">
              {currentStep === 1 ? renderProfileFields() : renderStackFields()}
            </div>
          </ScrollArea>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-0 z-10 h-7 bg-gradient-to-t from-white via-white/80 to-transparent transition-opacity duration-200 dark:from-[#0D1322] dark:via-[#0D1322]/80',
              scrollEdges.bottom ? 'opacity-100' : 'opacity-0'
            )}
          />
        </div>

        <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 border-t border-slate-200/85 bg-[#F8FAFC]/95 px-4 sm:px-6 py-3 sm:py-3.5 dark:border-slate-800/85 dark:bg-[#090D16]/95">
          <div className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              Step {currentStep} of 2 ·{' '}
              {savedCount > 0 ? `${savedCount} saved on this device` : 'Reviewed directly by Yassine'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 sm:gap-2.5 w-full sm:w-auto">
            {currentStep === 2 && (
              <Button
                type="button"
                variant="secondaryOrbit"
                size="sm"
                onClick={() => setStep(1)}
                className="h-10 sm:h-9.5 px-3.5 sm:px-4 shrink-0 hover:[&_svg]:-translate-x-0.5"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                <span>Back</span>
              </Button>
            )}

            {currentStep === 1 ? (
              <Button
                key="step-1-continue"
                type="button"
                variant="brand"
                size="sm"
                onClick={handleContinueToStepTwo}
                className="h-10 sm:h-9.5 px-5 flex-1 sm:flex-none"
              >
                <span>Continue to Stack</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                key="step-2-submit"
                type="submit"
                variant="brand"
                size="sm"
                disabled={submitting}
                className="h-10 sm:h-9.5 px-4 sm:px-5 flex-1 sm:flex-none"
              >
                <span>{submitting ? 'Submitting...' : 'Submit Whitelist Request'}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {renderProfileFields()}
      {renderStackFields()}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span>
            Private whitelist review ·{' '}
            {savedCount > 0 ? `${savedCount} saved on this device` : 'Reviewed directly by Yassine'}
          </span>
        </div>

        <Button
          type="submit"
          variant="brand"
          size="lg"
          disabled={submitting}
          className="w-full sm:w-auto px-6"
        >
          <span>{submitting ? 'Submitting...' : 'Submit Whitelist Request'}</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}

interface WhitelistRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WhitelistRequestDialog({
  open,
  onOpenChange,
}: WhitelistRequestDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(() => {
        setStep(1);
        setIsSubmitted(false);
      }, 200);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col w-[calc(100%-1.25rem)] sm:w-[calc(100%-2.5rem)] max-w-[640px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] gap-0 overflow-hidden rounded-2xl border border-slate-200/95 bg-white p-0 shadow-2xl shadow-slate-950/20 dark:border-slate-800 dark:bg-[#0D1322] dark:shadow-black/60">
        <div
          aria-hidden="true"
          className="h-[2px] w-full shrink-0 bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] to-transparent"
        />

        <div className="shrink-0 border-b border-slate-200/80 px-4 sm:px-6 pt-3.5 sm:pt-4.5 pb-3.5 sm:pb-4 dark:border-slate-800/80">
          <div className="flex items-center gap-2 pr-8">
            <DeployOSLogo size="sm" showWordmark={false} />
            <span className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
              Private Access Whitelist
            </span>
          </div>

          <DialogTitle className="mt-1.5 text-lg sm:text-[21px] font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
            Request DeployOS Access
          </DialogTitle>

          <DialogDescription className="mt-0.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Share your profile and server setup to receive private onboarding credentials.
          </DialogDescription>

          {!isSubmitted && (
            <div className="mt-3 flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={cn(
                  'inline-flex items-center gap-1.5 sm:gap-2 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  step === 1
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/70 dark:text-sky-300'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <span
                  className={cn(
                    'flex h-4.5 w-4.5 items-center justify-center rounded-full font-mono text-[10px] font-semibold',
                    step === 1
                      ? 'bg-[#2563EB] text-white dark:bg-sky-400 dark:text-slate-950'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  )}
                >
                  {step === 2 ? <Check className="h-3 w-3 stroke-[3]" /> : '1'}
                </span>
                <span>Your Details</span>
              </button>

              <div className="h-[1.5px] flex-1 bg-slate-200 dark:bg-slate-800 overflow-hidden rounded-full">
                <div
                  className={cn(
                    'h-full bg-[#2563EB] dark:bg-sky-400 transition-all duration-300',
                    step === 2 ? 'w-full' : 'w-0'
                  )}
                />
              </div>

              <div
                className={cn(
                  'inline-flex items-center gap-1.5 sm:gap-2 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  step === 2
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/70 dark:text-sky-300'
                    : 'text-slate-400 dark:text-slate-500'
                )}
              >
                <span
                  className={cn(
                    'flex h-4.5 w-4.5 items-center justify-center rounded-full font-mono text-[10px] font-semibold',
                    step === 2
                      ? 'bg-[#2563EB] text-white dark:bg-sky-400 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  )}
                >
                  2
                </span>
                <span>Stack &amp; Scope</span>
              </div>
            </div>
          )}
        </div>

        <WhitelistRequestForm
          mode="modal"
          step={step}
          onStepChange={setStep}
          onSubmitted={() => setIsSubmitted(true)}
        />
      </DialogContent>
    </Dialog>
  );
}
