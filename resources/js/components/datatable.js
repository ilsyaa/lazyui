import DataTable from 'datatables.net';
import { LazyBaseComponent, LazyUI, animate, spring } from '../core/index.js';

window.DataTable = DataTable;

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const renderEmptyState = (title, description, iconSvg) => `
<div class="mx-auto flex max-w-sm flex-col items-center py-6 text-center">
    <span class="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-elevated text-muted">
        ${iconSvg}
    </span>
    <p class="text-sm font-medium text-primary">${escapeHtml(title)}</p>
    <p class="mt-1 text-xs leading-relaxed text-muted">${escapeHtml(description)}</p>
</div>`;

const EMPTY_STATE_ICON =
    '<svg class="size-5" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g fill="none"><path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="M9 15c.85.63 1.885 1 3 1s2.15-.37 3-1"/><ellipse cx="15" cy="9.5" fill="currentColor" rx="1" ry="1.5"/><ellipse cx="9" cy="9.5" fill="currentColor" rx="1" ry="1.5"/><path stroke="currentColor" stroke-width="1.5" d="M22 19.723v-7.422C22 6.61 17.523 2 12 2S2 6.612 2 12.3v7.423c0 1.322 1.351 2.182 2.5 1.591a2.82 2.82 0 0 1 2.896.186a2.82 2.82 0 0 0 3.208 0l.353-.242a1.84 1.84 0 0 1 2.086 0l.353.242a2.82 2.82 0 0 0 3.208 0a2.82 2.82 0 0 1 2.897-.186c1.148.591 2.499-.269 2.499-1.591Z" opacity=".5"/></g></svg>';

const instances = new WeakMap();
const selectionStores = new WeakMap();
const expandRenderers = new Map();
const expandModes = new WeakMap();
const columnControls = new WeakMap();
const columnRenderers = new Map();
const bulkHandlers = new Map();
const tableConfigs = new WeakMap();
const searchTimers = new WeakMap();
const filterTimers = new WeakMap();
const colSearchTimers = new WeakMap();

let activeColOpMenu = null;

const SEARCH_OPERATORS = {
    string: [
        { value: 'contains', symbol: '∋', label: 'Contains' },
        { value: 'notContains', symbol: '∌', label: 'Not contains' },
        { value: 'equal', symbol: '=', label: 'Equals' },
        { value: 'notEqual', symbol: '≠', label: 'Not equal' },
        { value: 'starts', symbol: 'A*', label: 'Starts with' },
        { value: 'ends', symbol: '*A', label: 'Ends with' },
        { value: 'empty', symbol: '∅', label: 'Empty', noValue: true },
        { value: 'notEmpty', symbol: '≠∅', label: 'Not empty', noValue: true },
    ],
    number: [
        { value: 'equal', symbol: '=', label: 'Equals' },
        { value: 'notEqual', symbol: '≠', label: 'Not equal' },
        { value: 'greater', symbol: '>', label: 'Greater than' },
        { value: 'greaterOrEqual', symbol: '≥', label: 'Greater or equal' },
        { value: 'less', symbol: '<', label: 'Less than' },
        { value: 'lessOrEqual', symbol: '≤', label: 'Less or equal' },
        { value: 'empty', symbol: '∅', label: 'Empty', noValue: true },
        { value: 'notEmpty', symbol: '≠∅', label: 'Not empty', noValue: true },
    ],
    date: [
        { value: 'equal', symbol: '=', label: 'On date' },
        { value: 'notEqual', symbol: '≠', label: 'Not on date' },
        { value: 'greater', symbol: '>', label: 'After' },
        { value: 'greaterOrEqual', symbol: '≥', label: 'On or after' },
        { value: 'less', symbol: '<', label: 'Before' },
        { value: 'lessOrEqual', symbol: '≤', label: 'On or before' },
        { value: 'empty', symbol: '∅', label: 'Empty', noValue: true },
        { value: 'notEmpty', symbol: '≠∅', label: 'Not empty', noValue: true },
    ],
    datetime: [
        { value: 'equal', symbol: '=', label: 'At time' },
        { value: 'notEqual', symbol: '≠', label: 'Not at time' },
        { value: 'greater', symbol: '>', label: 'After' },
        { value: 'greaterOrEqual', symbol: '≥', label: 'On or after' },
        { value: 'less', symbol: '<', label: 'Before' },
        { value: 'lessOrEqual', symbol: '≤', label: 'On or before' },
        { value: 'empty', symbol: '∅', label: 'Empty', noValue: true },
        { value: 'notEmpty', symbol: '≠∅', label: 'Not empty', noValue: true },
    ],
};

const normalizeSearchType = (raw) => {
    const t = String(raw || 'string').toLowerCase();
    if (['int', 'integer', 'float', 'decimal', 'numeric', 'number'].includes(t)) return 'number';
    if (t === 'date') return 'date';
    if (['datetime', 'timestamp'].includes(t)) return 'datetime';
    return 'string';
};

const resolvePath = (obj, path) => {
    if (!obj || typeof obj !== 'object') return undefined;
    return String(path)
        .split('.')
        .reduce((acc, part) => (acc !== null && acc !== undefined && typeof acc === 'object' ? acc[part] : undefined), obj);
};

const ROW_TOKEN_RE = /\{([a-zA-Z0-9_.]+)\}|(?<![a-zA-Z0-9_-])(?::|%3[Aa])row\.([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*)/g;

const interpolateRowTemplate = (html, row, value, rowSuffix = null) => {
    let rendered = html.replace(ROW_TOKEN_RE, (match, braceKey, routePath) => {
        if (braceKey !== undefined) {
            if (braceKey === 'value') {
                return escapeHtml(value ?? '');
            }
            if (braceKey.startsWith('row.')) {
                const val = resolvePath(row, braceKey.slice(4));
                return escapeHtml(val ?? '');
            }
            return match;
        }
        if (routePath !== undefined) {
            const val = resolvePath(row, routePath);
            return escapeHtml(encodeURIComponent(String(val ?? '')));
        }
        return match;
    });

    if (rowSuffix !== null && rowSuffix !== undefined) {
        const suffix = String(rowSuffix);
        rendered = rendered.replace(/\b(id|aria-controls)="([^"]+)"/g, (_m, attr, val) => {
            if (val.endsWith('-menu')) {
                const base = val.slice(0, -5);
                return `${attr}="${base}-${suffix}-menu"`;
            }
            return `${attr}="${val}-${suffix}"`;
        });
    }

    return rendered;
};

const resolveControlTarget = (el) => {
    if (!(el instanceof Element)) return { tableEl: null, wrapper: null };
    const forHolder = el.hasAttribute('data-dt-for') ? el : el.closest('[data-dt-for]');
    const targetId = forHolder?.getAttribute('data-dt-for');
    if (targetId) {
        const tableEl = document.getElementById(targetId);
        if (tableEl instanceof HTMLTableElement) {
            return { tableEl, wrapper: tableEl.closest('.lazy-datatable') || null };
        }
        return { tableEl: null, wrapper: null };
    }
    const wrapper = el.closest('.lazy-datatable') || null;
    const tableEl = wrapper?.querySelector('table[data-lazy-datatable]') || null;
    return { tableEl: tableEl instanceof HTMLTableElement ? tableEl : null, wrapper };
};

const findControls = (tableEl, selector) => {
    if (!tableEl) return [];
    const wrapper = tableEl.closest('.lazy-datatable');
    const found = new Set();

    if (wrapper) {
        wrapper.querySelectorAll(selector).forEach((el) => {
            const explicitFor = el.getAttribute('data-dt-for') || el.closest('[data-dt-for]')?.getAttribute('data-dt-for');
            if (!explicitFor || explicitFor === tableEl.id) {
                found.add(el);
            }
        });
    }

    if (tableEl.id) {
        const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(tableEl.id) : tableEl.id;
        document.querySelectorAll(`${selector}[data-dt-for="${escapedId}"]`).forEach((el) => found.add(el));
    }

    return Array.from(found);
};

const stripHtmlText = (val) => {
    const str = String(val ?? '');
    if (!str.includes('<')) return str.trim();
    const tmp = document.createElement('div');
    tmp.innerHTML = str;
    return (tmp.textContent || tmp.innerText || '').trim();
};

