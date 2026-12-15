import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';

export type CurrencySuffix = '' | '/dia' | '/mês' | '/ano';

const SUFFIX_OPTIONS: { value: CurrencySuffix; label: string }[] = [
  { value: '', label: 'único' },
  { value: '/dia', label: '/dia' },
  { value: '/mês', label: '/mês' },
  { value: '/ano', label: '/ano' },
];

function formatNumberPtBr(raw: string): string {
  // Keep only digits and first comma (or dot converted to comma if clearly decimal)
  let cleaned = raw.replace(/[^\d,]/g, '');
  const commaIdx = cleaned.indexOf(',');
  let intPart = commaIdx >= 0 ? cleaned.slice(0, commaIdx) : cleaned;
  let decPart = commaIdx >= 0 ? cleaned.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2) : null;

  // Strip leading zeros except single "0"
  intPart = intPart.replace(/^0+(?=\d)/, '');

  // Group thousands with dots
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (decPart !== null) {
    return `${groupedInt || '0'},${decPart}`;
  }
  return groupedInt;
}

function parseStoredCurrency(
  value: string,
  defaultSuffix: CurrencySuffix
): {
  kind: 'free' | 'currency' | 'raw';
  formattedNum: string;
  suffix: CurrencySuffix;
} {
  const trimmed = (value ?? '').trim();
  if (!trimmed) {
    return { kind: 'currency', formattedNum: '', suffix: defaultSuffix };
  }
  if (/^gr[aá]tis$/i.test(trimmed)) {
    return { kind: 'free', formattedNum: '', suffix: defaultSuffix };
  }

  let detectedSuffix: CurrencySuffix = defaultSuffix;
  let body = trimmed;
  if (/\/dia$/i.test(body)) {
    detectedSuffix = '/dia';
    body = body.replace(/\/dia$/i, '').trim();
  } else if (/\/m[eê]s$/i.test(body)) {
    detectedSuffix = '/mês';
    body = body.replace(/\/m[eê]s$/i, '').trim();
  } else if (/\/ano$/i.test(body)) {
    detectedSuffix = '/ano';
    body = body.replace(/\/ano$/i, '').trim();
  } else if (/^R\$/i.test(body)) {
    detectedSuffix = '';
  }

  const withoutPrefix = body.replace(/^R\$\s*/i, '').trim();
  // Pure numeric BRL format (e.g. "12.000", "47,90", "197", "1500")
  if (/^\d[\d.,]*$/.test(withoutPrefix)) {
    // Normalize dots as thousand separators and comma as decimal
    const noDots = withoutPrefix.replace(/\./g, '');
    return {
      kind: 'currency',
      formattedNum: formatNumberPtBr(noDots),
      suffix: detectedSuffix,
    };
  }

  return { kind: 'raw', formattedNum: trimmed, suffix: defaultSuffix };
}

