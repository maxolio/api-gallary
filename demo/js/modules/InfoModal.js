const INFO_CONTENT = {
  project: {
    titleFirst: 'О проекте',
    titleSecond: '«Музей в кармане»',
    facts: [
      { label: 'Формат', value: 'Независимая цифровая галерея' },
      { label: 'Собрание', value: 'Три музея и 23 000 картин' },
      { label: 'Перевод', value: 'Google Translate + MyMemory (en → ru)' },
      { label: 'Механика', value: 'Рандомайзер с историей просмотров' },
    ],
    paragraphs: [
      '«Музей в кармане» — минималистичная галерея-рандомайзер для неспешного знакомства с мировой живописью без рекламного шума, бесконечных лент и лишних отвлечений.',
      'Выберите музей и интересующий раздел в шапке: при каждом нажатии «Вперёд» приложение случайно выбирает новую картину из коллекции, а кнопкой «Назад» всегда можно вернуться к предыдущим. Нажав на плашку со счётчиком под картиной, можно отключить рандом и листать работы строго по порядку.',
      'Галерея работает напрямую с открытыми API музеев мира (Open Access): вы видите реальные экспонаты в высоком разрешении, можете рассмотреть мазки в режиме зума и при желании перевести описание на русский язык.',
    ],
  },
  cleveland: {
    titleFirst: 'Cleveland',
    titleSecond: 'Museum of Art',
    facts: [
      { label: 'Город', value: 'Кливленд, Огайо, США' },
      { label: 'Основан', value: '1913 год (открыт в 1916-м)' },
      { label: 'Вход', value: 'Всегда бесплатный' },
      { label: 'Открытый архив', value: '3 964 картины в коллекции' },
    ],
    paragraphs: [
      'Один из самых посещаемых и уважаемых художественных музеев США. Его девиз с самого основания — «Для блага всех людей навсегда» (For the benefit of all the people forever), поэтому вход на постоянную экспозицию всегда бесплатный.',
      'Музей стал пионером движения Open Access: в 2019 году он открыл десятки тысяч высокоточных снимков произведений искусства под лицензией CC0 — их можно свободно изучать, скачивать и использовать в образовательных проектах.',
      'Особенно сильны собрания европейской и американской живописи, модернизма, а также одна из лучших на Западе коллекций китайского и японского искусства.',
    ],
    link: {
      text: 'Официальный сайт музея ↗',
      url: 'https://www.clevelandart.org/',
    },
  },
  met: {
    titleFirst: 'The Metropolitan Museum of Art',
    titleSecond: '(The Met)',
    facts: [
      { label: 'Город', value: 'Нью-Йорк, Пятая авеню' },
      { label: 'Основан', value: '1870 год' },
      { label: 'Собрание', value: 'Более 1,5 млн экспонатов' },
      { label: 'Живопись в архиве', value: '14 424 картины в Open Access' },
    ],
    paragraphs: [
      'Крупнейший художественный музей США и один из главных музеев мира, расположенный на краю Центрального парка в Нью-Йорке. Его коллекция охватывает более 5 000 лет мировой культуры — от древности до современного искусства.',
      'С 2017 года Метрополитен-музей участвует в программе Open Access: все произведения из общественного достояния доступны в высоком качестве без ограничений.',
      'Отдел европейской живописи (European Paintings) хранит шедевры Вермеера, Рембрандта, Ван Гога, Моне, Дега и Боттичелли, а азиатский и средневековый отделы считаются эталонными.',
    ],
    link: {
      text: 'Официальный сайт The Met ↗',
      url: 'https://www.metmuseum.org/',
    },
  },
  smk: {
    titleFirst: 'Statens Museum for Kunst',
    titleSecond: '(SMK)',
    facts: [
      { label: 'Город', value: 'Копенгаген, Дания' },
      { label: 'Основан', value: '1896 год (королевская коллекция с XVI века)' },
      { label: 'Собрание', value: 'Более 260 000 произведений' },
      { label: 'Живопись в архиве', value: '4 632 картины в Open Access (CC0)' },
    ],
    paragraphs: [
      'Национальная галерея Дании и главный художественный музей страны, выросший из королевских кунсткамер XVI века. Его собрание охватывает более 700 лет европейского и скандинавского искусства.',
      'Музей — один из мировых лидеров Open Access: тысячи живописных полотен в высоком разрешении доступны под свободной лицензией CC0.',
      'Особая гордость SMK — Золотой век датской живописи, «тихие» интерьеры Вильгельма Хаммерсхёя, солнечные полотна художников Скагена (П. С. Кройер), а также сильные коллекции голландских, фламандских и французских мастеров.',
    ],
    link: {
      text: 'Официальный сайт SMK ↗',
      url: 'https://www.smk.dk/en/',
    },
  },
};