const parseNumericValue = (raw) => {
    const cleaned = String(raw ?? '').replace(/[^0-9.-]+/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.') return NaN;
    return Number(cleaned);
};

const matchesColumnControl = (cellRaw, rule) => {
    const text = stripHtmlText(cellRaw);
    const { type, operator, value } = rule;

    if (operator === 'empty') return text === '';
    if (operator === 'notEmpty') return text !== '';
    if (value === '' || value === null || value === undefined) return true;

    if (type === 'number') {
        const numCell = parseNumericValue(text);
        const numVal = Number(value);
        if (Number.isNaN(numCell) || Number.isNaN(numVal)) return false;
        if (operator === 'equal') return numCell === numVal;
        if (operator === 'notEqual') return numCell !== numVal;
        if (operator === 'greater') return numCell > numVal;
        if (operator === 'greaterOrEqual') return numCell >= numVal;
        if (operator === 'less') return numCell < numVal;
        if (operator === 'lessOrEqual') return numCell <= numVal;
        return true;
    }

    if (type === 'date' || type === 'datetime') {
        const cellDateStr = type === 'date' ? text.slice(0, 10) : text;
        const valDateStr = type === 'date' ? String(value).slice(0, 10) : String(value).replace('T', ' ');
        const cellTime = Date.parse(cellDateStr);
        const valTime = Date.parse(valDateStr);
        if (Number.isNaN(cellTime) || Number.isNaN(valTime)) return false;
        if (operator === 'equal') return cellTime === valTime;
        if (operator === 'notEqual') return cellTime !== valTime;
        if (operator === 'greater') return cellTime > valTime;
        if (operator === 'greaterOrEqual') return cellTime >= valTime;
        if (operator === 'less') return cellTime < valTime;
        if (operator === 'lessOrEqual') return cellTime <= valTime;
        return true;
    }

    const hay = text.toLowerCase();
    const needle = String(value).toLowerCase();
    if (operator === 'contains') return hay.includes(needle);
    if (operator === 'notContains') return !hay.includes(needle);
    if (operator === 'equal') return hay === needle;
    if (operator === 'notEqual') return hay !== needle;
    if (operator === 'starts') return hay.startsWith(needle);
    if (operator === 'ends') return hay.endsWith(needle);
    return true;
};

let clientSearchRegistered = false;
const registerClientColumnControlSearch = () => {
    if (clientSearchRegistered) return;
    clientSearchRegistered = true;

    DataTable.ext.search.push((settings, data) => {
        const tableEl = settings?.nTable;
        if (!tableEl || settings.oFeatures?.bServerSide) return true;
        const store = columnControls.get(tableEl);
        if (!store || store.size === 0) return true;

        for (const [colIdx, rule] of store.entries()) {
            const opDef = SEARCH_OPERATORS[rule.type]?.find((o) => o.value === rule.operator);
            if (!opDef?.noValue && (rule.value === '' || rule.value === null || rule.value === undefined)) {
                continue;
            }
            if (!matchesColumnControl(data[colIdx], rule)) {
                return false;
            }
        }
        return true;
    });
};

const applyColumnControlsToAjax = (tableEl, d) => {
    const store = columnControls.get(tableEl);
    if (!store || !Array.isArray(d?.columns)) return;

    for (const [colIdx, rule] of store.entries()) {
        const opDef = SEARCH_OPERATORS[rule.type]?.find((o) => o.value === rule.operator);
        if (!opDef?.noValue && (rule.value === '' || rule.value === null || rule.value === undefined)) {
            continue;
        }
        if (!d.columns[colIdx]) continue;

        const protocolType = rule.type === 'number'
            ? 'num'
            : rule.type === 'date'
                ? 'date'
                : rule.type === 'datetime'
                    ? 'datetime'
                    : 'text';

        const rawVal = opDef?.noValue ? '' : String(rule.value);
        const value = rule.type === 'datetime' ? rawVal.replace('T', ' ') : rawVal;

        d.columns[colIdx].columnControl = {
            search: {
                value,
                logic: rule.operator,
                type: protocolType,
            },
        };
    }
};

const getRowIdentifier = (tr, index) => {
    const explicit = tr.getAttribute('data-row-id') || tr.getAttribute('data-id');
    if (explicit) return explicit;
    const cb = tr.querySelector('[data-dt-select-row]');
    if (cb?.getAttribute('data-dt-select-row')) {
        return cb.getAttribute('data-dt-select-row');
    }
    return String(index + 1);
};

const renderLazyCheckbox = (attr, value = '', ariaLabel = 'Select', { checked = false, label = '', extraAttrs = '' } = {}) => `
<label class="${label ? 'group flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-secondary transition-colors select-none hover:bg-elevated hover:text-primary' : 'group relative inline-flex cursor-pointer items-center justify-center select-none'}">
    <input type="checkbox" ${attr}="${escapeHtml(value)}" ${extraAttrs} aria-label="${escapeHtml(ariaLabel)}"${checked ? ' checked' : ''} class="lazy-checkbox-input peer sr-only">
    <span aria-hidden="true" class="lazy-control lazy-checkbox-box inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] transition-[background-color,border-color,box-shadow,transform] duration-150 group-active:scale-[0.94]">
        <svg class="lazy-checkbox-check size-2.5 text-accent-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6 9 17l-5-5" />
        </svg>
        <svg class="lazy-checkbox-indeterminate size-2.5 text-accent-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round">
            <path d="M5 12h14" />
        </svg>
    </span>${label ? `<span class="truncate">${escapeHtml(label)}</span>` : ''}
</label>`;

const normalizeAlignClass = (align) => {
    if (align === 'center') return 'dt-align-center';
    if (align === 'end' || align === 'right') return 'dt-align-end';
    if (align === 'start' || align === 'left') return 'dt-align-start';
    return '';
};

const parseDomColumns = (tableEl, userConfig) => {
    const headerCells = Array.from(tableEl.querySelectorAll('thead tr:first-child th[data-dt-col-config]'));
    if (headerCells.length === 0) return;

    const registered = {
        ...(window.__lazyDtRenderers?.[tableEl.id] || {}),
        ...(columnRenderers.get(tableEl.id) || {}),
    };

    const parsedColumns = headerCells.map((th) => {
        const raw = th.getAttribute('data-dt-col-config');
        const col = raw ? JSON.parse(raw) : {};
        const tpl = th.querySelector('template[data-dt-col-template]');
        const templateHtml = tpl ? tpl.innerHTML : null;

        const customFn = registered[col.name] || registered[col.data];
        if (typeof customFn === 'function') {
            col.render = customFn;
        } else if (templateHtml !== null) {
            col.render = (data, type, row, meta) => {
                if (type !== 'display') return data ?? '';
                return interpolateRowTemplate(templateHtml, row, data, meta?.row ?? 0);
            };
        } else if (col.data === null || col.data === undefined) {
            col.defaultContent = '';
        }

        return col;
    });

    userConfig.columns = parsedColumns;
};

const resolveNamedOrder = (userConfig) => {
    if (!Array.isArray(userConfig.order) || !Array.isArray(userConfig.columns)) return;

    userConfig.order = userConfig.order
        .map(([colRef, dir]) => {
            if (typeof colRef === 'number') {
                return [colRef, dir || 'asc'];
            }
            const idx = userConfig.columns.findIndex(
                (col) => col && (col.data === colRef || col.name === colRef),
            );
            return idx >= 0 ? [idx, dir || 'asc'] : null;
        })
        .filter(Boolean);
};

const applyColumnAlignments = (tableEl, userConfig) => {
    if (Array.isArray(userConfig.columns) && userConfig.columns.length > 0) {
        userConfig.columns = userConfig.columns.map((col) => {
            if (!col || typeof col !== 'object' || !col.align) return col;
            const alignClass = normalizeAlignClass(col.align);
            if (!alignClass) return col;
            const { align, ...rest } = col;
            return {
                ...rest,
                className: [rest.className, alignClass].filter(Boolean).join(' '),
            };
        });
        return;
    }

    const headerCells = Array.from(tableEl.querySelectorAll('thead tr:first-child th'));
    const defs = [];
    headerCells.forEach((th, idx) => {
        const align = th.getAttribute('data-align') || th.getAttribute('align');
        const alignClass = normalizeAlignClass(align);
        if (alignClass) {
            defs.push({ targets: idx, className: alignClass });
        }
    });
    if (defs.length > 0) {
        userConfig.columnDefs = [...(Array.isArray(userConfig.columnDefs) ? userConfig.columnDefs : []), ...defs];
    }
};

const renderExpandButton = () => `
<button type="button" data-dt-expand-toggle aria-expanded="false" aria-label="Expand row" class="dt-expand-btn inline-flex size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary">
    <svg class="dt-expand-icon size-3.5 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m9 18 6-6-6-6" />
    </svg>
</button>`;

const prepareExpandableMarkup = (tableEl, userConfig) => {
    const wrapper = tableEl.closest('.lazy-datatable');
    const expandTpl = (wrapper || tableEl).querySelector('template[data-dt-expand-template]');
    if (expandTpl) {
        userConfig.expandable = true;
        const tplMode = expandTpl.getAttribute('data-expand-mode');
        if (!userConfig.expandMode && (tplMode === 'single' || tplMode === 'multi')) {
            userConfig.expandMode = tplMode;
        }
        if (wrapper && tableEl.contains(expandTpl)) {
            wrapper.appendChild(expandTpl);
        }
    }
    if (!userConfig.expandable) return;

    const headRow = tableEl.querySelector('thead tr');
    if (headRow && !tableEl.querySelector('thead [data-dt-expand-col]')) {
        const th = document.createElement('th');
        th.className = 'w-9';
        th.setAttribute('data-dt-expand-col', '1');
        th.setAttribute('data-orderable', 'false');
        th.setAttribute('data-searchable', 'false');
        headRow.prepend(th);
    }

    if (Array.isArray(userConfig.columns) && userConfig.columns.length > 0) {
        userConfig.columns = [
            {
                data: null,
                orderable: false,
                searchable: false,
                hideable: false,
                control: false,
                width: '36px',
                className: 'dt-expand-cell',
                render: () => renderExpandButton(),
            },
            ...userConfig.columns,
        ];

        if (Array.isArray(userConfig.order)) {
            userConfig.order = userConfig.order.map(([colIdx, dir]) => [Number(colIdx) + 1, dir]);
        }
    } else {
        tableEl.querySelectorAll('tbody tr').forEach((tr) => {
            if (tr.querySelector(':scope > td.dt-expand-cell')) return;
            const td = document.createElement('td');
            td.className = 'w-9 dt-expand-cell';
            td.innerHTML = renderExpandButton();
            tr.prepend(td);
        });
    }
};

const prepareSelectableMarkup = (tableEl, userConfig) => {
    if (!userConfig.selectable) return;

    const headRow = tableEl.querySelector('thead tr');
    if (headRow && !tableEl.querySelector('thead [data-dt-select-all]')) {
        const th = document.createElement('th');
        th.className = 'w-10';
        th.setAttribute('data-orderable', 'false');
        th.setAttribute('data-searchable', 'false');
        th.innerHTML = renderLazyCheckbox('data-dt-select-all', '1', 'Select all rows');
        headRow.prepend(th);
    }

    const rowKey = userConfig.rowKey || 'id';

    if (Array.isArray(userConfig.columns) && userConfig.columns.length > 0) {
        userConfig.columns = [
            {
                data: null,
                orderable: false,
                searchable: false,
                hideable: false,
                control: false,
                width: '40px',
                className: 'dt-select-cell',
                render: (_data, _type, row, meta) => {
                    const id = String(row?.[rowKey] ?? meta.row + 1);
                    const checked = selectionStores.get(tableEl)?.has(id) || false;
                    return renderLazyCheckbox('data-dt-select-row', id, `Select row ${id}`, { checked });
                },
            },
            ...userConfig.columns,
        ];

        if (Array.isArray(userConfig.order)) {
            userConfig.order = userConfig.order.map(([colIdx, dir]) => [Number(colIdx) + 1, dir]);
        }
    } else {
        tableEl.querySelectorAll('tbody tr').forEach((tr, idx) => {
            if (tr.querySelector(':scope > td.dt-select-cell')) return;
            const id = getRowIdentifier(tr, idx);
            tr.setAttribute('data-row-id', id);
            const td = document.createElement('td');
            td.className = 'w-10 dt-select-cell';
            td.innerHTML = renderLazyCheckbox('data-dt-select-row', id, `Select row ${id}`);
            tr.prepend(td);
        });
    }
};

const resetStaleTableMarkup = (tableEl, userConfig = {}) => {
    if (!(tableEl instanceof HTMLTableElement)) return;

    // If Livewire wire:navigate or bfcache restored a snapshot captured while DataTables was mounted,
    // unwrap the stale .dt-container so DataTables initializes cleanly from the original table element.
    const staleContainer = tableEl.closest('.dt-container');
    if (staleContainer && staleContainer.parentNode) {
        staleContainer.parentNode.insertBefore(tableEl, staleContainer);
        staleContainer.remove();
    }

    tableEl.classList.remove('dataTable');
    tableEl.removeAttribute('data-dt-loading');
    tableEl.style.removeProperty('width');
    tableEl.querySelectorAll(':scope > colgroup').forEach((cg) => cg.remove());

    // Remove injected column search row and empty tfoot created for it
    tableEl.querySelectorAll('tr.dt-col-search-row').forEach((row) => row.remove());
    const tfoot = tableEl.querySelector(':scope > tfoot');
    if (tfoot && tfoot.children.length === 0) {
        tfoot.remove();
    }

    // Remove injected selectable & expandable header cells and unwrap DataTables header spans
    tableEl.querySelectorAll('thead tr:first-child th').forEach((th) => {
        if (th.hasAttribute('data-dt-expand-col') || th.querySelector('[data-dt-select-all]')) {
            th.remove();
            return;
        }
        const titleSpan = th.querySelector(':scope > .dt-column-title');
        if (titleSpan) {
            while (titleSpan.firstChild) {
                th.insertBefore(titleSpan.firstChild, titleSpan);
            }
            titleSpan.remove();
        }
        th.querySelectorAll(':scope > .dt-column-order').forEach((el) => el.remove());
        th.classList.remove(
            'dt-orderable-asc',
            'dt-orderable-desc',
            'dt-orderable-none',
            'dt-ordering-asc',
            'dt-ordering-desc',
            'dt-type-numeric',
            'dt-type-date',
        );
        th.removeAttribute('aria-sort');
        th.removeAttribute('aria-label');
        th.removeAttribute('tabindex');
        th.removeAttribute('data-dt-column');
        th.removeAttribute('colspan');
        th.removeAttribute('rowspan');
        th.style.removeProperty('width');
    });

    const tbody = tableEl.querySelector(':scope > tbody');
    if (!tbody) return;

    if (userConfig.ajax || userConfig.serverSide) {
        tbody.innerHTML = '';
    } else {
        tbody.querySelectorAll(':scope > tr.dt-child-row').forEach((tr) => tr.remove());
        tbody.querySelectorAll(':scope > tr').forEach((tr) => {
            if (tr.querySelector(':scope > td.dt-empty')) {
                tr.remove();
                return;
            }
            tr.classList.remove('dt-row-expanded', 'odd', 'even');
            tr.removeAttribute('data-selected');
            tr.querySelectorAll(':scope > td.dt-select-cell, :scope > td.dt-expand-cell').forEach((td) => td.remove());
        });
    }
};

const syncSelectionUI = (tableEl) => {
    const wrapper = tableEl.closest('.lazy-datatable');
    const selected = selectionStores.get(tableEl);
    if (!wrapper || !selected) return;

    const rowCheckboxes = Array.from(tableEl.querySelectorAll('tbody [data-dt-select-row]'));
    let visibleSelected = 0;

    rowCheckboxes.forEach((cb) => {
        const id = cb.getAttribute('data-dt-select-row');
        const isChecked = selected.has(id);
        cb.checked = isChecked;
        if (isChecked) visibleSelected += 1;
        cb.closest('tr')?.setAttribute('data-selected', isChecked ? 'true' : 'false');
    });

    const selectAll = tableEl.querySelector('thead [data-dt-select-all]');
    if (selectAll) {
        selectAll.checked = rowCheckboxes.length > 0 && visibleSelected === rowCheckboxes.length;
        selectAll.indeterminate = visibleSelected > 0 && visibleSelected < rowCheckboxes.length;
    }

    const bulkBar = wrapper.querySelector('[data-dt-bulk-bar]');
    const countEl = wrapper.querySelector('[data-dt-selected-count]');
    if (countEl) {
        countEl.textContent = `${selected.size} selected`;
    }

    if (bulkBar) {
        const shouldShow = selected.size > 0;
        const isShown = bulkBar.dataset.dtState === 'open' || (!bulkBar.hidden && bulkBar.dataset.dtState !== 'closing');

        if (shouldShow && !isShown) {
            bulkBar.dataset.dtState = 'open';
            bulkBar.hidden = false;
            bulkBar.style.height = 'auto';
            const targetHeight = bulkBar.scrollHeight;
            bulkBar.style.height = '0px';
            bulkBar.style.opacity = '0';

            animate(
                bulkBar,
                { height: ['0px', `${targetHeight}px`], opacity: [0, 1] },
                { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
            ).finished.then(() => {
                if (bulkBar.dataset.dtState === 'open') {
                    bulkBar.style.height = 'auto';
                }
            });

            const inner = bulkBar.firstElementChild;
            if (inner) {
                animate(inner, { y: [-6, 0] }, { type: spring, stiffness: 420, damping: 32 });
            }
        } else if (!shouldShow && isShown) {
            bulkBar.dataset.dtState = 'closing';
            const currentHeight = bulkBar.offsetHeight;
            if (currentHeight === 0) {
                bulkBar.hidden = true;
                bulkBar.dataset.dtState = 'closed';
                return;
            }
            animate(
                bulkBar,
                { height: [`${currentHeight}px`, '0px'], opacity: [1, 0] },
                { duration: 0.18, ease: [0.4, 0, 1, 1] },
            ).finished.then(() => {
                if (bulkBar.dataset.dtState === 'closing') {
                    bulkBar.hidden = true;
                    bulkBar.style.height = '';
                    bulkBar.style.opacity = '';
                    bulkBar.dataset.dtState = 'closed';
                }
            });
        }
    }
};

const collectFilters = (tableEl) => {
    const forms = findControls(tableEl, 'form[data-dt-filters]');
    const filters = {};

    forms.forEach((form) => {
        const fd = new FormData(form);
        for (const [key, rawVal] of fd.entries()) {
            const val = typeof rawVal === 'string' ? rawVal.trim() : rawVal;
            if (val === '' || val === null || val === undefined) continue;
            if (Object.prototype.hasOwnProperty.call(filters, key)) {
                filters[key] = Array.isArray(filters[key]) ? [...filters[key], val] : [filters[key], val];
            } else {
                filters[key] = val;
            }
        }
    });

    return filters;
};

const updateFilterCount = (tableEl) => {
    if (!tableEl) return;
    const count = Object.keys(collectFilters(tableEl)).length;
    findControls(tableEl, '[data-dt-filter-count]').forEach((badge) => {
        badge.textContent = String(count);
        badge.hidden = count === 0;
    });
};

const syncInfoUI = (tableEl, instance) => {
    const infoEls = findControls(tableEl, '[data-dt-info]');
    if (infoEls.length === 0) return;

    const info = instance.page.info();
    let text = '0 results';
    if (info.recordsDisplay > 0) {
        const start = info.start + 1;
        const end = info.end;
        const total = info.recordsDisplay;
        text = `Showing ${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()}`;
        if (info.recordsDisplay !== info.recordsTotal && info.recordsTotal > 0) {
            text += ` (filtered from ${info.recordsTotal.toLocaleString()})`;
        }
    }

    infoEls.forEach((el) => {
        el.textContent = text;
    });
};

const buildPaginationRange = (current, total) => {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i);
    }

    const pages = new Set([0, total - 1, current, current - 1, current + 1]);
    if (current <= 2) {
        pages.add(1);
        pages.add(2);
        pages.add(3);
    }
    if (current >= total - 3) {
        pages.add(total - 2);
        pages.add(total - 3);
        pages.add(total - 4);
    }

    const sorted = Array.from(pages)
        .filter((p) => p >= 0 && p < total)
        .sort((a, b) => a - b);

    const out = [];
    for (let i = 0; i < sorted.length; i += 1) {
        if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
            out.push('ellipsis');
        }
        out.push(sorted[i]);
    }
    return out;
};

