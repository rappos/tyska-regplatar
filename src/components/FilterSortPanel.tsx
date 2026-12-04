import { useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  BrowseFilterOptions,
  PlateType,
  SortField,
  SpecialFilterMode,
  StateFilterMode,
} from '../types/plate';
import { ALL_PLATE_TYPES, countActiveBrowseFilters } from '../utils/plateSearch';

interface FilterSortPanelProps {
  options: BrowseFilterOptions;
  availableStates: { state: string; label: string; count: number }[];
  resultCount: number;
  totalCount: number;
  onChange: (next: BrowseFilterOptions) => void;
  onReset: () => void;
}

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'code', label: 'Förkortning' },
  { value: 'city', label: 'Stad / område' },
  { value: 'origin', label: 'Betydelse / ursprung' },
  { value: 'state', label: 'Förbundsland' },
  { value: 'type', label: 'Typ' },
  { value: 'codeLength', label: 'Kodlängd (1–3 tecken)' },
];

const SPECIAL_OPTIONS: { value: SpecialFilterMode; label: string }[] = [
  { value: 'all', label: 'Alla' },
  { value: 'exclude', label: 'Ej special' },
  { value: 'only', label: 'Endast special' },
];

const CODE_LENGTHS = [1, 2, 3];

export function FilterSortPanel({
  options,
  availableStates,
  resultCount,
  totalCount,
  onChange,
  onReset,
}: FilterSortPanelProps) {
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [statesDrawerOpen, setStatesDrawerOpen] = useState(false);

  const activeFilterCount = countActiveBrowseFilters(options);

  const toggleDirection = () => {
    onChange({
      ...options,
      sortDirection: options.sortDirection === 'asc' ? 'desc' : 'asc',
    });
  };

  const toggleType = (type: PlateType) => {
    const exists = options.selectedTypes.includes(type);
    const next = exists
      ? options.selectedTypes.filter((t) => t !== type)
      : [...options.selectedTypes, type];
    onChange({ ...options, selectedTypes: next });
  };

  const toggleCodeLength = (len: number) => {
    const exists = options.selectedCodeLengths.includes(len);
    const next = exists
      ? options.selectedCodeLengths.filter((l) => l !== len)
      : [...options.selectedCodeLengths, len];
    onChange({ ...options, selectedCodeLengths: next });
  };

  const toggleState = (stateName: string) => {
    const exists = options.selectedStates.includes(stateName);
    const next = exists
      ? options.selectedStates.filter((s) => s !== stateName)
      : [...options.selectedStates, stateName];
    onChange({ ...options, selectedStates: next });
  };

  const setStateFilterMode = (mode: StateFilterMode) => {
    onChange({ ...options, stateFilterMode: mode });
  };

  const directionLabel =
    options.sortField === 'codeLength'
      ? options.sortDirection === 'asc'
        ? '1–3'
        : '3–1'
      : options.sortDirection === 'asc'
        ? 'A–Ö'
        : 'Ö–A';

  const stateSummaryText =
    options.selectedStates.length === 0
      ? 'Alla förbundsländer'
      : `${options.stateFilterMode === 'include' ? 'Visar' : 'Döljer'}: ${
          options.selectedStates.length <= 2
            ? options.selectedStates
                .map((s) => (s === 'Federal' ? 'Federala' : s))
                .join(', ')
            : `${options.selectedStates.length} valda`
        }`;

  return (
    <div
      data-testid="filter-sort-panel"
      className="border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22] rounded-none"
    >
      {/* Top Bar: Result Count + Sort Controls + Filter Drawer Toggle */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="browse-sort-field"
            className="font-label text-[12px] leading-4 font-semibold text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap"
          >
            Sortera:
          </label>
          <select
            id="browse-sort-field"
            aria-label="Sortera efter"
            value={options.sortField}
            onChange={(e) =>
              onChange({ ...options, sortField: e.target.value as SortField })
            }
            className="min-h-[38px] px-2.5 py-1.5 bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border border-[#D1D5DB] dark:border-[#2D3542] rounded-none font-label text-[13px] leading-4 font-semibold focus:border-[#003399] dark:focus:border-[#6B9EFF] focus:outline-none cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={toggleDirection}
            aria-label={
              options.sortDirection === 'asc'
                ? 'Sorteringsordning stigande, klicka för fallande'
                : 'Sorteringsordning fallande, klicka för stigande'
            }
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border border-[#D1D5DB] dark:border-[#2D3542] hover:border-[#111111] dark:hover:border-[#9CA3AF] rounded-none font-label text-[13px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] whitespace-nowrap"
          >
            {options.sortDirection === 'asc' ? (
              <ArrowUpNarrowWide className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
            <span>{directionLabel}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <span
            data-testid="results-summary"
            className="font-body text-[12px] sm:text-[13px] leading-[18px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap"
          >
            {resultCount === totalCount
              ? `${resultCount} regplåtar`
              : `${resultCount} av ${totalCount} regplåtar`}
          </span>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 border rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] whitespace-nowrap ${
              activeFilterCount > 0
                ? 'bg-[#003399] text-white border-[#003399] dark:border-[#6B9EFF]'
                : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border-[#D1D5DB] dark:border-[#2D3542] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Multi-Property Filter Grid */}
      {filtersOpen && (
        <div className="border-t border-[#D1D5DB] dark:border-[#2D3542] bg-[#F8F9FA] dark:bg-[#1C222B] px-4 py-3.5 flex flex-col gap-3.5">
          {/* 1. Text filter across all fields */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="browse-text-filter"
              className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] sm:w-[116px] shrink-0"
            >
              Textfilter
            </label>
            <div className="relative flex items-center flex-1 bg-white dark:bg-[#0E1116] border border-[#D1D5DB] dark:border-[#2D3542] focus-within:border-[#003399] dark:focus-within:border-[#6B9EFF]">
              <input
                id="browse-text-filter"
                type="text"
                value={options.textQuery}
                onChange={(e) => onChange({ ...options, textQuery: e.target.value })}
                placeholder="Filtrera på förkortning, stad eller betydelse..."
                className="w-full min-h-[38px] bg-transparent border-0 px-3 py-1.5 font-body text-[13px] leading-[18px] text-[#111111] dark:text-[#F3F4F6] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:outline-none"
              />
              {options.textQuery && (
                <button
                  type="button"
                  onClick={() => onChange({ ...options, textQuery: '' })}
                  aria-label="Rensa textfilter"
                  className="inline-flex items-center justify-center w-9 h-9 text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-[#F3F4F6] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* 2. Typ (PlateType) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] sm:w-[116px] shrink-0">
              Typ
            </span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrera på typ">
              {ALL_PLATE_TYPES.map((type) => {
                const isSelected = options.selectedTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleType(type)}
                    aria-pressed={isSelected}
                    className={`min-h-[34px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] ${
                      isSelected
                        ? 'bg-[#003399] text-white border-[#003399] dark:border-[#6B9EFF]'
                        : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border-[#D1D5DB] dark:border-[#2D3542] hover:border-[#111111] dark:hover:border-[#9CA3AF]'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Kodlängd & Specialregplåt (isSpecial) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-2">
            <span className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] sm:w-[116px] shrink-0">
              Kodlängd &amp; status
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex border border-[#D1D5DB] dark:border-[#2D3542] divide-x divide-[#D1D5DB] dark:divide-[#2D3542]" role="group" aria-label="Filtrera på kodlängd">
                {CODE_LENGTHS.map((len) => {
                  const isSelected = options.selectedCodeLengths.includes(len);
                  return (
                    <button
                      key={len}
                      type="button"
                      onClick={() => toggleCodeLength(len)}
                      aria-pressed={isSelected}
                      className={`min-h-[34px] px-2.5 py-1 font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#003399] text-white'
                          : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
                      }`}
                    >
                      {len} tecken
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex border border-[#D1D5DB] dark:border-[#2D3542] divide-x divide-[#D1D5DB] dark:divide-[#2D3542]" role="group" aria-label="Filtrera på specialregplåtar">
                {SPECIAL_OPTIONS.map((opt) => {
                  const isSelected = options.specialFilterMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChange({ ...options, specialFilterMode: opt.value })}
                      aria-pressed={isSelected}
                      className={`min-h-[34px] px-2.5 py-1 font-label text-[12px] leading-4 font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#003399] text-white'
                          : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Förbundsland (Visa endast / Dölj valda) */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="font-label text-[11px] leading-[14px] tracking-[0.4px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] sm:w-[116px] shrink-0">
                Förbundsland
              </span>
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div
                  className="inline-flex border border-[#D1D5DB] dark:border-[#2D3542] divide-x divide-[#D1D5DB] dark:divide-[#2D3542]"
                  role="group"
                  aria-label="Läge för förbundslandsfilter"
                >
                  <button
                    type="button"
                    onClick={() => setStateFilterMode('include')}
                    aria-pressed={options.stateFilterMode === 'include'}
                    className={`min-h-[34px] px-2.5 py-1 font-label text-[12px] leading-4 font-semibold cursor-pointer whitespace-nowrap ${
                      options.stateFilterMode === 'include'
                        ? 'bg-[#003399] text-white'
                        : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
                    }`}
                  >
                    Visa endast
                  </button>
                  <button
                    type="button"
                    onClick={() => setStateFilterMode('exclude')}
                    aria-pressed={options.stateFilterMode === 'exclude'}
                    className={`min-h-[34px] px-2.5 py-1 font-label text-[12px] leading-4 font-semibold cursor-pointer whitespace-nowrap ${
                      options.stateFilterMode === 'exclude'
                        ? 'bg-[#003399] text-white'
                        : 'bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
                    }`}
                  >
                    Dölj valda
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setStatesDrawerOpen((prev) => !prev)}
                  aria-expanded={statesDrawerOpen}
                  className="inline-flex items-center justify-between gap-2 min-h-[34px] px-3 py-1 bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border border-[#D1D5DB] dark:border-[#2D3542] hover:border-[#111111] dark:hover:border-[#9CA3AF] rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer flex-1 sm:flex-none min-w-[180px]"
                >
                  <span className="truncate">{stateSummaryText}</span>
                  {statesDrawerOpen ? (
                    <ChevronUp className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>

                {options.selectedStates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...options, selectedStates: [] })}
                    className="min-h-[34px] px-2.5 py-1 font-label text-[12px] leading-4 font-semibold text-[#003399] dark:text-[#6B9EFF] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Rensa val
                  </button>
                )}
              </div>
            </div>

            {statesDrawerOpen && (
              <div
                role="group"
                aria-label="Välj förbundsländer att visa eller dölja"
                className="sm:ml-[124px] p-2.5 bg-white dark:bg-[#0E1116] border border-[#D1D5DB] dark:border-[#2D3542] flex flex-wrap gap-1.5"
              >
                {availableStates.map((st) => {
                  const isSelected = options.selectedStates.includes(st.state);
                  return (
                    <button
                      key={st.state}
                      type="button"
                      onClick={() => toggleState(st.state)}
                      aria-pressed={isSelected}
                      className={`min-h-[32px] px-2.5 py-1 border rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer ${
                        isSelected
                          ? 'bg-[#003399] text-white border-[#003399] dark:border-[#6B9EFF]'
                          : 'bg-[#F8F9FA] dark:bg-[#161B22] text-[#111111] dark:text-[#F3F4F6] border-[#D1D5DB] dark:border-[#2D3542] hover:border-[#111111] dark:hover:border-[#9CA3AF]'
                      }`}
                    >
                      {st.label}{' '}
                      <span
                        className={`tabular-nums ${
                          isSelected ? 'text-white/80' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                      >
                        ({st.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reset row when any filter is active */}
          {activeFilterCount > 0 && (
            <div className="flex justify-end border-t border-[#D1D5DB] dark:border-[#2D3542] pt-2.5">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 bg-white dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] border border-[#D1D5DB] dark:border-[#2D3542] hover:border-[#111111] dark:hover:border-[#9CA3AF] rounded-none font-label text-[12px] leading-4 font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Återställ alla filter</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