interface CurrencyInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  defaultSuffix?: CurrencySuffix;
  showPeriodSelector?: boolean;
  periodOptions?: CurrencySuffix[];
  allowFree?: boolean;
  compact?: boolean;
  className?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  placeholder = '0',
  defaultSuffix = '',
  showPeriodSelector = false,
  periodOptions,
  allowFree = false,
  compact = false,
  className = '',
}) => {
  const parsed = useMemo(
    () => parseStoredCurrency(value, defaultSuffix),
    [value, defaultSuffix]
  );

  const [suffix, setSuffix] = useState<CurrencySuffix>(parsed.suffix);
  const [hasTrailingComma, setHasTrailingComma] = useState(false);

  useEffect(() => {
    if (value.trim() && parsed.kind === 'currency') {
      setSuffix(parsed.suffix);
    }
  }, [parsed.suffix, parsed.kind, value]);

  const availablePeriods = useMemo(() => {
    const allowed = periodOptions ?? (['', '/dia', '/mês', '/ano'] as CurrencySuffix[]);
    return SUFFIX_OPTIONS.filter((opt) => allowed.includes(opt.value));
  }, [periodOptions]);

  const emitCurrency = (numStr: string, nextSuffix: CurrencySuffix) => {
    const cleanNum = numStr.replace(/,$/, '');
    if (!cleanNum) {
      onChange('');
      return;
    }
    onChange(`R$ ${cleanNum}${nextSuffix}`);
  };

  const handleNumberChange = (rawInput: string) => {
    // Allow user to type dot as decimal shortcut when typing e.g. "47.9" if there's no comma yet and <= 2 digits after dot
    let normalized = rawInput;
    if (!normalized.includes(',') && /\.\d{1,2}$/.test(normalized) && !/\.\d{3}/.test(normalized)) {
      // Only treat single dot as comma if the integer part doesn't already have thousand dots
      const dotCount = (normalized.match(/\./g) || []).length;
      if (dotCount === 1) {
        normalized = normalized.replace('.', ',');
      }
    }
    const endsWithComma = normalized.endsWith(',') && !normalized.slice(0, -1).includes(',');
    setHasTrailingComma(endsWithComma);

    const formatted = formatNumberPtBr(normalized);
    emitCurrency(formatted, suffix);
  };

  const handleBlur = () => {
    setHasTrailingComma(false);
    if (parsed.kind === 'currency' && parsed.formattedNum) {
      const parts = parsed.formattedNum.split(',');
      if (parts.length === 2 && parts[1].length === 1) {
        emitCurrency(`${parts[0]},${parts[1]}0`, suffix);
      }
    }
  };

  const handlePeriodChange = (nextSuffix: CurrencySuffix) => {
    setSuffix(nextSuffix);
    if (parsed.kind === 'currency' && parsed.formattedNum) {
      emitCurrency(parsed.formattedNum, nextSuffix);
    }
  };

  const toggleFree = () => {
    if (parsed.kind === 'free') {
      onChange('');
    } else {
      setHasTrailingComma(false);
      onChange('Grátis');
    }
  };

  const displayNum =
    parsed.kind === 'currency'
      ? hasTrailingComma && !parsed.formattedNum.includes(',')
        ? `${parsed.formattedNum || '0'},`
        : parsed.formattedNum
      : '';

  const baseBoxClass = compact
    ? 'flex items-center rounded-md border border-white/10 bg-[#161616] focus-within:border-zinc-400'
    : 'mt-1 flex items-center rounded-lg border border-white/10 bg-[#0d0d0d] focus-within:border-zinc-400';

  if (parsed.kind === 'raw') {
    return (
      <div className={`${baseBoxClass} ${className}`}>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`min-w-0 flex-1 bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-500 outline-none ${
            compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        />
        <button
          type="button"
          title="Converter para formato R$"
          onClick={() => onChange('')}
          className="mr-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
        >
          R$
        </button>
      </div>
    );
  }

  return (
    <div className={`${baseBoxClass} ${className}`}>
      {parsed.kind === 'free' ? (
        <div
          className={`flex min-w-0 flex-1 items-center justify-between ${
            compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        >
          <span className="font-mono text-xs font-medium text-emerald-400">Grátis</span>
          <button
            type="button"
            onClick={toggleFree}
            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
          >
            Colocar R$
          </button>
        </div>
      ) : (
        <>
          <span
            className={`shrink-0 select-none font-mono text-xs text-zinc-500 ${
              compact ? 'pl-2' : 'pl-2.5'
            }`}
          >
            R$
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={displayNum}
            placeholder={placeholder}
            onChange={(e) => handleNumberChange(e.target.value)}
            onBlur={handleBlur}
            className={`min-w-0 flex-1 bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-600 outline-none tabular-nums ${
              compact ? 'px-1.5 py-1.5' : 'px-1.5 py-2'
            }`}
          />
          {allowFree && !displayNum && (
            <button
              type="button"
              onClick={toggleFree}
              title="Marcar como gratuito"
              className="mr-1 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium text-emerald-400/80 hover:bg-emerald-500/15 hover:text-emerald-300"
            >
              Grátis
            </button>
          )}
          {showPeriodSelector ? (
            <select
              aria-label="Periodicidade"
              value={suffix}
              onChange={(e) => handlePeriodChange(e.target.value as CurrencySuffix)}
              className="mr-1 shrink-0 cursor-pointer rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[10px] text-zinc-300 outline-none hover:bg-white/[0.1]"
            >
              {availablePeriods.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#141414] text-zinc-100">
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            suffix && (
              <span className="shrink-0 pr-2 font-mono text-[10px] text-zinc-500">{suffix}</span>
            )
          )}
        </>
      )}
    </div>
  );
};

interface PercentInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

export const PercentInput: React.FC<PercentInputProps> = ({
  value,
  onChange,
  placeholder = '18',
  compact = false,
  className = '',
}) => {
  const cleanDisplay = (value ?? '').replace(/%/g, '').trim();

  const handleChange = (raw: string) => {
    let cleaned = raw.replace('.', ',').replace(/[^\d,]/g, '');
    const commaIdx = cleaned.indexOf(',');
    if (commaIdx >= 0) {
      cleaned = `${cleaned.slice(0, commaIdx)},${cleaned
        .slice(commaIdx + 1)
        .replace(/,/g, '')
        .slice(0, 2)}`;
    }
    if (!cleaned) {
      onChange('');
      return;
    }
    onChange(`${cleaned}%`);
  };

  return (
    <div
      className={`flex items-center border border-white/10 focus-within:border-zinc-400 ${
        compact ? 'rounded-md bg-[#161616]' : 'mt-1 rounded-lg bg-[#0d0d0d]'
      } ${className}`}
    >
      <input
        type="text"
        inputMode="decimal"
        value={cleanDisplay}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        className={`min-w-0 flex-1 bg-transparent font-mono text-xs text-zinc-100 placeholder:text-zinc-500 outline-none tabular-nums ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
        }`}
      />
      <span className="shrink-0 pr-2 font-mono text-xs text-zinc-500 select-none">%</span>
    </div>
  );
};

interface SelectOrCustomProps {
  value: string;
  onChange: (nextValue: string) => void;
  options: string[];
  placeholder?: string;
  customPlaceholder?: string;
  compact?: boolean;
  className?: string;
}

export const SelectOrCustom: React.FC<SelectOrCustomProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Selecione...',
  customPlaceholder = 'Digite personalizado...',
  compact = false,
  className = '',
}) => {
  const isKnownOrEmpty = !value || options.includes(value);
  const [customMode, setCustomMode] = useState(!isKnownOrEmpty);

  useEffect(() => {
    if (value && !options.includes(value)) {
      setCustomMode(true);
    }
  }, [value, options]);

  if (customMode) {
    return (
      <div
        className={`flex items-center border border-white/10 focus-within:border-zinc-400 ${
          compact ? 'rounded-md bg-[#161616]' : 'mt-1 rounded-lg bg-[#0d0d0d]'
        } ${className}`}
      >
        <input
          type="text"
          value={value}
          placeholder={customPlaceholder}
          onChange={(e) => onChange(e.target.value)}
          className={`min-w-0 flex-1 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 outline-none ${
            compact ? 'px-2 py-1.5' : 'px-2.5 py-2'
          }`}
        />
        <button
          type="button"
          title="Voltar para opções prontas"
          onClick={() => {
            setCustomMode(false);
            if (!options.includes(value)) {
              onChange('');
            }
          }}
          className="mr-1 inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
        >
          <RotateCcw className="h-2.5 w-2.5" />
          Lista
        </button>
      </div>
    );
  }

  return (
    <div className={`relative ${compact ? '' : 'mt-1'} ${className}`}>
      <select
        value={value}
        onChange={(e) => {
          if (e.target.value === '__custom__') {
            setCustomMode(true);
            onChange('');
          } else {
            onChange(e.target.value);
          }
        }}
        className={`w-full appearance-none border border-white/10 pr-7 text-xs focus:border-zinc-400 focus:outline-none ${
          compact
            ? 'rounded-md bg-[#161616] px-2.5 py-1.5'
            : 'rounded-lg bg-[#0d0d0d] px-3 py-2'
        } ${value ? 'text-zinc-100' : 'text-zinc-500'}`}
      >
        <option value="" className="bg-[#141414] text-zinc-400">
          {placeholder}
        </option>
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-[#141414] text-zinc-100">
            {opt}
          </option>
        ))}
        <option value="__custom__" className="bg-[#141414] text-sky-400">
          Outro (escrever)...
        </option>
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
    </div>
  );
};