const syncPaginationUI = (tableEl, instance) => {
    const navEls = findControls(tableEl, '[data-dt-pagination]');
    if (navEls.length === 0) return;

    const info = instance.page.info();
    const totalPages = Math.max(1, info.pages || 1);
    const current = info.page || 0;
    const range = buildPaginationRange(current, totalPages);

    const prevDisabled = current <= 0;
    const nextDisabled = current >= totalPages - 1;

    const buttonsHtml = [
        `<button type="button" data-dt-page="previous" aria-label="Previous page" class="dt-paging-button${prevDisabled ? ' disabled' : ''}"${prevDisabled ? ' disabled' : ''}>‹</button>`,
        ...range.map((item) => {
            if (item === 'ellipsis') {
                return '<span class="px-1.5 text-xs text-muted select-none">…</span>';
            }
            const isCurrent = item === current;
            return `<button type="button" data-dt-page="${item}" aria-label="Page ${item + 1}"${isCurrent ? ' aria-current="page"' : ''} class="dt-paging-button${isCurrent ? ' current' : ''}">${item + 1}</button>`;
        }),
        `<button type="button" data-dt-page="next" aria-label="Next page" class="dt-paging-button${nextDisabled ? ' disabled' : ''}"${nextDisabled ? ' disabled' : ''}>›</button>`,
    ].join('');

    navEls.forEach((nav) => {
        nav.innerHTML = buttonsHtml;
    });
};

