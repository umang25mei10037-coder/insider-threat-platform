import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ColorTemplateId = 'cobalt' | 'emerald' | 'indigo' | 'teal';

export interface ColorTemplateOption {
  id: ColorTemplateId;
  name: string;
  description: string;
  primary: string;
  secondary: string;
  sidebar: string;
}

export const COLOR_TEMPLATES: ColorTemplateOption[] = [
  {
    id: 'cobalt',
    name: 'Cobalt Command',
    description: 'Royal blue & deep navy SOC contrast',
    primary: '#2563EB',
    secondary: '#4F46E5',
    sidebar: '#0F172A',
  },
  {
    id: 'emerald',
    name: 'Emerald Shield',
    description: 'Cyber emerald & deep pine accents',
    primary: '#059669',
    secondary: '#0D9488',
    sidebar: '#062C24',
  },
  {
    id: 'indigo',
    name: 'Indigo Pulse',
    description: 'Modern SaaS violet & deep indigo',
    primary: '#4F46E5',
    secondary: '#7C3AED',
    sidebar: '#17153B',
  },
  {
    id: 'teal',
    name: 'Oceanic Slate',
    description: 'Crisp cyan-teal & slate charcoal',
    primary: '#0284C7',
    secondary: '#0EA5E9',
    sidebar: '#0C1E2C',
  },
];

interface ThemeContextValue {
  template: ColorTemplateId;
  setTemplate: (id: ColorTemplateId) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'sentinel_color_template';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [template, setTemplateState] = useState<ColorTemplateId>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as ColorTemplateId | null;
    return saved && COLOR_TEMPLATES.some((t) => t.id === saved) ? saved : 'cobalt';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', template);
    localStorage.setItem(STORAGE_KEY, template);
  }, [template]);

  const setTemplate = (id: ColorTemplateId) => {
    setTemplateState(id);
  };

  return (
    <ThemeContext.Provider value={{ template, setTemplate }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeTemplate() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeTemplate must be used within ThemeProvider');
  return ctx;
}
