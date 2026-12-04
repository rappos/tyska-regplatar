import { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { PLATES } from './data/plates';
import type { BrowseFilterOptions, LicensePlate, TabId } from './types/plate';
import {
  applyBrowseFiltersAndSort,
  filterPlatePool,
  getAvailableIndexLetters,
  getIndexLetter,
  groupPlatesByState,
  groupPlatesByType,
  searchPlates,
} from './utils/plateSearch';
import { SearchBar } from './components/SearchBar';
import { PlateRow } from './components/PlateRow';
import { StatesView } from './components/StatesView';
import { TypesView } from './components/TypesView';
import { FilterSortPanel } from './components/FilterSortPanel';

const THEME_STORAGE_KEY = 'de_plates_theme_v1';

const TABS: { id: TabId; label: string }[] = [
  { id: 'search', label: 'Sök' },
  { id: 'codes', label: 'Alla förkortningar' },
  { id: 'cities', label: 'Alla städer' },
  { id: 'states', label: 'Förbundsländer' },
  { id: 'types', label: 'Typer' },
];

function createDefaultBrowseOptions(sortField: 'code' | 'city'): BrowseFilterOptions {
  return {
    textQuery: '',
    stateFilterMode: 'include',
    selectedStates: [],
    selectedTypes: [],
    selectedCodeLengths: [],
    specialFilterMode: 'all',
    sortField,
    sortDirection: 'asc',
  };
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage read errors
  }
  return false;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(loadInitialDarkMode);
  const [activeTab, setActiveTab] = useState<TabId>('search');
  const [query, setQuery] = useState('');
  const [includeSpecialAndHistoric, setIncludeSpecialAndHistoric] = useState(true);
  const [expandedCode, setExpandedCode] = useState<string | null>('HL');
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const [codesOptions, setCodesOptions] = useState<BrowseFilterOptions>(() =>
    createDefaultBrowseOptions('code')
  );
  const [citiesOptions, setCitiesOptions] = useState<BrowseFilterOptions>(() =>
    createDefaultBrowseOptions('city')
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors
    }
  }, [isDark]);

  const allStatesSummary = useMemo(
    () =>
      groupPlatesByState(PLATES).map((g) => ({
        state: g.state,
        label: g.displayLabel,
        count: g.plates.length,
      })),
    []
  );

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

  const browseCodesList = useMemo(
    () => applyBrowseFiltersAndSort(PLATES, codesOptions),
    [codesOptions]
  );

  const browseCitiesList = useMemo(
    () => applyBrowseFiltersAndSort(PLATES, citiesOptions),
    [citiesOptions]
  );

  const stateGroups = useMemo(
    () => groupPlatesByState(filteredPool),
    [filteredPool]
  );

  const typeGroups = useMemo(
    () => groupPlatesByType(filteredPool),
    [filteredPool]
  );

  const isBrowseTab = activeTab === 'codes' || activeTab === 'cities';
  const currentBrowseOptions = activeTab === 'codes' ? codesOptions : citiesOptions;
  const setCurrentBrowseOptions = activeTab === 'codes' ? setCodesOptions : setCitiesOptions;

  const activeList = useMemo(() => {
    if (activeTab === 'codes') return browseCodesList;
    if (activeTab === 'cities') return browseCitiesList;
    return searchResults;
  }, [activeTab, browseCodesList, browseCitiesList, searchResults]);

  const indexJumpField: 'code' | 'city' | null = useMemo(() => {
    if (!isBrowseTab) return null;
    if (currentBrowseOptions.sortField === 'code') return 'code';
    if (currentBrowseOptions.sortField === 'city') return 'city';
    return null;
  }, [isBrowseTab, currentBrowseOptions.sortField]);

  const indexLetters = useMemo(() => {
    if (!indexJumpField) return [];
    return getAvailableIndexLetters(
      activeList,
      indexJumpField,
      currentBrowseOptions.sortDirection
    );
  }, [activeList, indexJumpField, currentBrowseOptions.sortDirection]);

  const firstCodeForLetter = useMemo(() => {
    const map = new Map<string, string>();
    if (!indexJumpField) return map;
    for (const plate of activeList) {
      const letter = getIndexLetter(plate[indexJumpField]);
      if (!map.has(letter)) {
        map.set(letter, plate.code);
      }
    }
    return map;
  }, [activeList, indexJumpField]);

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
    if (
      !includeSpecialAndHistoric &&
      (plate.isSpecial || plate.type === 'Historisk / Återinförd')
    ) {
      setIncludeSpecialAndHistoric(true);
    }
    setActiveTab('search');
    setQuery(plate.code);
    setExpandedCode(plate.code);
    setShowDropdown(false);
    setActiveIndex(-1);
  };

  const handleToggleRow = (plate: LicensePlate) => {
    setExpandedCode((prev) => (prev === plate.code ? null : plate.code));
  };

  const handleJumpToLetter = (letter: string) => {
    const el = document.getElementById(`letter-anchor-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetCurrentBrowse = () => {
    if (activeTab === 'codes') {
      setCodesOptions(createDefaultBrowseOptions('code'));
    } else if (activeTab === 'cities') {
      setCitiesOptions(createDefaultBrowseOptions('city'));
    }
  };

  const compactSummary = useMemo(() => {
    if (activeTab === 'states') {
      return `${stateGroups.length} förbundsländer och kategorier · ${filteredPool.length} regplåtar`;
    }
    if (activeTab === 'types') {
      return `${typeGroups.length} typer · ${filteredPool.length} regplåtar`;
    }
    if (query.trim()) {
      return `${searchResults.length} träffar för "${query.trim()}"`;
    }
    return `Visar ${searchResults.length} regplåtar`;
  }, [
    activeTab,
    stateGroups.length,
    typeGroups.length,
    filteredPool.length,
    query,
    searchResults.length,
  ]);

  return (
    <div className="min-h-screen w-full bg-[#F8F9FA] dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] px-4 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-[720px] flex flex-col gap-5 sm:gap-6">
        {/* 1. Top Bar */}
        <header className="flex items-center justify-between gap-4 border-b border-[#D1D5DB] dark:border-[#2D3542] pb-3 sm:pb-4">
          <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.25px] sm:text-[28px] sm:leading-[34px] sm:tracking-[-0.4px] font-bold text-[#111111] dark:text-[#F3F4F6]">
            Tyska regplåtar
          </h1>

          {/* Day / Night Swiss Segmented Toggle (Sun & Moon) */}
          <div
            role="group"
            aria-label="Färgtema"
            className="inline-flex items-stretch border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22] divide-x divide-[#D1D5DB] dark:divide-[#2D3542] shrink-0 rounded-none"
          >
            <button
              type="button"
              onClick={() => setIsDark(false)}
              aria-label="Dagläge"
              aria-pressed={!isDark}
              title="Dagläge"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-[-2px] ${
                !isDark
                  ? 'bg-[#003399] text-white'
                  : 'bg-white dark:bg-[#161B22] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
              }`}
            >
              <Sun className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setIsDark(true)}
              aria-label="Nattläge"
              aria-pressed={isDark}
              title="Nattläge"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-[-2px] ${
                isDark
                  ? 'bg-[#003399] text-white'
                  : 'bg-white dark:bg-[#161B22] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111111] dark:hover:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
              }`}
            >
              <Moon className="w-[17px] h-[17px]" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* 2. Search Bar & Autocomplete */}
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
        />

        {/* 3. Navigation Tabs, Filter/Sort Controls & Quick-Jump Index */}
        <section aria-label="Navigering och filter" className="flex flex-col gap-3">
          {/* 5 Segmented Navigation Tabs: symmetrical full-width Sök + 2x2 on mobile, single 5-tab row on desktop */}
          <div className="w-full border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22]">
            <div
              role="tablist"
              aria-label="Vyer"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap w-full"
            >
              {TABS.map((tab, idx) => {
                const isSelected = activeTab === tab.id;
                const mobileSpan = idx === 0 ? 'col-span-2 sm:col-span-1' : '';
                const borders = [
                  idx === 0 ? 'border-b sm:border-b-0 border-[#D1D5DB] dark:border-[#2D3542]' : '',
                  idx === 1 || idx === 3
                    ? 'border-r border-[#D1D5DB] dark:border-[#2D3542]'
                    : '',
                  idx === 1 || idx === 2
                    ? 'border-b sm:border-b-0 border-[#D1D5DB] dark:border-[#2D3542]'
                    : '',
                  idx < TABS.length - 1
                    ? 'sm:border-r sm:border-[#D1D5DB] sm:dark:border-[#2D3542]'
                    : '',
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
                    className={`min-h-[48px] px-3 py-3 sm:flex-auto whitespace-nowrap shrink-0 rounded-none font-label text-[13px] leading-4 tracking-[0.15px] font-semibold text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF] focus-visible:outline-offset-[-2px] ${mobileSpan} ${borders} ${
                      isSelected
                        ? 'bg-[#003399] text-white'
                        : 'bg-white dark:bg-[#161B22] text-[#111111] dark:text-[#F3F4F6] hover:bg-[#F8F9FA] dark:hover:bg-[#1C222B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rich Multi-Field Filter & Sort Panel on "Alla förkortningar" & "Alla städer" */}
          {isBrowseTab ? (
            <FilterSortPanel
              options={currentBrowseOptions}
              availableStates={allStatesSummary}
              resultCount={activeList.length}
              totalCount={PLATES.length}
              onChange={setCurrentBrowseOptions}
              onReset={handleResetCurrentBrowse}
            />
          ) : (
            /* Compact Filter Bar on Sök, Förbundsländer & Typer */
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22] px-4 py-2.5">
              <span
                data-testid="results-summary"
                className="font-body text-[13px] leading-[18px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums"
              >
                {compactSummary}
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[28px]">
                <input
                  id="special-filter-toggle"
                  type="checkbox"
                  checked={includeSpecialAndHistoric}
                  onChange={(e) => setIncludeSpecialAndHistoric(e.target.checked)}
                  className="swiss-checkbox"
                />
                <span className="font-label text-[12px] leading-4 tracking-[0.2px] font-semibold text-[#111111] dark:text-[#F3F4F6]">
                  Visa specialregplåtar och historiska koder
                </span>
              </label>
            </div>
          )}

          {/* Sticky Quick-Jump Index Bar when browsing sorted by code or city */}
          {indexJumpField && indexLetters.length > 0 && (
            <nav
              aria-label="Hoppa till bokstav"
              className="sticky top-0 z-20 bg-white dark:bg-[#161B22] border border-[#D1D5DB] dark:border-[#2D3542] p-1.5 flex flex-wrap gap-1 rounded-none"
            >
              {indexLetters.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleJumpToLetter(letter)}
                  aria-label={`Hoppa till bokstaven ${letter}`}
                  className="min-w-[28px] min-h-[28px] px-1.5 py-1 font-label text-[11px] leading-[14px] font-semibold text-[#111111] dark:text-[#F3F4F6] bg-white dark:bg-[#0E1116] border border-[#D1D5DB] dark:border-[#2D3542] rounded-none hover:bg-[#003399] hover:text-white hover:border-[#003399] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#003399] dark:focus-visible:outline-[#6B9EFF]"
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
          ) : activeTab === 'types' ? (
            <TypesView
              groups={typeGroups}
              expandedCode={expandedCode}
              onTogglePlate={handleToggleRow}
              onJumpToPlate={handleSelectPlate}
            />
          ) : activeList.length === 0 ? (
            <div className="border border-[#D1D5DB] dark:border-[#2D3542] bg-white dark:bg-[#161B22] p-8 text-center flex flex-col items-center gap-3">
              <p className="font-body text-[14px] leading-5 text-[#6B7280] dark:text-[#9CA3AF]">
                {isBrowseTab
                  ? 'Inga regplåtar matchar dina valda filter.'
                  : `Inga träffar för "${query.trim()}". Kontrollera förkortningen eller prova ett annat sökord.`}
              </p>
              {isBrowseTab ? (
                <button
                  type="button"
                  onClick={handleResetCurrentBrowse}
                  className="min-h-[40px] px-4 py-2 border border-[#003399] dark:border-[#6B9EFF] bg-[#003399] text-white font-label text-[13px] font-semibold hover:bg-[#002266] rounded-none cursor-pointer"
                >
                  Återställ alla filter
                </button>
              ) : (
                <>
                  {!includeSpecialAndHistoric && (
                    <button
                      type="button"
                      onClick={() => setIncludeSpecialAndHistoric(true)}
                      className="min-h-[40px] px-4 py-2 border border-[#003399] dark:border-[#6B9EFF] bg-white dark:bg-[#0E1116] text-[#003399] dark:text-[#6B9EFF] font-label text-[13px] font-semibold hover:bg-[#EFF0FF] dark:hover:bg-[#1A2948] rounded-none cursor-pointer"
                    >
                      Visa även specialregplåtar och historiska koder
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="min-h-[40px] px-4 py-2 border border-[#D1D5DB] dark:border-[#2D3542] bg-[#F8F9FA] dark:bg-[#0E1116] text-[#111111] dark:text-[#F3F4F6] font-label text-[13px] font-semibold hover:border-[#111111] dark:hover:border-[#9CA3AF] rounded-none cursor-pointer"
                  >
                    Rensa sökning
                  </button>
                </>
              )}
            </div>
          ) : (
            <ul
              data-testid="results-list"
              className="border border-[#D1D5DB] dark:border-[#2D3542] divide-y divide-[#D1D5DB] dark:divide-[#2D3542] bg-white dark:bg-[#161B22]"
            >
              {activeList.map((plate, idx) => {
                const anchorLetter =
                  indexJumpField &&
                  firstCodeForLetter.get(getIndexLetter(plate[indexJumpField])) === plate.code
                    ? getIndexLetter(plate[indexJumpField])
                    : undefined;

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
                    anchorLetter={anchorLetter}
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