const syncLengthUI = (tableEl, instance) => {
    const currentLen = String(instance.page.len());
    findControls(tableEl, '[data-dt-length]').forEach((select) => {
        if (select instanceof HTMLSelectElement && select.value !== currentLen) {
            const hasOption = Array.from(select.options).some((opt) => opt.value === currentLen);
            if (hasOption) {
                select.value = currentLen;
            }
        }
    });
};

const toggleSearchClear = (input) => {
    const clearBtn = input.closest('.lazy-dt-search')?.querySelector('[data-dt-search-clear]');
    if (clearBtn instanceof HTMLElement) {
        clearBtn.hidden = input.value === '';
    }
};

const syncSearchUI = (tableEl, instance) => {
    const currentSearch = instance.search() || '';
    findControls(tableEl, '[data-dt-search]').forEach((input) => {
        if (input instanceof HTMLInputElement) {
            if (document.activeElement !== input && input.value !== currentSearch) {
                input.value = currentSearch;
            }
            toggleSearchClear(input);
        }
    });
};

const renderColumnToggleList = (tableEl, instance, userConfig) => {
    const lists = findControls(tableEl, '[data-dt-columns-list]');
    if (lists.length === 0) return;

    const extraAttrs = tableEl.id ? `data-dt-for="${escapeHtml(tableEl.id)}"` : '';
    const items = [];

    instance.columns().every(function () {
        const idx = this.index();
        const th = this.header();
        if (!th || th.querySelector('[data-dt-select-all]') || th.hasAttribute('data-dt-expand-col')) return;

        const label = th.textContent.trim();
        if (!label) return;
        if (userConfig.columns?.[idx]?.hideable === false || th.getAttribute('data-hideable') === 'false') {
            return;
        }

        items.push(
            renderLazyCheckbox('data-dt-col-toggle', String(idx), `Toggle ${label} column`, {
                checked: this.visible(),
                label,
                extraAttrs,
            }),
        );
    });

    const html = items.join('');
    lists.forEach((listEl) => {
        listEl.innerHTML = html;
    });
};

const formatExpandLabel = (key) =>
    String(key)
        .replace(/[_-]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\b\w/g, (c) => c.toUpperCase());

const renderDefaultExpandGrid = (data) => {
    const entries = Object.entries(data).filter(
        ([k, v]) => !k.startsWith('DT_') && v !== null && v !== undefined && typeof v !== 'object',
    );
    if (entries.length === 0) return '';

    const items = entries
        .map(
            ([k, v]) => `
            <div class="min-w-0">
                <div class="text-[11px] font-medium text-muted">${escapeHtml(formatExpandLabel(k))}</div>
                <div class="mt-0.5 truncate text-xs text-primary">${escapeHtml(v)}</div>
            </div>`,
        )
        .join('');

    return `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">${items}</div>`;
};

