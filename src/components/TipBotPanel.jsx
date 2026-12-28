import React, { useEffect, useMemo, useState, useRef } from 'react';

const emptySettings = {
  confirmTips: true,
  numberTipEnabled: true,
  maxTip: 0,
  limit: 0,
  rateLimit: 0,
  random: { enabled: false, min: 1, max: 100 },
  guessGame: { enabled: false, target: 0, guesses: 0 },
  regexTip: { enabled: false, broadcasterRules: false, publicChat: false, pattern: '', perMatch: 1, rules: [] },
  buy: { enabled: false, limit: 0, minPackage: -1, maxPackage: -1 },
};

const BROADCASTER_RULES_WARNING = `CAUTION: this lets the broadcaster put a price on words you type.

If they PM "hello = 5", every "hello" you send, by PM (or in public chat, if you switch that on), asks for a 5-token tip. They choose the words and the amounts, and can change the amounts at any time.

Only your spending limits and "Confirm before tipping" stand in the way. With confirmations off, tips go out without asking, up to your limits. Tipped tokens can't be got back.

Don't be stupid: set low limits, keep confirmations on, check the phrase list before you type, and never risk more than you can afford to lose.

Let the broadcaster add phrases?`;

function send(type, payload = undefined, extra = {}) {
  window.postMessage({ source: 'tip-bot-ui', type, payload, ...extra }, '*');
}

function asField(value) {
  return value === undefined || value === null ? '' : String(value);
}

function normalizeStatus(status) {
  const settings = status?.settings || emptySettings;
  return {
    settingsReady: !!status?.settingsReady,
    settingsError: !!status?.settingsError,
    stopped: !!status?.stopped,
    settings: {
      ...emptySettings,
      ...settings,
      random: { ...emptySettings.random, ...(settings.random || {}) },
      guessGame: { ...emptySettings.guessGame, ...(settings.guessGame || {}) },
      regexTip: { ...emptySettings.regexTip, ...(settings.regexTip || {}) },
      buy: { ...emptySettings.buy, ...(settings.buy || {}) },
    },
    currentlyTipped: status?.currentlyTipped || 0,
    currentlyBought: status?.currentlyBought || 0,
    tokensInLastMinute: status?.tokensInLastMinute || 0,
    availableToTip: status?.availableToTip ?? null,
    repeatActive: !!status?.repeatActive,
    buyAvailable: Array.isArray(status?.buyAvailable) ? status.buyAvailable : [],
    spending: status?.spending || { today: 0, period: 0, total: 0, recentDays: [] },
    spendingLoading: !!status?.spendingLoading,
  };
}

function toDraft(settings) {
  return {
    confirmTips: settings.confirmTips !== false,
    numberTipEnabled: settings.numberTipEnabled !== false,
    maxTip: asField(settings.maxTip),
    limit: asField(settings.limit),
    rateLimit: asField(settings.rateLimit),
    random: {
      enabled: !!settings.random.enabled,
      min: asField(settings.random.min),
      max: asField(settings.random.max),
    },
    guessGame: {
      enabled: !!settings.guessGame.enabled,
      target: asField(settings.guessGame.target),
    },
    regexTip: {
      enabled: !!settings.regexTip.enabled,
      broadcasterRules: !!settings.regexTip.broadcasterRules,
      publicChat: !!settings.regexTip.publicChat,
      pattern: '',
      perMatch: 1,
      rules: (settings.regexTip.rules || []).map(rule => ({ ...rule, perMatch: asField(rule.perMatch) })),
    },
    buy: {
      enabled: !!settings.buy.enabled,
      limit: asField(settings.buy.limit),
      minPackage: asField(settings.buy.minPackage),
      maxPackage: asField(settings.buy.maxPackage),
    },
  };
}

