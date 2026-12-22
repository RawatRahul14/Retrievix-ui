import { RefreshCw } from 'lucide-react';
import type { SystemHealth } from '../../types/domain';

interface SystemStatusPillProps {
  health: SystemHealth | null;
  checking: boolean;
  onRefresh: () => void;
}

export function SystemStatusPill({
  health,
  checking,
  onRefresh,
}: SystemStatusPillProps) {
  let dotClass = 'bg-zinc-500';
  let label = 'Checking system';
  let detail = 'Querying /health and /ready';

  if (checking && !health) {
    dotClass = 'bg-zinc-400 animate-pulse';
    label = 'Connecting';
  } else if (health?.apiHealthy && health.databaseReady) {
    dotClass = 'bg-emerald-400/90';
    label = 'Knowledge system available';
    detail = `${health.application ?? 'Retrievix'} API & database ready`;
  } else if (health?.apiHealthy && health.databaseReady === false) {
    dotClass = 'bg-amber-400/90';
    label = 'API online · DB pending';
    detail = 'GET /health succeeded; GET /ready reported database unavailable';
  } else if (health && !health.apiHealthy) {
    dotClass = 'bg-zinc-500';
    label = 'System unreachable';
    detail = health.error ?? 'Backend API did not respond';
  }

  return (
    <button
      type="button"
      onClick={onRefresh}
      title={`${detail} — Click to recheck`}
      className="group inline-flex items-center gap-2 rounded-full border border-white/8 bg-[#111317] px-3 py-1.5 text-xs text-[#9ca3af] transition-colors hover:border-white/16 hover:text-[#edeef0]"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      <span>{label}</span>
      <RefreshCw
        className={`h-3 w-3 text-[#6b7280] transition-transform group-hover:text-[#9ca3af] ${
          checking ? 'animate-spin' : ''
        }`}
      />
    </button>
  );
}