const buildExpandContent = (wrapper, tableEl, row, tr) => {
    const data = row.data();
    const customRenderer = expandRenderers.get(tableEl.id);
    if (typeof customRenderer === 'function') {
        return customRenderer(data, row, tr);
    }

    const template = wrapper?.querySelector('template[data-dt-expand-template]');
    if (template && template.innerHTML.trim() !== '') {
        return interpolateRowTemplate(template.innerHTML, data, null, row.index());
    }

    const attrHtml = tr.getAttribute('data-expand');
    if (attrHtml) {
        return escapeHtml(attrHtml);
    }

    if (data && typeof data === 'object' && !Array.isArray(data)) {
        return renderDefaultExpandGrid(data);
    }

    return '';
};

const openChildRow = (wrapper, tableEl, row, tr, btn) => {
    const content = buildExpandContent(wrapper, tableEl, row, tr);
    if (!content) return;

    const shell = document.createElement('div');
    shell.className = 'dt-expand-panel overflow-hidden';
    const inner = document.createElement('div');
    inner.className = 'dt-expand-inner bg-elevated/30 px-6 py-4';
    if (content instanceof Node) {
        inner.appendChild(content);
    } else {
        inner.innerHTML = content;
    }
    shell.appendChild(inner);

    row.child(shell, 'dt-child-cell').show();
    const childTr = tr.nextElementSibling;
    childTr?.classList.add('dt-child-row');
    tr.classList.add('dt-row-expanded');
    btn?.setAttribute('aria-expanded', 'true');

    shell.style.height = 'auto';
    const targetHeight = shell.scrollHeight;
    shell.style.height = '0px';
    shell.style.opacity = '0';

    animate(
        shell,
        { height: ['0px', `${targetHeight}px`], opacity: [0, 1] },
        { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
    ).finished.then(() => {
        if (row.child.isShown()) {
            shell.style.height = 'auto';
        }
    });

    animate(inner, { y: [-6, 0] }, { type: spring, stiffness: 420, damping: 32 });

    wrapper?.dispatchEvent(
        new CustomEvent('lazy:datatable:expand', {
            bubbles: true,
            detail: { shown: true, row, tr, data: row.data(), table: tableEl },
        }),
    );
};

const closeChildRow = (wrapper, tableEl, row, tr, btn) => {
    if (!row.child.isShown()) return;

    tr.classList.remove('dt-row-expanded');
    btn?.setAttribute('aria-expanded', 'false');

    const childNode = row.child();
    const shell = childNode?.[0]?.querySelector?.('.dt-expand-panel') || tr.nextElementSibling?.querySelector?.('.dt-expand-panel');
    if (!shell || shell.offsetHeight === 0) {
        row.child.hide();
        wrapper?.dispatchEvent(
            new CustomEvent('lazy:datatable:expand', {
                bubbles: true,
                detail: { shown: false, row, tr, data: row.data(), table: tableEl },
            }),
        );
        return;
    }

    const currentHeight = shell.offsetHeight;
    animate(
        shell,
        { height: [`${currentHeight}px`, '0px'], opacity: [1, 0] },
        { duration: 0.18, ease: [0.4, 0, 1, 1] },
    ).finished.then(() => {
        if (!tr.classList.contains('dt-row-expanded')) {
            row.child.hide();
        }
        wrapper?.dispatchEvent(
            new CustomEvent('lazy:datatable:expand', {
                bubbles: true,
                detail: { shown: false, row, tr, data: row.data(), table: tableEl },
            }),
        );
    });
};

const closeColOpMenu = () => {
    if (activeColOpMenu) {
        LazyUI.floating?.demote(activeColOpMenu);
        activeColOpMenu.remove();
        activeColOpMenu = null;
    }
};

const placeColumnSearchRow = (tableEl, searchRow, position = 'top') => {
    if (!tableEl || !searchRow) return;
    if (position === 'bottom') {
        let tfoot = tableEl.querySelector('tfoot');
        if (!tfoot) {
            tfoot = document.createElement('tfoot');
            tableEl.appendChild(tfoot);
        }
        tfoot.appendChild(searchRow);
    } else {
        const thead = tableEl.querySelector('thead');
        thead?.appendChild(searchRow);
        const tfoot = tableEl.querySelector('tfoot');
        if (tfoot && tfoot.children.length === 0) {
            tfoot.remove();
        }
    }
};

const resolveColumnControlEnabled = (colConfig, th, globalEnabled) => {
    if (!th || th.querySelector('[data-dt-select-all]') || th.hasAttribute('data-dt-expand-col')) {
        return false;
    }
    if (colConfig?.searchable === false || th.getAttribute('data-searchable') === 'false') {
        return false;
    }
    if (colConfig?.control === false) {
        return false;
    }
    if (colConfig?.control === true || (typeof colConfig?.control === 'string' && colConfig.control !== '')) {
        return true;
    }
    return Boolean(globalEnabled);
};

const renderColumnSearchRow = (tableEl, instance, userConfig, position = 'top', globalEnabled = false) => {
    const thead = tableEl.querySelector('thead');
    if (!thead || tableEl.querySelector('tr.dt-col-search-row')) return;

    const store = columnControls.get(tableEl) || new Map();
    columnControls.set(tableEl, store);

    const searchRow = document.createElement('tr');
    searchRow.className = 'dt-col-search-row';

    instance.columns().every(function () {
        const idx = this.index();
        const th = this.header();
        const colConfig = userConfig.columns?.[idx];
        const isEnabled = resolveColumnControlEnabled(colConfig, th, globalEnabled);

        const cell = document.createElement('th');
        cell.className = 'dt-col-search-cell';
        cell.setAttribute('data-dt-col-search-cell', String(idx));
        if (!this.visible()) {
            cell.hidden = true;
        }

        if (isEnabled) {
            const label = th.textContent.trim();
            const rawType = typeof colConfig?.control === 'string' ? colConfig.control : 'string';
            const searchType = normalizeSearchType(rawType);
            const ops = SEARCH_OPERATORS[searchType];
            const defaultOp = ops[0];
            const columnKey = colConfig?.name || colConfig?.data || String(idx);
            const currentVal = this.search() || '';

            store.set(idx, {
                column: columnKey,
                type: searchType,
                operator: defaultOp.value,
                value: currentVal,
            });

            const inputType = searchType === 'number'
                ? 'number'
                : searchType === 'date'
                    ? 'date'
                    : searchType === 'datetime'
                        ? 'datetime-local'
                        : 'search';

            cell.innerHTML = `
                <div class="dt-col-search-wrap flex items-center gap-1">
                    <button
                        type="button"
                        data-dt-col-op-btn="${idx}"
                        title="${escapeHtml(defaultOp.label)}"
                        aria-label="Search operator for ${escapeHtml(label || 'column')}"
                        class="dt-col-op-btn lazy-control lazy-select-surface inline-flex h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-md px-1.5 font-mono text-[11px] text-muted transition-colors hover:text-primary"
                    >${escapeHtml(defaultOp.symbol)}</button>
                    <input
                        type="${inputType}"
                        ${searchType === 'number' ? 'step="any"' : ''}
                        value="${escapeHtml(currentVal)}"
                        placeholder="${escapeHtml(label ? `Filter ${label}...` : 'Filter...')}"
                        aria-label="${escapeHtml(label ? `Filter ${label}` : 'Filter column')}"
                        data-dt-col-search="${idx}"
                        class="dt-col-search-input lazy-control lazy-input-surface h-7 w-full min-w-20 rounded-md px-2 text-xs text-primary placeholder:text-muted/70 focus:outline-none"
                    >
                </div>`;
        }

        searchRow.appendChild(cell);
    });

    placeColumnSearchRow(tableEl, searchRow, position);

    instance.on('column-visibility.dt', (_e, _settings, colIdx, state) => {
        const cell = searchRow.querySelector(`[data-dt-col-search-cell="${colIdx}"]`);
        if (cell) {
            cell.hidden = !state;
        }
    });
};

const dockCollapseFilterPanels = (tableEl, wrapper) => {
    if (!wrapper) return;
    const panels = findControls(tableEl, '[data-dt-filter-collapse]');
    if (panels.length === 0) return;

    const headerEl = wrapper.querySelector('[data-dt-header]');
    panels.forEach((panel) => {
        if (headerEl) {
            headerEl.after(panel);
        } else {
            wrapper.prepend(panel);
        }
    });
};

const initDataTable = (tableEl) => {
    if (!(tableEl instanceof HTMLTableElement)) return null;
    if (instances.has(tableEl) || DataTable.isDataTable(tableEl)) {
        return instances.get(tableEl) || new DataTable(tableEl);
    }

    const wrapper = tableEl.closest('.lazy-datatable');
    const configAttr = tableEl.getAttribute('data-dt-config');
    const userConfig = configAttr ? JSON.parse(configAttr) : {};

    resetStaleTableMarkup(tableEl, userConfig);
    parseDomColumns(tableEl, userConfig);
    resolveNamedOrder(userConfig);
    prepareExpandableMarkup(tableEl, userConfig);
    prepareSelectableMarkup(tableEl, userConfig);
    applyColumnAlignments(tableEl, userConfig);

    const {
        selectable,
        expandable,
        expandMode,
        columnControl,
        rowKey,
        ...dtUserOptions
    } = userConfig;

    const hasPerColumnControl = Array.isArray(userConfig.columns)
        && userConfig.columns.some((col) => col && (col.control === true || (typeof col.control === 'string' && col.control !== '')));
    const shouldRenderColumnControl = Boolean(columnControl) || hasPerColumnControl;
    const columnControlPosition = columnControl === 'bottom' ? 'bottom' : 'top';

    tableConfigs.set(tableEl, userConfig);
    expandModes.set(tableEl, expandMode === 'single' ? 'single' : 'multi');
    if (!selectionStores.has(tableEl)) {
        selectionStores.set(tableEl, new Set());
    }
    columnControls.set(tableEl, new Map());
    registerClientColumnControlSearch();

    const options = {
        autoWidth: false,
        layout: {
            topStart: null,
            topEnd: null,
            bottomStart: null,
            bottomEnd: null,
        },
        orderCellsTop: Boolean((shouldRenderColumnControl && columnControlPosition !== 'bottom') || dtUserOptions.orderCellsTop),
        processing: Boolean(dtUserOptions.serverSide || dtUserOptions.ajax),
        pageLength: Number(dtUserOptions.pageLength || 10),
        stateSave: Boolean(dtUserOptions.stateSave),
        language: {
            emptyTable: dtUserOptions.emptyText || renderEmptyState(
                'No records yet',
                'Data will appear here once added.',
                EMPTY_STATE_ICON,
            ),
            zeroRecords: dtUserOptions.zeroRecordsText || renderEmptyState(
                'No matching results',
                'No records match your current search or filters.',
                EMPTY_STATE_ICON,
            ),
            ...(dtUserOptions.language || {}),
        },
        ...dtUserOptions,
    };

    if (typeof options.ajax === 'string') {
        const ajaxUrl = options.ajax;
        options.ajax = {
            url: ajaxUrl,
            data: (d) => {
                const customFilters = collectFilters(tableEl);
                if (Object.keys(customFilters).length > 0) {
                    d.filters = customFilters;
                }
                applyColumnControlsToAjax(tableEl, d);
            },
        };
    } else if (options.ajax && typeof options.ajax === 'object') {
        const origData = options.ajax.data;
        options.ajax = {
            ...options.ajax,
            data: (d) => {
                const customFilters = collectFilters(tableEl);
                if (Object.keys(customFilters).length > 0) {
                    d.filters = customFilters;
                }
                applyColumnControlsToAjax(tableEl, d);
                if (typeof origData === 'function') {
                    return origData(d);
                }
                if (origData && typeof origData === 'object') {
                    Object.assign(d, origData);
                }
            },
        };
    }

    const instance = new DataTable(tableEl, options);
    instances.set(tableEl, instance);

    dockCollapseFilterPanels(tableEl, wrapper);
    renderColumnToggleList(tableEl, instance, userConfig);
    if (shouldRenderColumnControl) {
        renderColumnSearchRow(tableEl, instance, userConfig, columnControlPosition, Boolean(columnControl));
    }

    syncSelectionUI(tableEl);
    syncLengthUI(tableEl, instance);
    syncSearchUI(tableEl, instance);
    syncInfoUI(tableEl, instance);
    syncPaginationUI(tableEl, instance);
    updateFilterCount(tableEl);

    instance.on('processing.dt', (_e, _settings, processing) => {
        if (processing) {
            tableEl.setAttribute('data-dt-loading', 'true');
        } else {
            tableEl.removeAttribute('data-dt-loading');
        }
    });

    instance.on('draw.dt', () => {
        syncSelectionUI(tableEl);
        syncLengthUI(tableEl, instance);
        syncSearchUI(tableEl, instance);
        syncInfoUI(tableEl, instance);
        syncPaginationUI(tableEl, instance);

        const tbody = tableEl.querySelector('tbody');
        if (!tbody) return;
        animate(tbody, { opacity: [0.35, 1] }, { duration: 0.22, ease: [0.22, 1, 0.36, 1] });
    });

    (wrapper || tableEl).dispatchEvent(
        new CustomEvent('lazy:datatable:ready', {
            bubbles: true,
            detail: { instance, table: tableEl },
        }),
    );

    return instance;
};

const initAllDataTables = () => {
    document.querySelectorAll('table[data-lazy-datatable]').forEach((tableEl) => {
        initDataTable(tableEl);
    });
};

const destroyAllDataTables = () => {
    closeColOpMenu();
    document.querySelectorAll('table[data-lazy-datatable]').forEach((tableEl) => {
        const wrapper = tableEl.closest('.lazy-datatable') || tableEl;
        DataTableComponent.getInstance(wrapper)?.dispose();
        const configAttr = tableEl.getAttribute('data-dt-config');
        const userConfig = configAttr ? JSON.parse(configAttr) : {};
        const instance = instances.get(tableEl);
        if (instance) {
            instance.destroy(false);
            instances.delete(tableEl);
        } else if (DataTable.isDataTable(tableEl)) {
            new DataTable(tableEl).destroy(false);
        }
        resetStaleTableMarkup(tableEl, userConfig);
    });
};

// Declarative Search
LazyUI.on('input', '[data-dt-search]', (input) => {
    toggleSearchClear(input);
    const { tableEl } = resolveControlTarget(input);
    const instance = tableEl ? instances.get(tableEl) : null;
    if (!instance) return;

    clearTimeout(searchTimers.get(input));
    searchTimers.set(
        input,
        setTimeout(() => instance.search(input.value).draw(), 220),
    );
});

LazyUI.on('click', '[data-dt-search-clear]', (btn) => {
    const input = btn.closest('.lazy-dt-search')?.querySelector('[data-dt-search]');
    if (!(input instanceof HTMLInputElement)) return;

    clearTimeout(searchTimers.get(input));
    input.value = '';
    toggleSearchClear(input);
    input.focus();

    const { tableEl } = resolveControlTarget(input);
    const instance = tableEl ? instances.get(tableEl) : null;
    instance?.search('').draw();
});

LazyUI.on('keydown', '[data-dt-search]', (input, event) => {
    if (event.key !== 'Escape' || input.value === '') return;
    const { tableEl } = resolveControlTarget(input);
    const instance = tableEl ? instances.get(tableEl) : null;
    if (!instance) return;

    clearTimeout(searchTimers.get(input));
    input.value = '';
    toggleSearchClear(input);
    instance.search('').draw();
});

// Declarative Page Length
LazyUI.on('change', '[data-dt-length]', (select) => {
    const { tableEl } = resolveControlTarget(select);
    const instance = tableEl ? instances.get(tableEl) : null;
    const nextLen = Number(select.value);
    if (!instance || Number.isNaN(nextLen)) return;

    instance.page.len(nextLen).draw();
});

// Declarative Pagination
LazyUI.on('click', '[data-dt-pagination] [data-dt-page]', (btn) => {
    if (btn.disabled || btn.classList.contains('disabled')) return;
    const nav = btn.closest('[data-dt-pagination]');
    const { tableEl } = resolveControlTarget(nav);
    const instance = tableEl ? instances.get(tableEl) : null;
    if (!instance) return;

    const target = btn.getAttribute('data-dt-page');
    if (target === 'previous' || target === 'next' || target === 'first' || target === 'last') {
        instance.page(target).draw('page');
    } else {
        const pageNum = Number(target);
        if (!Number.isNaN(pageNum)) {
            instance.page(pageNum).draw('page');
        }
    }
});

// Expandable Rows
LazyUI.on('click', '.lazy-datatable [data-dt-expand-toggle]', (btn) => {
    const wrapper = btn.closest('.lazy-datatable');
    const tableEl = wrapper?.querySelector('table[data-lazy-datatable]');
    const tr = btn.closest('tr');
    const instance = tableEl ? instances.get(tableEl) : null;
    if (!tableEl || !tr || !instance) return;

    const row = instance.row(tr);
    if (!row) return;

    if (row.child.isShown()) {
        closeChildRow(wrapper, tableEl, row, tr, btn);
        return;
    }

    if (expandModes.get(tableEl) === 'single') {
        tableEl.querySelectorAll('tbody tr.dt-row-expanded').forEach((otherTr) => {
            if (otherTr === tr) return;
            const otherRow = instance.row(otherTr);
            const otherBtn = otherTr.querySelector('[data-dt-expand-toggle]');
            if (otherRow?.child.isShown()) {
                closeChildRow(wrapper, tableEl, otherRow, otherTr, otherBtn);
            }
        });
    }

    openChildRow(wrapper, tableEl, row, tr, btn);
});

// ColumnControl Operator & Search
LazyUI.on('click', '.lazy-datatable [data-dt-col-op-btn]', (btn, event) => {
    event.stopPropagation();
    const tableEl = btn.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    const instance = tableEl ? instances.get(tableEl) : null;
    const colIdx = Number(btn.getAttribute('data-dt-col-op-btn'));
    const store = tableEl ? columnControls.get(tableEl) : null;
    const rule = store?.get(colIdx);
    if (!tableEl || !instance || !rule) return;

    if (activeColOpMenu?.dataset.colIdx === String(colIdx) && activeColOpMenu._triggerBtn === btn) {
        closeColOpMenu();
        return;
    }

    closeColOpMenu();
    const ops = SEARCH_OPERATORS[rule.type] || SEARCH_OPERATORS.string;

    const menu = document.createElement('div');
    menu.className = 'lazy-surface fixed z-70 w-44 rounded-xl bg-card p-1 text-primary shadow-lg';
    menu.dataset.colIdx = String(colIdx);
    menu._triggerBtn = btn;
    menu.innerHTML = ops
        .map(
            (op) => `
            <button
                type="button"
                data-dt-col-op-option="${op.value}"
                class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                    op.value === rule.operator
                        ? 'bg-elevated font-medium text-primary'
                        : 'text-secondary hover:bg-elevated/70 hover:text-primary'
                }"
            >
                <span class="inline-flex w-5 shrink-0 justify-center font-mono text-[11px] text-muted">${escapeHtml(op.symbol)}</span>
                <span class="truncate">${escapeHtml(op.label)}</span>
            </button>`,
        )
        .join('');

    const host = btn.closest('dialog[open]') || document.body;
    host.appendChild(menu);
    activeColOpMenu = menu;
    LazyUI.floating?.promote(menu, { onClose: () => closeColOpMenu() });
    menu.style.left = '0px';
    menu.style.top = '0px';

    const rect = btn.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuRect.width - 8));
    const top = rect.bottom + menuRect.height + 8 <= window.innerHeight
        ? rect.bottom + 4
        : Math.max(8, rect.top - menuRect.height - 4);
    menu.style.left = `${left - menuRect.left}px`;
    menu.style.top = `${top - menuRect.top}px`;

    menu.addEventListener('click', (e) => {
        const optBtn = e.target instanceof Element ? e.target.closest('[data-dt-col-op-option]') : null;
        if (!optBtn) return;

        const nextOpValue = optBtn.getAttribute('data-dt-col-op-option');
        const nextOp = ops.find((o) => o.value === nextOpValue);
        if (!nextOp) return;

        rule.operator = nextOp.value;
        btn.textContent = nextOp.symbol;
        btn.title = nextOp.label;

        const input = btn.closest('.dt-col-search-wrap')?.querySelector('[data-dt-col-search]');
        if (input instanceof HTMLInputElement) {
            input.disabled = Boolean(nextOp.noValue);
            input.classList.toggle('opacity-45', Boolean(nextOp.noValue));
            if (nextOp.noValue) {
                input.value = '';
                rule.value = '';
            }
        }

        closeColOpMenu();
        instance.draw();
    });
});