function Field({ label, value, onChange, width = 'w-24' }) {
  return (
    <label className="flex items-center justify-between gap-3 text-slate-300">
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        pattern="-?[0-9]*"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${width} appearance-none rounded-lg border border-white/10 bg-slate-950/80 px-2 py-1 text-right font-mono tabular-nums text-slate-100 outline-none ring-cyan-400/40 transition placeholder:text-slate-600 focus:border-cyan-300/50 focus:ring-2`}
      />
    </label>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 text-slate-200">
      <span>{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-cyan-400' : 'bg-slate-700'}`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${checked ? 'left-6' : 'left-1'}`}
        />
      </button>
    </label>
  );
}

function PauseButton({ stopped, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${stopped ? 'border-red-600 bg-white text-red-700 hover:bg-red-50' : 'border-white bg-red-600 text-white hover:bg-red-700'} ${className}`}
    >
      {stopped ? '▶ Paused · Resume' : '❚❚ Pause tipping'}
    </button>
  );
}

function Section({ title, children, tone = 'default' }) {
  // The spending-limits box is amber so it never blends into the tip settings around it.
  const box = tone === 'limits' ? 'border-amber-400/50 bg-amber-400/[0.07]' : 'border-white/20 bg-white/[0.05]';
  const heading = tone === 'limits' ? 'text-amber-200' : 'text-cyan-100';
  return (
    <section className={`rounded-2xl border ${box} p-3 shadow-inner shadow-black/10`}>
      <h3 className={`mb-3 text-sm font-semibold uppercase tracking-[0.14em] ${heading}`}>{title}</h3>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export default function TipBotPanel() {
  const [status, setStatus] = useState(() => normalizeStatus(null));
  const [draft, setDraft] = useState(() => toDraft(emptySettings));
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(true);
  const [collapsed, setCollapsed] = useState(true); // Every page starts minimized.
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const revision = useRef(0);
  const inFlight = useRef(false);

  useEffect(() => {
    function onMessage(event) {
      if (event.source !== window || event.data?.source !== 'tip-bot-page' || event.data.type !== 'state') return;
      const nextStatus = normalizeStatus(event.data.payload);
      setStatus(nextStatus);
      if (!dirty) setDraft(toDraft(nextStatus.settings));
    }

    // A broadcaster added a rule while the panel has unsaved edits: put it in the draft too,
    // so saving those edits doesn't drop it.
    function onRuleAdded(event) {
      if (!dirty || event.source !== window || event.data?.source !== 'tip-bot-ui' || event.data.type !== 'rule:added') return;
      const { rule } = event.data.payload;
      revision.current++;
      setDraft((d) => {
        try { return { ...d, regexTip: { ...d.regexTip, rules: globalThis.tipBotSettingsStore.mergeRule(d.regexTip.rules, rule) } }; }
        catch { return d; }
      });
    }

    function onKeyDown(event) {
      if (event.key !== 'Enter' || event.isComposing || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
      const target = event.target;
      if (!target?.matches?.('textarea,input[type=text],input:not([type]),[contenteditable=true],[contenteditable=""],[contenteditable=plaintext-only]')) return;
      const value = target.isContentEditable ? target.textContent : target.value;
      if (!/^update\s+limits$/i.test(value?.trim())) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (target.isContentEditable) target.textContent = '';
      else {
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target), 'value')?.set;
        if (setter) setter.call(target, ''); else target.value = '';
      }
      target.dispatchEvent(new Event('input', {bubbles:true}));
      setOpen(true);
      setCollapsed(false);
      requestAnimationFrame(() => {
        const field = document.querySelector('tip-bot-panel')?.shadowRoot?.querySelector('input');
        field?.focus(); field?.select();
      });
    }

    function onToggle() {
      setOpen((value) => !value);
    }

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('message', onMessage);
    window.addEventListener('message', onRuleAdded);
    window.addEventListener('tip-bot-ui:toggle', onToggle);
    send('state:request');

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('message', onMessage);
      window.removeEventListener('message', onRuleAdded);
      window.removeEventListener('tip-bot-ui:toggle', onToggle);
    };
  }, [dirty]);

  const update = (updater) => {
    if (!status.settingsReady) return;
    revision.current++;
    setSaveError('');
    setDraft((current) => (typeof updater === 'function' ? updater(current) : updater));
    setDirty(true);
    setSaved(false);
  };

  async function save() {
    if (inFlight.current || !status.settingsReady) return;
    const rev = revision.current;
    inFlight.current = true;
    setSaving(true);
    setSaveError('');
    try {
      await globalThis.tipBotSettingsStore.save(draft);
      if (revision.current === rev) { setDirty(false); setSaved(true); }
    } catch (error) {
      setSaveError(String(error.message || error));
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  // Pausing takes one click. Resuming asks first, so a panicked double-click can't undo it.
  function toggleStopped() {
    if (status.stopped && !window.confirm('Resume tipping? Check your spending limits first: they are what protects your tokens, not the pause button.')) return;
    globalThis.tipBotSettingsStore.setStopped(!status.stopped).catch((error) => setSaveError(String(error.message || error)));
  }

  useEffect(() => {
    if (!dirty || !status.settingsReady || saving || saveError) return;
    const timer = setTimeout(() => {
      try { globalThis.tipBotSettingsStore.normalize(draft, true); }
      catch (error) { setSaveError(String(error.message || error)); return; }
      save();
    }, 1000);
    return () => clearTimeout(timer);
  }, [draft, dirty, status.settingsReady, saving]);

  const statusLine = useMemo(() => {
    const parts = [
      `Available ${status.availableToTip === null ? 'n/a' : `${status.availableToTip} tk`}`,
      `Tipped ${status.currentlyTipped} tk`,
    ];
    if (status.settings.rateLimit !== -1) parts.push(`${status.tokensInLastMinute}/${status.settings.rateLimit}/min`);
    if (status.repeatActive) parts.push('repeating');
    if (status.settings.guessGame.enabled) parts.push(`guess ${status.settings.guessGame.guesses || 0}/3`);
    return parts.join(' · ');
  }, [status]);

  if (!open) return null;

  if (collapsed) {
    return (
      <div className="tip-bot-root fixed right-5 top-20 z-[2147483647] flex gap-2">
        <button type="button" aria-expanded="false" className="rounded-xl border-2 border-slate-950 bg-white px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg shadow-black/50 hover:bg-slate-200" onClick={() => setCollapsed(false)}>
          ⚙ TipBot settings
        </button>
        <PauseButton stopped={status.stopped} onClick={toggleStopped} className="shadow-lg shadow-black/50" />
      </div>
    );
  }

  return (
    <div className="tip-bot-root fixed right-5 top-20 z-[2147483647] w-[400px] max-w-[calc(100vw-40px)] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/95 text-sm text-slate-100 shadow-2xl shadow-black/50 backdrop-blur-xl">
      <div className="space-y-3 border-b border-white/10 bg-white/[0.04] px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-base font-semibold tracking-tight">Tip Bot</div>
            <div className="text-xs text-slate-400">1.2.19 · Saved phrase rules</div>
          </div>
          <button type="button" aria-expanded="true" className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-slate-200" onClick={() => setCollapsed(true)}>
            Minimize
          </button>
        </div>
        <PauseButton stopped={status.stopped} onClick={toggleStopped} className="w-full" />
      </div>

        <div className="max-h-[calc(100vh-270px)] space-y-5 overflow-y-auto p-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-xs text-cyan-100">{statusLine}</div>

          {(saveError || status.settingsError) && <p className="text-xs text-rose-300">{saveError || 'Settings unavailable; tipping blocked. Reload the page.'}</p>}
          <Section title="Spending limits" tone="limits">
            <p className="text-xs text-slate-300">These token limits apply to every TipBot tip on this page.</p>
            <Field label="Max tip" value={draft.maxTip} onChange={(value) => update((d) => ({ ...d, maxTip: value }))} />
            <Field label="Limit per page" value={draft.limit} onChange={(value) => update((d) => ({ ...d, limit: value }))} />
            <Field label="Rate / min" value={draft.rateLimit} onChange={(value) => update((d) => ({ ...d, rateLimit: value }))} />
            <p className="text-xs text-slate-300">Entering <b>0</b> will block all tips.</p>
            <p className="text-xs text-slate-300">Entering <b>-1</b> will remove that limit, so it’s unlimited.</p>
            <p className="text-xs text-slate-300">Reloading the page resets the counters.</p>
            <Toggle label="Confirm before tipping (resets on reload)" checked={draft.confirmTips} onChange={value => update(d => ({...d, confirmTips:value}))} />
          </Section>

          <Section title="Number messages">
            <Toggle label="Number tips" checked={draft.numberTipEnabled} onChange={(value) => update((d) => ({ ...d, numberTipEnabled: value, guessGame: { ...d.guessGame, enabled: value ? false : d.guessGame.enabled } }))} />
            <p className="text-xs text-slate-300">A PM containing just “10” requests a 10-token tip.</p>
            <Toggle label="Guess game" checked={draft.guessGame.enabled} onChange={(value) => update((d) => ({ ...d, numberTipEnabled: value ? false : d.numberTipEnabled, guessGame: { ...d.guessGame, enabled: value } }))} />
            <div className="ml-3 border-l-2 border-white/15 pl-3">
              <Field label="Target" value={draft.guessGame.target} onChange={(value) => update((d) => ({ ...d, guessGame: { ...d.guessGame, target: value } }))} />
            </div>
            <p className="text-xs text-slate-300">Choose one mode at a time. In Guess game, numbers are guesses. An exact guess requests double and clears the target.</p>
          </Section>

          <Section title="Random tips">
            <Toggle label="Random" checked={draft.random.enabled} onChange={(value) => update((d) => ({ ...d, random: { ...d.random, enabled: value } }))} />
            <div className="grid grid-cols-2 gap-2">
              <Field label="Min" value={draft.random.min} width="w-20" onChange={(value) => update((d) => ({ ...d, random: { ...d.random, min: value } }))} />
              <Field label="Max" value={draft.random.max} width="w-20" onChange={(value) => update((d) => ({ ...d, random: { ...d.random, max: value } }))} />
            </div>
          </Section>

          <Section title="Phrases">
            <Toggle label="Phrase tips" checked={draft.regexTip.enabled} onChange={enabled => update(d => ({...d, regexTip:{...d.regexTip, enabled}}))} />
            <p className="tb-rule-hint">Your phrases tip when the broadcaster PMs them. Phrases from a broadcaster tip when you say them. Whole words only. First matching enabled rule wins.</p>
            <Toggle label="Broadcaster can add phrases" checked={draft.regexTip.broadcasterRules} onChange={broadcasterRules => {
              if (!status.settingsReady || (broadcasterRules && !window.confirm(BROADCASTER_RULES_WARNING))) return;
              update(d => ({...d, regexTip:{...d.regexTip, broadcasterRules}}));
            }} />
            <p className="tb-rule-hint">A PM like “good boy = 20” adds the phrase at 20 tokens. It tips when you say “good boy” by PM in that broadcaster’s room. Requires Phrase tips. Prices must be positive whole numbers within all three limits. If all are unlimited, the maximum price is 100 tokens.</p>
            <Toggle label="Broadcaster’s phrases: also tip when I say them in public chat" checked={draft.regexTip.publicChat} onChange={publicChat => update(d => ({...d, regexTip:{...d.regexTip, publicChat}}))} />
            {draft.regexTip.rules.map((rule, index) => {
              const changeRule = patch => update(d => ({...d, regexTip:{...d.regexTip, rules:d.regexTip.rules.map((r,j) => j === index ? {...r,...patch} : r)}}));
              return <div className="tb-rule" key={index}>
                <div className="tb-rule-head"><strong>Rule {index+1}{rule.from ? ` · from ${rule.from}` : ''}</strong><button type="button" className="tb-remove" aria-label={`Remove rule ${index+1}`} onClick={() => update(d => ({...d,regexTip:{...d.regexTip,rules:d.regexTip.rules.filter((_,j) => j !== index)}}))}>Remove</button></div>
                <Toggle label="Enabled" checked={rule.enabled} onChange={enabled => changeRule({enabled})} />
                <label className="tb-field">Phrase<input value={rule.phrase} onChange={e => changeRule({phrase:e.target.value})} placeholder="Such as good boy" spellCheck={false} autoComplete="off" /></label>
                <Field label="Tokens / match" value={rule.perMatch} onChange={perMatch => changeRule({perMatch})} />
                <Toggle label="Match case" checked={!rule.ignoreCase} onChange={matchCase => changeRule({ignoreCase:!matchCase})} />
              </div>;
            })}
            <button type="button" className="tb-add" onClick={() => update(d => ({...d, regexTip:{...d.regexTip,rules:[...d.regexTip.rules,{phrase:'',perMatch:'1',enabled:false,ignoreCase:true}]}}))}>+ Add phrase</button>
          </Section>

          <Section title="Buying">
            <Toggle label="Allow buying" checked={draft.buy.enabled} onChange={(value) => update((d) => ({ ...d, buy: { ...d.buy, enabled: value } }))} />
            <Field label="Buy limit" value={draft.buy.limit} onChange={(value) => update((d) => ({ ...d, buy: { ...d.buy, limit: value } }))} />
            <Field label="Min package" value={draft.buy.minPackage} onChange={(value) => update((d) => ({ ...d, buy: { ...d.buy, minPackage: value } }))} />
            <Field label="Max package" value={draft.buy.maxPackage} onChange={(value) => update((d) => ({ ...d, buy: { ...d.buy, maxPackage: value } }))} />
            <p className="text-xs text-slate-500">Available: {status.buyAvailable.length ? status.buyAvailable.join(' · ') : 'none'}</p>
            <p className="text-xs text-amber-200">Bought {status.currentlyBought}{status.settings.buy.limit !== -1 ? `/${status.settings.buy.limit}` : ''} tk</p>
          </Section>

          <Section title="Spending">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-white/[0.04] p-2"><div className="text-xs text-slate-500">Today</div><div className="font-semibold">{status.spending.today}</div></div>
              <div className="rounded-xl bg-white/[0.04] p-2"><div className="text-xs text-slate-500">14 days</div><div className="font-semibold">{status.spending.period}</div></div>
              <div className="rounded-xl bg-white/[0.04] p-2"><div className="text-xs text-slate-500">Tracked</div><div className="font-semibold">{status.spending.total}</div></div>
            </div>
            <div className="max-h-24 overflow-y-auto text-xs text-slate-400">
              {(status.spending.recentDays || []).map((day) => (
                <div key={day.date} className="flex justify-between border-b border-white/5 py-1"><span>{day.date}</span><span>{day.amount} tk</span></div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded-xl bg-slate-700 px-3 py-2 font-medium hover:bg-slate-600" onClick={() => send('spending:refresh')}>
                {status.spendingLoading ? 'Loading…' : 'Refresh'}
              </button>
              <button className="rounded-xl bg-slate-800 px-3 py-2 font-medium hover:bg-slate-700" onClick={() => send('spending:refresh', undefined, { full: true })}>
                Rebuild
              </button>
            </div>
          </Section>

          <div className="sticky -bottom-4 -mb-4 grid bg-slate-950 pt-2 pb-4">
            <button
              className="rounded-2xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 shadow-lg shadow-cyan-950/40 hover:bg-cyan-300 disabled:opacity-60"
              disabled={!status.settingsReady || saving || !dirty}
              onClick={save}
            >
              {!status.settingsReady ? 'Loading…' : saving ? 'Saving…' : saveError ? 'Retry save' : dirty ? 'Save now' : saved ? 'Saved ✓' : 'Settings saved'}
            </button>
          </div>
        </div>
    </div>
  );
}
