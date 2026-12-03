export default class CustomSelect {
  constructor(root, { options = [], value = '', label = '', onChange = () => {} } = {}) {
    this.root = root;
    this.trigger = root.querySelector('.select__trigger');
    this.valueEl = root.querySelector('.select__value');
    this.list = root.querySelector('.select__list');
    this.fixedLabel = label;
    this.onChange = onChange;
    this.options = [];
    this.value = value;

    this.bindEvents();
    if (options.length > 0) {
      this.setOptions(options, value);
    }
  }

  bindEvents() {
    this.trigger.addEventListener('click', () => {
      this.toggle();
    });

    document.addEventListener('click', (event) => {
      if (!this.root.contains(event.target)) {
        this.close();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.close();
      }
    });
  }

  setOptions(options, selectedValue = options[0]?.id ?? '') {
    this.options = options;
    this.list.innerHTML = '';

    options.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'select__option';
      li.setAttribute('role', 'option');
      li.dataset.value = item.id;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'select__option-label';
      labelSpan.textContent = item.label;
      li.append(labelSpan);

      if (item.meta !== undefined && item.meta !== '') {
        const metaSpan = document.createElement('span');
        metaSpan.className = 'select__option-meta';
        metaSpan.textContent = item.meta;
        li.append(metaSpan);
      }

      li.addEventListener('click', () => {
        const prevValue = this.value;
        this.setValue(item.id);
        this.close();
        if (item.id !== prevValue) {
          this.onChange(item.id);
        }
      });

      this.list.append(li);
    });

    this.setValue(selectedValue);
  }

  setValue(value) {
    const selected = this.options.find((item) => item.id === value) || this.options[0];
    if (!selected) return;

    this.value = selected.id;
    this.valueEl.textContent = this.fixedLabel
      ? this.fixedLabel
      : selected.meta
        ? `${selected.label} · ${selected.meta}`
        : selected.label;

    this.list.querySelectorAll('.select__option').forEach((optionEl) => {
      const isSelected = optionEl.dataset.value === this.value;
      optionEl.classList.toggle('is-selected', isSelected);
      optionEl.setAttribute('aria-selected', String(isSelected));
    });
  }

  toggle() {
    if (this.root.classList.contains('is-open')) {
      this.close();
    } else {
      this.open();
    }
  }

  open() {
    this.root.classList.add('is-open');
    this.list.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
  }

  close() {
    this.root.classList.remove('is-open');
    this.list.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
  }
}