// Curated predictable presets for repetitive marketing fields
export const MARKETING_OPTIONS = {
  adPlatforms: [
    'Meta Ads',
    'Google Ads',
    'TikTok Ads',
    'YouTube Ads',
    'LinkedIn Ads',
    'Pinterest Ads',
    'Meta + Google',
  ],
  campaignObjectives: [
    'Vendas / Conversões',
    'Leads / Cadastro',
    'Mensagens WhatsApp',
    'Tráfego / Cliques',
    'Engajamento',
    'Reconhecimento / Alcance',
    'Visualizações de Vídeo',
  ],
  bidStrategies: [
    'CBO · Menor Custo',
    'ABO · Menor Custo',
    'CBO · Meta de CPA',
    'CBO · ROAS Mínimo',
    'Maximizar Conversões',
    'CPA Desejado (tCPA)',
    'CPC Manual',
  ],
  placements: [
    'Advantage+ (Automático)',
    'Reels + Stories',
    'Feed + Stories',
    'Reels + Feed',
    'Pesquisa Google',
    'YouTube In-Stream',
  ],
  adFormats: [
    'Vídeo 9:16 (Reels/TikTok)',
    'Estático 4:5 (Feed)',
    'Carrossel',
    'Vídeo 1:1',
    'UGC / Depoimento',
    'Pesquisa (Texto)',
  ],
  crmTools: [
    'Make (Webhook)',
    'n8n',
    'Zapier',
    'Tintim',
    'HubSpot',
    'RD Station',
    'Pipedrive',
    'Kommo',
    'Google Sheets (Manual)',
  ],
  emailTools: [
    'ActiveCampaign',
    'RD Station',
    'Mailchimp',
    'Klaviyo',
    'Brevo',
    'E-goi',
    'HubSpot',
  ],
  automationTools: [
    'ManyChat',
    'Make',
    'n8n',
    'ActiveCampaign',
    'Zapier',
    'RD Station',
    'Kommo',
  ],
  checkoutPlatforms: [
    'Hotmart',
    'Kiwify',
    'Eduzz',
    'Stripe',
    'Mercado Pago',
    'Cakto',
    'Kirvano',
    'Shopify',
    'Yampi',
  ],
  webinarFormats: [
    'Ao Vivo',
    'Gravado / Perpétuo',
    'VSL',
    'Aula Secreta',
    'Workshop',
    'Imersão',
    'Desafio',
  ],
  socialChannels: [
    'Instagram',
    'YouTube',
    'TikTok',
    'LinkedIn',
    'Pinterest',
    'X / Twitter',
    'Threads',
  ],
  socialFormats: [
    'Reels / Shorts',
    'Carrossel',
    'Vídeo Longo',
    'Stories',
    'Post Estático',
    'Live',
  ],
  communityPlatforms: [
    'Circle',
    'Skool',
    'Hotmart Club',
    'Kiwify Membros',
    'Discord',
    'WhatsApp VIP',
    'Telegram VIP',
    'Cademí',
  ],
  valueLadderTiers: [
    'Isca / Lead Magnet',
    'Front-End',
    'Meio / Core',
    'Back-End',
    'High Ticket',
    'Order Bump',
    'Upsell / Downsell',
    'Produto Contínuo',
  ],
};
