import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface LocationComboInputProps {
  id: string;
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  emptyHint?: string;
  onChange: (nextValue: string) => void;
}

/**
 * Editable combobox: users can pick from cascading Bangladesh location options
 * OR freely type any custom value.
 */
export const LocationComboInput: React.FC<LocationComboInputProps> = ({
  id,
  label,
  value,
  options,
  placeholder,
  emptyHint,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [showAllOnToggle, setShowAllOnToggle] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
        setShowAllOnToggle(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const filteredOptions = useMemo(() => {
    if (showAllOnToggle || !value.trim()) return options;
    const q = value.trim().toLowerCase();
    const matches = options.filter((opt) => opt.toLowerCase().includes(q));
    // If exact match is already selected, still show all options so switching is effortless
    if (matches.length === 1 && matches[0].toLowerCase() === q) {
      return options;
    }
    return matches;
  }, [options, value, showAllOnToggle]);

  const handleSelect = (opt: string) => {
    onChange(opt);
    setOpen(false);
    setShowAllOnToggle(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            if (options.length > 0) {
              setOpen(true);
              setShowAllOnToggle(false);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (options.length > 0) {
              setOpen(true);
              setShowAllOnToggle(false);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setShowAllOnToggle(false);
            }
          }}
          className={`w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 ${
            options.length > 0 ? 'pr-7' : ''
          } text-xs focus:outline-none focus:border-[#1E3A8A]`}
        />
        {options.length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`${label} অপশন দেখুন`}
            onClick={() => {
              setOpen((prev) => !prev);
              setShowAllOnToggle(true);
            }}
            className="absolute right-1 p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && (
        <ul
          role="listbox"
          aria-label={`${label} তালিকা`}
          className="absolute z-40 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-xs"
        >
          {filteredOptions.length === 0 ? (
            <li className="px-2.5 py-1.5 text-slate-400">
              {emptyHint || 'কোনো মিল পাওয়া যায়নি — আপনি সরাসরি টাইপ করতে পারেন'}
            </li>
          ) : (
            filteredOptions.map((opt) => {
              const isSelected = opt.toLowerCase() === value.trim().toLowerCase();
              return (
                <li key={opt} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-2.5 py-1.5 transition-colors ${
                      isSelected
                        ? 'bg-[#EFF6FF] text-[#1E3A8A] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};