document.addEventListener('click', (e) => {
    if (!activeColOpMenu) return;
    if (e.target instanceof Node && (activeColOpMenu.contains(e.target) || activeColOpMenu._triggerBtn?.contains(e.target))) {
        return;
    }
    closeColOpMenu();
});

LazyUI.on('input', '.lazy-datatable [data-dt-col-search]', (input) => {
    const tableEl = input.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    const instance = tableEl ? instances.get(tableEl) : null;
    const colIdx = Number(input.getAttribute('data-dt-col-search'));
    const rule = tableEl ? columnControls.get(tableEl)?.get(colIdx) : null;
    if (!instance || Number.isNaN(colIdx) || !rule) return;

    rule.value = input.value;
    clearTimeout(colSearchTimers.get(input));
    colSearchTimers.set(
        input,
        setTimeout(() => instance.draw(), 250),
    );
});

LazyUI.on('keydown', '.lazy-datatable [data-dt-col-search]', (input, event) => {
    if (event.key !== 'Escape' || input.value === '') return;
    const tableEl = input.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    const instance = tableEl ? instances.get(tableEl) : null;
    const colIdx = Number(input.getAttribute('data-dt-col-search'));
    const rule = tableEl ? columnControls.get(tableEl)?.get(colIdx) : null;
    if (!instance || Number.isNaN(colIdx) || !rule) return;

    clearTimeout(colSearchTimers.get(input));
    input.value = '';
    rule.value = '';
    instance.draw();
});