export default class InfoModal {
  selectors = {
    dialog: '[data-js="info-modal"]',
    title: '[data-js="info-modal-title"]',
    body: '[data-js="info-modal-body"]',
    closeBtn: '[data-js="info-modal-close"]',
  };

  constructor() {
    this.dialog = document.querySelector(this.selectors.dialog);
    this.titleEl = document.querySelector(this.selectors.title);
    this.bodyEl = document.querySelector(this.selectors.body);
    this.closeBtn = document.querySelector(this.selectors.closeBtn);
    this.deferredPrompt = null;

    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) {
        this.close();
      }
    });

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredPrompt = event;
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
    });
  }

  open(key) {
    const data = INFO_CONTENT[key];
    if (!data) return;

    const firstEl = document.createElement('span');
    firstEl.className = 'info-modal__title-first';
    firstEl.textContent = data.titleFirst;

    const secondEl = document.createElement('span');
    secondEl.className = 'info-modal__title-second';
    secondEl.textContent = data.titleSecond;

    this.titleEl.replaceChildren(firstEl, document.createTextNode(' '), secondEl);
    this.bodyEl.innerHTML = '';

    if (data.facts?.length) {
      const factsList = document.createElement('dl');
      factsList.className = 'info-modal__facts';

      data.facts.forEach((fact) => {
        const item = document.createElement('div');
        item.className = 'info-modal__fact';

        const dt = document.createElement('dt');
        dt.textContent = fact.label;
        const dd = document.createElement('dd');
        dd.textContent = fact.value;

        item.append(dt, dd);
        factsList.append(item);
      });

      this.bodyEl.append(factsList);
    }

    const prose = document.createElement('div');
    prose.className = 'info-modal__prose';

    data.paragraphs.forEach((text) => {
      const p = document.createElement('p');
      p.className = 'info-modal__text';
      p.textContent = text;
      prose.append(p);
    });

    this.bodyEl.append(prose);

    if (key === 'project') {
      this.renderInstallBlock();
    }

    if (data.link) {
      const a = document.createElement('a');
      a.className = 'btn info-modal__link';
      a.href = data.link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = data.link.text;
      this.bodyEl.append(a);
    }

    this.dialog.showModal();
  }

  renderInstallBlock() {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    const wrap = document.createElement('div');
    wrap.className = 'info-modal__install';

    const btn = document.createElement('button');
    btn.className = 'btn btn--primary info-modal__install-btn';
    btn.type = 'button';

    const installIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>`;
    const installedIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`;

    const setInstallState = (installed) => {
      btn.innerHTML = installed
        ? `${installedIcon}<span>Галерея установлена</span>`
        : `${installIcon}<span>Установить на телефон или ПК</span>`;
      btn.disabled = installed;
    };

    setInstallState(isStandalone);

    const hint = document.createElement('p');
    hint.className = 'info-modal__install-hint';
    hint.hidden = true;

    btn.addEventListener('click', async () => {
      if (this.deferredPrompt) {
        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;
        this.deferredPrompt = null;
        if (outcome === 'accepted') {
          setInstallState(true);
        }
        return;
      }

      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      hint.textContent = isIos
        ? 'В Safari нажмите «Поделиться» (↑) внизу экрана → «На экран „Домой“».'
        : 'Нажмите на значок установки в адресной строке браузера или в меню «Установить приложение».';
      hint.hidden = false;
    });

    wrap.append(btn, hint);
    this.bodyEl.append(wrap);
  }

  close() {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }
}
