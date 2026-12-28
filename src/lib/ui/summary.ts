/** Fills a result card's calculation summary with label/value rows. */
export function setSummary(result: HTMLElement, rows: [string, string][]) {
  const box = result.querySelector<HTMLElement>('[data-out="summary"]');
  if (!box) return;
  box.innerHTML = rows
    .map(
      ([k, v]) =>
        `<div class="flex items-center justify-between gap-3 py-2"><span class="min-w-0 text-muted">${k}</span><span class="shrink-0 whitespace-nowrap text-right font-semibold text-ink">${v}</span></div>`,
    )
    .join('');
}

export const CLIMATE_LABEL: Record<string, string> = {
  cool: 'Cool (IECC 5 to 8)',
  mixed: 'Mixed (IECC 3 and 4)',
  hot: 'Hot (IECC 1 and 2)',
};