// Column Toggle (inside or external via data-dt-for)
LazyUI.on('change', '[data-dt-col-toggle]', (checkbox) => {
    const { tableEl } = resolveControlTarget(checkbox);
    const instance = tableEl ? instances.get(tableEl) : null;
    const colIdx = Number(checkbox.getAttribute('data-dt-col-toggle'));
    if (!instance || Number.isNaN(colIdx)) return;

    instance.column(colIdx).visible(checkbox.checked);
});

// Selection
LazyUI.on('change', '.lazy-datatable [data-dt-select-all]', (checkbox) => {
    const tableEl = checkbox.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    const selected = tableEl ? selectionStores.get(tableEl) : null;
    if (!tableEl || !selected) return;

    tableEl.querySelectorAll('tbody [data-dt-select-row]').forEach((cb) => {
        const id = cb.getAttribute('data-dt-select-row');
        if (!id) return;
        if (checkbox.checked) selected.add(id);
        else selected.delete(id);
    });

    syncSelectionUI(tableEl);
});

LazyUI.on('change', '.lazy-datatable [data-dt-select-row]', (checkbox) => {
    const tableEl = checkbox.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    const selected = tableEl ? selectionStores.get(tableEl) : null;
    const id = checkbox.getAttribute('data-dt-select-row');
    if (!tableEl || !selected || !id) return;

    if (checkbox.checked) selected.add(id);
    else selected.delete(id);

    syncSelectionUI(tableEl);
});

LazyUI.on('click', '.lazy-datatable [data-dt-clear-selection]', (btn) => {
    const tableEl = btn.closest('.lazy-datatable')?.querySelector('table[data-lazy-datatable]');
    if (!tableEl) return;
    LazyDataTable.get(tableEl)?.clearSelection();
});

// Unified Declarative Delete: single ({row.id}) and bulk ({bulk.ids})
const performDeclarativeDelete = async (tableEl, url, ids, title, clearSelection = false) => {
    if (!tableEl || !url || !Array.isArray(ids) || ids.length === 0) return;

    if (window.LazyAlert?.danger) {
        const ok = await window.LazyAlert.danger({
            title,
            description: 'This action cannot be undone.',
        });
        if (!ok) return;
    }

    const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
    const res = await fetch(url, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
        },
        body: JSON.stringify({ ids }),
    });

    if (res.ok) {
        if (clearSelection) {
            LazyDataTable.get(tableEl)?.clearSelection();
        }
        LazyDataTable.get(tableEl)?.reload(false);
        const payload = await res.json().catch(() => null);
        window.LazyToast?.success(payload?.message || `${ids.length} record(s) deleted.`);
    } else {
        window.LazyToast?.error('Failed to delete record(s).');
    }
};

