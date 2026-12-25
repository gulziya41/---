import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Language } from '../types/meditation';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

const STORAGE_DISMISSED_KEY = 'dem_install_dismissed_v1';

const TEXT = {
  ky: {
    title: '«Дем» тиркемесин орнотуңуз',
    lead: 'Башкы экранда иконкасы пайда болот жана өзүнчө тиркеме катары ачылат.',
    install: 'Орнотуу',
    close: 'Жабуу',
    ios: ['Браузердин «Бөлүшүү» (Share) баскычын басыңыз.', '«На экран „Домой“» (Add to Home Screen) тандаңыз.', '«Добавить» (Add) басыңыз.'],
    android: ['Бул баракты Chrome браузеринен ачыңыз.', 'Жогорку бурчтагы ⋮ менюсун басыңыз.', '«Добавить на главный экран» же «Установить приложение» тандаңыз.'],
    desktop: ['Телефонуңуздун браузеринен ушул даректи ачыңыз:'],
  },
  ru: {
    title: 'Установите приложение «Дем»',
    lead: 'На главном экране появится иконка, и «Дем» будет открываться как отдельное приложение.',
    install: 'Установить',
    close: 'Закрыть',
    ios: ['Нажмите в браузере кнопку «Поделиться».', 'Выберите «На экран „Домой“».', 'Нажмите «Добавить».'],
    android: ['Откройте эту страницу в браузере Chrome.', 'Нажмите меню ⋮ в верхнем углу.', 'Выберите «Добавить на главный экран» или «Установить приложение».'],
    desktop: ['Откройте этот адрес в браузере телефона:'],
  },
  en: {
    title: 'Install the Дем app',
    lead: 'It gets an icon on your home screen and opens like any other app.',
    install: 'Install',
    close: 'Close',
    ios: ['Tap the Share button in your browser.', 'Choose “Add to Home Screen”.', 'Tap “Add”.'],
    android: ['Open this page in Chrome.', 'Tap the ⋮ menu in the top corner.', 'Choose “Add to Home screen” or “Install app”.'],
    desktop: ['Open this address in your phone’s browser:'],
  },
  zh: {
    title: '安装“Дем”应用',
    lead: '主屏幕上会出现图标，并像普通应用一样打开。',
    install: '安装',
    close: '关闭',
    ios: ['点按浏览器中的“共享”按钮。', '选择“添加到主屏幕”。', '点按“添加”。'],
    android: ['在 Chrome 浏览器中打开本页面。', '点按右上角的 ⋮ 菜单。', '选择“添加到主屏幕”或“安装应用”。'],
    desktop: ['请在手机浏览器中打开此地址：'],
  },
};

// The browser may offer installation before React has rendered, so listen right away
let savedPrompt: InstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();
const setSavedPrompt = (event: InstallPromptEvent | null) => {
  savedPrompt = event;
  promptListeners.forEach((notify) => notify());
};
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  setSavedPrompt(event as InstallPromptEvent);
});

type Platform = 'ios' | 'android' | 'desktop';

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPadOS introduces itself as a Mac, but only the iPad has a touch screen
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(ua) ? 'android' : 'desktop';
}

export function isInstalledApp(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Phones are offered the app once; afterwards only the footer link opens the card. */
export function shouldOfferInstall(): boolean {
  return !isInstalledApp() && detectPlatform() !== 'desktop' && localStorage.getItem(STORAGE_DISMISSED_KEY) === null;
}

export function installLabel(language: Language): string {
  return (TEXT[language as keyof typeof TEXT] ?? TEXT.en).title;
}

export function InstallApp({ language, onClose }: { language: Language; onClose: () => void }) {
  const text = TEXT[language as keyof typeof TEXT] ?? TEXT.en;
  const platform = detectPlatform();
  const [prompt, setPrompt] = useState(savedPrompt);

  useEffect(() => {
    const update = () => setPrompt(savedPrompt);
    update();
    promptListeners.add(update);
    return () => {
      promptListeners.delete(update);
    };
  }, []);

  const close = () => {
    localStorage.setItem(STORAGE_DISMISSED_KEY, '1');
    onClose();
  };

  const install = async () => {
    if (!prompt) return;
    setSavedPrompt(null); // a prompt can be used only once
    await prompt.prompt();
    close();
  };

  return (
    <aside
      aria-label={text.title}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md rounded-2xl border border-[#CFDAD0] dark:border-[#22342C] bg-[#FAFBF9] dark:bg-[#121D19] p-4 shadow-2xl"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-start gap-3">
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#122019] dark:text-[#ECF2EC]">{text.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#46594E] dark:text-[#94AA9D]">{text.lead}</p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={text.close}
          className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#46594E] dark:text-[#94AA9D] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {prompt ? (
        <button
          type="button"
          onClick={() => void install()}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#19543E] dark:bg-[#6DB894] px-5 py-2.5 text-sm font-medium text-white dark:text-[#0B1310] cursor-pointer"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {text.install}
        </button>
      ) : (
        <ol className="mt-3 space-y-1.5 border-t border-[#CFDAD0] dark:border-[#22342C] pt-3 text-xs leading-relaxed text-[#122019] dark:text-[#ECF2EC]">
          {text[platform].map((step, i) => (
            <li key={step}>
              {platform === 'desktop' ? step : `${i + 1}. ${step}`}
            </li>
          ))}
          {platform === 'desktop' && <li className="font-semibold">{window.location.origin}</li>}
        </ol>
      )}
    </aside>
  );
}
