import { useEffect, useMemo, useState } from 'react';
import { PLATES } from './data/plates';
import type { LicensePlate, TabId } from './types/plate';
import {
  DEFAULT_RECENT_CODES,
  filterPlatePool,
  getAvailableIndexLetters,
  getIndexLetter,
  groupPlatesByState,
  pushRecentSearch,
  searchPlates,
  sortPlatesBy,
} from './utils/plateSearch';
import { SearchBar } from './components/SearchBar';
import { PlateRow } from './components/PlateRow';
import { StatesView } from './components/StatesView';

const STORAGE_KEY = 'de_plates_recent_v1';

const TABS: { id: TabId; label: string }[] = [
  { id: 'search', label: 'Sök' },
  { id: 'codes', label: 'Alla förkortningar (A–Ö)' },
  { id: 'cities', label: 'Alla städer (A–Ö)' },
  { id: 'states', label: 'Förbundsländer' },
];

function loadRecentCodes(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RECENT_CODES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const validSet = new Set(PLATES.map((p) => p.code));
      const filtered = parsed.filter(
        (c): c is string => typeof c === 'string' && validSet.has(c)
      );
      if (filtered.length > 0) return filtered.slice(0, 6);
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return DEFAULT_RECENT_CODES;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('search');
  const [query, setQuery] = useState('');
  const [includeSpecialAndHistoric, setIncludeSpecialAndHistoric] = useState(true);
  const [expandedCode, setExpandedCode] = useState<string | null>('HL');
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentCodes, setRecentCodes] = useState<string[]>(loadRecentCodes);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recentCodes));
    } catch {
      // Ignore storage write errors
    }
  }, [recentCodes]);

  const recordRecent = (code: string) => {
    setRecentCodes((prev) => pushRecentSearch(prev, code));
  };

  const filteredPool = useMemo(
    () => filterPlatePool(PLATES, includeSpecialAndHistoric),
    [includeSpecialAndHistoric]
  );

  const searchResults = useMemo(
    () => searchPlates(PLATES, query, includeSpecialAndHistoric),
    [query, includeSpecialAndHistoric]
  );

  const autocompleteSuggestions = useMemo(
    () => (query.trim() ? searchResults.slice(0, 6) : []),
    [query, searchResults]
  );

  const sortedByCode = useMemo(
    () => sortPlatesBy(filteredPool, 'code'),
    [filteredPool]
  );

  const sortedByCity = useMemo(
    () => sortPlatesBy(filteredPool, 'city'),
    [filteredPool]
  );

  const stateGroups = useMemo(
    () => groupPlatesByState(filteredPool),
    [filteredPool]
  );

  const activeList = useMemo(() => {
    if (activeTab === 'codes') return sortedByCode;
    if (activeTab === 'cities') return sortedByCity;
    return searchResults;
  }, [activeTab, sortedByCode, sortedByCity, searchResults]);

  const indexLetters = useMemo(() => {
    if (activeTab === 'codes') return getAvailableIndexLetters(sortedByCode, 'code');
    if (activeTab === 'cities') return getAvailableIndexLetters(sortedByCity, 'city');
    return [];
  }, [activeTab, sortedByCode, sortedByCity]);

  const firstCodeForLetter = useMemo(() => {
    const map = new Map<string, string>();
    if (activeTab !== 'codes' && activeTab !== 'cities') return map;
    const field = activeTab === 'codes' ? 'code' : 'city';
    for (const plate of activeList) {
      const letter = getIndexLetter(plate[field]);
      if (!map.has(letter)) {
        map.set(letter, plate.code);
      }
    }
    return map;
  }, [activeTab, activeList]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setActiveIndex(value.trim() ? 0 : -1);
    setShowDropdown(value.trim().length > 0);
    if (activeTab !== 'search') {
      setActiveTab('search');
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setActiveIndex(-1);
    setShowDropdown(false);
  };

  const handleSelectPlate = (plate: LicensePlate) => {
    setActiveTab('search');
    setQuery(plate.code);
    setExpandedCode(plate.code);
    setShowDropdown(false);
    setActiveIndex(-1);
    recordRecent(plate.code);
  };

  const handleSelectRecent = (code: string) => {
    const target = PLATES.find((p) => p.code === code);
    if (!target) return;
    if (
      !includeSpecialAndHistoric &&
      (target.isSpecial || target.type === 'Historisk / Återinförd')
    ) {
      setIncludeSpecialAndHistoric(true);
    }
    handleSelectPlate(target);
  };

  const handleToggleRow = (plate: LicensePlate) => {
    setExpandedCode((prev) => {
      const next = prev === plate.code ? null : plate.code;
      if (next) {
        recordRecent(plate.code);
      }
      return next;
    });
  };

  const handleJumpToLetter = (letter: string) => {
    const el = document.getElementById(`letter-anchor-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resultsSummary = useMemo(() => {
    if (activeTab === 'states') {
      return `${stateGroups.length} förbundsländer och kategorier · ${filteredPool.length} koder`;
    }
    if (activeTab === 'codes') {
      return `${sortedByCode.length} förkortningar (A–Ö)`;
    }
    if (activeTab === 'cities') {
      return `${sortedByCity.length} städer och distrikt (A–Ö)`;
    }
    if (query.trim()) {
      return `${searchResults.length} träffar för "${query.trim()}"`;
    }
    return `Visar ${searchResults.length} koder`;
  }, [
    activeTab,
    stateGroups.length,
    filteredPool.length,
    sortedByCode.length,
    sortedByCity.length,
    query,
    searchResults.length,
  ]);

  return (
    <div className="min-h-screen w-full bg-[#F8F9FA] text-[#111111] px-4 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-[720px] flex flex-col gap-5 sm:gap-6">
        {/* 1. Top Bar */}
        <header className="flex items-baseline justify-between gap-4 border-b border-[#D1D5DB] pb-3 sm:pb-4">
          <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.25px] sm:text-[28px] sm:leading-[34px] sm:tracking-[-0.4px] font-bold text-[#111111]">
            Tyska registreringsskyltar
          </h1>
          <span
            data-testid="total-codes-badge"
            className="font-label text-[12px] sm:text-[13px] leading-4 tracking-[0.2px] font-semibold text-[#6B7280] tabular-nums shrink-0 whitespace-nowrap"
          >
            {PLATES.length} koder
          </span>
        </header>

        {/* 2. Search Bar, Autocomplete & Recent Searches */}
        <SearchBar
          query={query}
          onQueryChange={handleQueryChange}
          onClear={handleClearSearch}
          suggestions={autocompleteSuggestions}
          showDropdown={showDropdown && activeTab === 'search'}
          activeIndex={activeIndex}
          onActiveIndexChange={setActiveIndex}
          onSelectSuggestion={handleSelectPlate}
          onCloseDropdown={() => setShowDropdown(false)}
          recentCodes={recentCodes}
          onSelectRecent={handleSelectRecent}
        />

        {/* 3. Navigation Tabs, Filter Bar & A–Ö Quick-Jump Index */}
        <section aria-label="Navigering och filter" className="flex flex-col gap-3">
          {/* Segmented Navigation Tabs: 2x2 crisp grid on mobile (all 4 visible, >=48px), 4-column bar on desktop */}
          <div className="w-full border border-[#D1D5DB] bg-white">
            <div
              role="tablist"
              aria-label="Vyer"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap w-full"
            >
              {TABS.map((tab, idx) => {
                const isSelected = activeTab === tab.id;
                const mobileBorders = [
                  idx % 2 === 0 ? 'border-r border-[#D1D5DB]' : '',
                  idx < 2 ? 'border-b sm:border-b-0 border-[#D1D5DB]' : '',
                  idx < TABS.length - 1 ? 'sm:border-r sm:border-[#D1D5DB]' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    id={`tab-${tab.id}`}
                    type="button"
                    aria-selected={isSelected}
                    aria-controls="panel-main"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setShowDropdown(false);
                    }}
                    className={`min-h-[48px] px-2.5 sm:px-3 py-3 sm:flex-1 whitespace-nowrap shrink-0 rounded-none font-label text-[12px] sm:text-[13px] leading-4 tracking-[0.1px] sm:tracking-[0.2px] font-semibold text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] focus-visible:outline-offset-[-2px] ${mobileBorders} ${
                      isSelected
                        ? 'bg-[#003399] text-white'
                        : 'bg-white text-[#111111] hover:bg-[#F8F9FA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-[#D1D5DB] bg-white px-4 py-2.5">
            <span
              data-testid="results-summary"
              className="font-body text-[13px] leading-[18px] text-[#6B7280] tabular-nums"
            >
              {resultsSummary}
            </span>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[28px]">
              <input
                id="special-filter-toggle"
                type="checkbox"
                checked={includeSpecialAndHistoric}
                onChange={(e) => setIncludeSpecialAndHistoric(e.target.checked)}
                className="swiss-checkbox"
              />
              <span className="font-label text-[12px] leading-4 tracking-[0.2px] font-semibold text-[#111111]">
                Visa specialskyltar och historiska koder
              </span>
            </label>
          </div>

          {/* Sticky A–Ö Quick-Jump Index Bar (visible on Alla förkortningar & Alla städer) */}
          {(activeTab === 'codes' || activeTab === 'cities') && indexLetters.length > 0 && (
            <nav
              aria-label="Hoppa till bokstav"
              className="sticky top-0 z-20 bg-white border border-[#D1D5DB] p-1.5 flex flex-wrap gap-1 rounded-none"
            >
              {indexLetters.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleJumpToLetter(letter)}
                  aria-label={`Hoppa till bokstaven ${letter}`}
                  className="min-w-[28px] min-h-[28px] px-1.5 py-1 font-label text-[11px] leading-[14px] font-semibold text-[#111111] bg-white border border-[#D1D5DB] rounded-none hover:bg-[#003399] hover:text-white hover:border-[#003399] transition-colors duration-100 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399]"
                >
                  {letter}
                </button>
              ))}
            </nav>
          )}
        </section>

        {/* 4. Main Results Panel */}
        <main
          id="panel-main"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="flex flex-col"
        >
          {activeTab === 'states' ? (
            <StatesView
              groups={stateGroups}
              expandedCode={expandedCode}
              onTogglePlate={handleToggleRow}
              onJumpToPlate={handleSelectPlate}
            />
          ) : activeList.length === 0 ? (
            <div className="border border-[#D1D5DB] bg-white p-8 text-center flex flex-col items-center gap-3">
              <p className="font-body text-[14px] leading-5 text-[#6B7280]">
                Inga träffar för &ldquo;{query.trim()}&rdquo;. Kontrollera förkortningen eller prova ett annat sökord.
              </p>
              {!includeSpecialAndHistoric && (
                <button
                  type="button"
                  onClick={() => setIncludeSpecialAndHistoric(true)}
                  className="min-h-[40px] px-4 py-2 border border-[#003399] bg-white text-[#003399] font-label text-[13px] font-semibold hover:bg-[#EFF0FF] rounded-none cursor-pointer"
                >
                  Visa även specialskyltar och historiska koder
                </button>
              )}
              <button
                type="button"
                onClick={handleClearSearch}
                className="min-h-[40px] px-4 py-2 border border-[#D1D5DB] bg-[#F8F9FA] text-[#111111] font-label text-[13px] font-semibold hover:border-[#111111] rounded-none cursor-pointer"
              >
                Rensa sökning
              </button>
            </div>
          ) : (
            <ul
              data-testid="results-list"
              className="border border-[#D1D5DB] divide-y divide-[#D1D5DB] bg-white"
            >
              {activeList.map((plate, idx) => {
                const field = activeTab === 'cities' ? 'city' : 'code';
                const letter = getIndexLetter(plate[field]);
                const isFirstForLetter =
                  (activeTab === 'codes' || activeTab === 'cities') &&
                  firstCodeForLetter.get(letter) === plate.code;

                return (
                  <PlateRow
                    key={plate.code}
                    plate={plate}
                    isExpanded={expandedCode === plate.code}
                    isHighlighted={
                      activeTab === 'search' &&
                      !showDropdown &&
                      activeIndex === idx
                    }
                    anchorLetter={isFirstForLetter ? letter : undefined}
                    onToggle={handleToggleRow}
                  />
                );
              })}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}