LazyUI.on('click', '[data-dt-delete]', (btn) => {
    const { tableEl } = resolveControlTarget(btn);
    const url = btn.getAttribute('data-dt-url');
    if (!tableEl || !url) return;

    const rawTarget = (btn.getAttribute('data-dt-delete') || '').trim();
    const isBulk = rawTarget === '' || rawTarget === '{bulk.ids}';

    if (isBulk) {
        const ids = Array.from(selectionStores.get(tableEl) || []);
        if (ids.length === 0) return;
        const confirmTemplate = btn.getAttribute('data-dt-confirm') || 'Delete {bulk.count} selected record(s)?';
        const title = confirmTemplate.replace(/\{bulk\.count\}/g, String(ids.length));
        performDeclarativeDelete(tableEl, url, ids, title, true);
        return;
    }

    const title = btn.getAttribute('data-dt-confirm') || 'Delete this record?';
    performDeclarativeDelete(tableEl, url, [rawTarget], title, false);
});

// Custom Bulk Action Handler (JS escape hatch)
LazyUI.on('click', '[data-dt-bulk-action]', (btn) => {
    const { tableEl, wrapper } = resolveControlTarget(btn);
    const selected = tableEl ? selectionStores.get(tableEl) : null;
    const action = btn.getAttribute('data-dt-bulk-action');
    if (!tableEl || !selected || !action) return;

    const ids = Array.from(selected);
    const dt = instances.get(tableEl) || null;

    (wrapper || tableEl).dispatchEvent(
        new CustomEvent('lazy:datatable:bulk', {
            bubbles: true,
            detail: { action, ids, instance: dt, table: tableEl },
        }),
    );

    const registered = tableEl.id ? bulkHandlers.get(tableEl.id) : null;
    if (!registered) return;

    const ctx = {
        action,
        ids,
        dt,
        instance: dt,
        table: tableEl,
        clearSelection: () => LazyDataTable.get(tableEl)?.clearSelection(),
        reload: (resetPaging = false) => LazyDataTable.get(tableEl)?.reload(resetPaging),
    };

    if (typeof registered === 'function') {
        registered(action, ids, ctx);
    } else if (typeof registered === 'object' && typeof registered[action] === 'function') {
        registered[action](ids, ctx);
    }
});

// Declarative Filters (inside or external via data-dt-for)
const reloadFilteredTable = (el) => {
    const { tableEl } = resolveControlTarget(el);
    if (!tableEl) return;
    updateFilterCount(tableEl);
    const instance = instances.get(tableEl);
    if (instance?.ajax) {
        instance.ajax.reload(null, true);
    }
};

LazyUI.on('change', 'form[data-dt-filters]', (form) => {
    reloadFilteredTable(form);
});

LazyUI.on('input', 'form[data-dt-filters] input', (el) => {
    if (el.type === 'date' || el.type === 'checkbox' || el.type === 'hidden') return;
    clearTimeout(filterTimers.get(el));
    filterTimers.set(
        el,
        setTimeout(() => reloadFilteredTable(el), 260),
    );
});

LazyUI.on('click', '[data-dt-filter-toggle]', (btn) => {
    const { tableEl } = resolveControlTarget(btn);
    if (!tableEl) return;
    const panel = findControls(tableEl, '[data-dt-filter-collapse]')[0];
    if (!panel) return;

    const inner = panel.firstElementChild;
    const isOpen = panel.dataset.dtState === 'open' || (!panel.hidden && panel.dataset.dtState !== 'closing');

    if (!isOpen) {
        panel.dataset.dtState = 'open';
        btn.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        panel.style.height = 'auto';
        const targetHeight = panel.scrollHeight;
        panel.style.height = '0px';
        panel.style.opacity = '0';

        animate(
            panel,
            { height: ['0px', `${targetHeight}px`], opacity: [0, 1] },
            { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
        ).finished.then(() => {
            if (panel.dataset.dtState === 'open') {
                panel.style.height = 'auto';
            }
        });

        if (inner) {
            animate(inner, { y: [-6, 0] }, { type: spring, stiffness: 420, damping: 32 });
        }
    } else {
        panel.dataset.dtState = 'closing';
        btn.setAttribute('aria-expanded', 'false');
        const currentHeight = panel.offsetHeight;
        if (currentHeight === 0) {
            panel.hidden = true;
            panel.dataset.dtState = 'closed';
            return;
        }

        animate(
            panel,
            { height: [`${currentHeight}px`, '0px'], opacity: [1, 0] },
            { duration: 0.18, ease: [0.4, 0, 1, 1] },
        ).finished.then(() => {
            if (panel.dataset.dtState === 'closing') {
                panel.hidden = true;
                panel.style.height = '';
                panel.style.opacity = '';
                panel.dataset.dtState = 'closed';
            }
        });
    }
});

LazyUI.on('click', '[data-dt-filter-reset]', (btn) => {
    const { tableEl } = resolveControlTarget(btn);
    if (!tableEl) return;
    findControls(tableEl, 'form[data-dt-filters]').forEach((form) => {
        if (!(form instanceof HTMLFormElement)) return;
        form.reset();
        form.querySelectorAll('[data-lazy-datepicker-clear]').forEach((clearBtn) => clearBtn.click());
        form.querySelectorAll('input[type="hidden"]').forEach((input) => {
            input.value = '';
        });
    });

    reloadFilteredTable(btn);
});

class DataTableComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.datatable';
    static EVENT_PREFIX = 'lazy:datatable:';

    constructor(element) {
        super(element);
        this.tableEl = element.matches('table[data-lazy-datatable]')
            ? element
            : element.querySelector('table[data-lazy-datatable]');
        this.tableId = this.tableEl?.id || element.id || '';
    }

    get dt() {
        return this.tableEl ? instances.get(this.tableEl) || null : null;
    }

    reload(resetPaging = false) {
        this.dt?.ajax?.reload(null, resetPaging);
    }

    getSelectedIds() {
        return this.tableEl && selectionStores.has(this.tableEl) ? Array.from(selectionStores.get(this.tableEl)) : [];
    }

    clearSelection() {
        if (this.tableEl && selectionStores.has(this.tableEl)) {
            selectionStores.get(this.tableEl).clear();
            syncSelectionUI(this.tableEl);
        }
    }

    onExpand(renderer) {
        if (this.tableId && typeof renderer === 'function') {
            expandRenderers.set(this.tableId, renderer);
        }
        return this;
    }

    onBulk(handlerOrMap) {
        if (this.tableId && (typeof handlerOrMap === 'function' || (handlerOrMap && typeof handlerOrMap === 'object'))) {
            bulkHandlers.set(this.tableId, handlerOrMap);
        }
        return this;
    }

    render(mapOrCol, fn) {
        if (!this.tableId) return this;
        const current = columnRenderers.get(this.tableId) || {};
        if (mapOrCol && typeof mapOrCol === 'object') {
            Object.assign(current, mapOrCol);
        } else if (typeof mapOrCol === 'string' && typeof fn === 'function') {
            current[mapOrCol] = fn;
        }
        columnRenderers.set(this.tableId, current);
        return this;
    }

    setExpandMode(mode) {
        if (this.tableEl) {
            expandModes.set(this.tableEl, mode === 'single' ? 'single' : 'multi');
        }
        return this;
    }

    setColumnControlPosition(position) {
        const searchRow = this.tableEl?.querySelector('tr.dt-col-search-row');
        if (this.tableEl && searchRow) {
            placeColumnSearchRow(this.tableEl, searchRow, position === 'bottom' ? 'bottom' : 'top');
        }
        return this;
    }
}

function resolveDataTable(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const tableEl = el.matches?.('table[data-lazy-datatable]')
        ? el
        : el.querySelector?.('table[data-lazy-datatable]') ?? el.closest?.('table[data-lazy-datatable]');
    if (!tableEl) return null;
    const root = tableEl.closest('.lazy-datatable') || tableEl;
    return DataTableComponent.getOrCreateInstance(root);
}

const LazyDataTable = {
    get: resolveDataTable,
    init: initAllDataTables,
};

window.LazyDataTable = LazyDataTable;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllDataTables, { once: true });
} else {
    initAllDataTables();
}

document.addEventListener('livewire:navigated', initAllDataTables);
LazyUI.onNavigate(destroyAllDataTables);

export default LazyDataTable;
