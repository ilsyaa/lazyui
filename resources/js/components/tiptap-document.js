import { Editor, Node } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeDocs = new Set();

function isSafeUrl(url, allowMailto = true) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) return true;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return true;
        return allowMailto && parsed.protocol === 'mailto:';
    } catch {
        return false;
    }
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function stripUploadPlaceholders(html) {
    if (!html) return '';
    return html.replace(/<div[^>]*data-doc-image-upload[^>]*>.*?<\/div>/gis, '').trim();
}

const PageBreakNode = Node.create({
    name: 'pageBreak',
    group: 'block',
    atom: true,
    selectable: true,

    parseHTML() {
        return [{ tag: 'hr[data-page-break]' }];
    },

    renderHTML() {
        return ['hr', { 'data-page-break': 'true', class: 'lazy-doc-page-break' }];
    },
});

function createDocImageUploadNode(cfg) {
    const mode = cfg.imageMode || (cfg.uploadUrl ? 'both' : 'url');
    const allowUpload = mode === 'upload' || mode === 'both';
    const allowUrl = mode === 'url' || mode === 'both';
    const maxSizeMb = Number(cfg.maxImageSize) || 5;
    const uploadUrl = cfg.uploadUrl || null;
    const uploadField = cfg.uploadField || 'image';

    return Node.create({
        name: 'docImageUpload',
        group: 'block',
        atom: true,
        selectable: true,

        parseHTML() {
            return [{ tag: 'div[data-doc-image-upload]' }];
        },

        renderHTML() {
            return ['div', { 'data-doc-image-upload': '' }];
        },

        addNodeView() {
            return ({ editor, getPos }) => {
                const dom = document.createElement('div');
                dom.className = 'lazy-doc-upload-card';
                dom.setAttribute('data-doc-image-upload', '');
                dom.contentEditable = 'false';

                const replaceWithImage = (src, alt = '') => {
                    const pos = typeof getPos === 'function' ? getPos() : null;
                    if (pos === null || pos === undefined) return;
                    editor
                        .chain()
                        .focus()
                        .deleteRange({ from: pos, to: pos + 1 })
                        .insertContentAt(pos, { type: 'image', attrs: { src, alt } })
                        .run();
                };

                const removeSelf = () => {
                    const pos = typeof getPos === 'function' ? getPos() : null;
                    if (pos === null || pos === undefined) return;
                    editor.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
                };

                const closeBtn = document.createElement('button');
                closeBtn.type = 'button';
                closeBtn.className = 'lazy-doc-upload-close';
                closeBtn.innerHTML = '×';
                closeBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    removeSelf();
                });
                dom.appendChild(closeBtn);

                const statusEl = document.createElement('p');
                statusEl.className = 'lazy-doc-upload-status';
                statusEl.hidden = true;
                const showStatus = (msg, isError = false) => {
                    statusEl.textContent = msg;
                    statusEl.dataset.error = isError ? 'true' : 'false';
                    statusEl.hidden = !msg;
                };

                if (allowUpload && uploadUrl) {
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = 'image/*';
                    fileInput.hidden = true;

                    const zone = document.createElement('div');
                    zone.className = 'lazy-doc-dropzone';
                    zone.innerHTML = `<p class="text-xs font-medium"><span class="underline">Click to upload</span> or drag &amp; drop image</p><p class="text-[11px] opacity-65">PNG, JPG, GIF, WEBP up to ${maxSizeMb}MB</p>`;
                    zone.appendChild(fileInput);

                    const uploadFile = (file) => {
                        if (!file || !file.type.startsWith('image/')) {
                            showStatus('Only image files are allowed.', true);
                            return;
                        }
                        if (file.size > maxSizeMb * 1024 * 1024) {
                            showStatus(`File exceeds ${maxSizeMb}MB limit.`, true);
                            return;
                        }

                        showStatus(`Uploading ${file.name}...`);
                        const fd = new FormData();
                        fd.append(uploadField, file);

                        const xhr = new XMLHttpRequest();
                        xhr.open('POST', uploadUrl, true);
                        xhr.withCredentials = true;
                        xhr.setRequestHeader('Accept', 'application/json');
                        const csrf = getCsrfToken();
                        if (csrf) xhr.setRequestHeader('X-CSRF-TOKEN', csrf);

                        xhr.upload.addEventListener('progress', (ev) => {
                            if (ev.lengthComputable) {
                                showStatus(`Uploading ${file.name} (${Math.round((ev.loaded / ev.total) * 100)}%)...`);
                            }
                        });

                        xhr.addEventListener('load', () => {
                            try {
                                const data = JSON.parse(xhr.responseText || '{}');
                                const url = data?.url || data?.src || '';
                                if (xhr.status >= 200 && xhr.status < 300 && isSafeUrl(url, false)) {
                                    replaceWithImage(url, file.name);
                                } else {
                                    showStatus(data?.message || `Upload failed (${xhr.status})`, true);
                                }
                            } catch {
                                showStatus('Upload failed.', true);
                            }
                        });
                        xhr.addEventListener('error', () => showStatus('Network error during upload.', true));
                        xhr.send(fd);
                    };

                    zone.addEventListener('click', () => fileInput.click());
                    fileInput.addEventListener('change', () => uploadFile(fileInput.files?.[0]));
                    zone.addEventListener('dragover', (e) => e.preventDefault());
                    zone.addEventListener('drop', (e) => {
                        e.preventDefault();
                        uploadFile(e.dataTransfer?.files?.[0]);
                    });
                    dom.appendChild(zone);
                }

                if (allowUrl) {
                    const row = document.createElement('div');
                    row.className = 'lazy-doc-upload-url-row';

                    const input = document.createElement('input');
                    input.type = 'url';
                    input.placeholder = 'Paste image URL (https://...)';
                    input.className = 'lazy-doc-upload-input';

                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.textContent = 'Insert';
                    btn.className = 'lazy-doc-upload-submit';

                    const submit = () => {
                        const raw = input.value.trim();
                        if (!isSafeUrl(raw, false)) {
                            showStatus('Enter a valid https:// or /path image URL.', true);
                            return;
                        }
                        replaceWithImage(raw);
                    };

                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        submit();
                    });
                    input.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            submit();
                        } else if (e.key === 'Escape') {
                            e.preventDefault();
                            removeSelf();
                        }
                    });

                    row.append(input, btn);
                    dom.appendChild(row);
                }

                dom.appendChild(statusEl);
                return { dom, stopEvent: () => true, ignoreMutation: () => true };
            };
        },
    });
}

/**
 * Convert editor HTML DOM into a real .docx file using the open-source `docx` library (lazy loaded).
 */
async function exportHtmlToDocx(html, state, filename) {
    const docx = await import('docx');
    const {
        AlignmentType,
        BorderStyle,
        Document,
        Footer,
        Header,
        HeadingLevel,
        Packer,
        PageBreak,
        Paragraph,
        Table: DocxTable,
        TableCell: DocxTableCell,
        TableRow: DocxTableRow,
        TextRun,
        WidthType,
        convertMillimetersToTwip,
    } = docx;

    const parser = new DOMParser();
    const parsed = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    const root = parsed.body.firstElementChild;

    const alignMap = {
        left: AlignmentType.LEFT,
        center: AlignmentType.CENTER,
        right: AlignmentType.RIGHT,
        justify: AlignmentType.JUSTIFIED,
    };

    const parseColorHex = (color) => {
        if (!color) return undefined;
        const hex = color.match(/^#([0-9a-f]{6})$/i);
        if (hex) return hex[1].toUpperCase();
        const rgb = color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i);
        if (rgb) {
            return [rgb[1], rgb[2], rgb[3]]
                .map((n) => Number(n).toString(16).padStart(2, '0'))
                .join('')
                .toUpperCase();
        }
        return undefined;
    };

    const extractRuns = (node, style = {}) => {
        const runs = [];
        node.childNodes.forEach((child) => {
            if (child.nodeType === 3) {
                const text = child.textContent || '';
                if (text) {
                    runs.push(
                        new TextRun({
                            text,
                            bold: Boolean(style.bold),
                            italics: Boolean(style.italics),
                            strike: Boolean(style.strike),
                            underline: style.underline ? {} : undefined,
                            color: style.color,
                            size: style.size,
                            font: style.font,
                        })
                    );
                }
            } else if (child.nodeType === 1) {
                const tag = child.tagName.toLowerCase();
                if (tag === 'br') {
                    runs.push(new TextRun({ break: 1 }));
                    return;
                }
                const next = { ...style };
                if (tag === 'strong' || tag === 'b') next.bold = true;
                if (tag === 'em' || tag === 'i') next.italics = true;
                if (tag === 's' || tag === 'del') next.strike = true;
                if (tag === 'u') next.underline = true;
                if (tag === 'code') next.font = 'Courier New';
                if (child.style?.color) next.color = parseColorHex(child.style.color) || next.color;
                if (child.style?.fontFamily) next.font = child.style.fontFamily.split(',')[0].replace(/["']/g, '').trim();
                if (child.style?.fontSize) {
                    const px = parseFloat(child.style.fontSize);
                    if (Number.isFinite(px)) next.size = Math.round(px * 1.5); // px -> half-points
                }
                runs.push(...extractRuns(child, next));
            }
        });
        return runs;
    };

    const headingMap = {
        h1: HeadingLevel.HEADING_1,
        h2: HeadingLevel.HEADING_2,
        h3: HeadingLevel.HEADING_3,
        h4: HeadingLevel.HEADING_4,
    };

    const children = [];
    const walkBlock = (el) => {
        const tag = el.tagName?.toLowerCase();
        if (!tag) return;

        const alignment = alignMap[el.style?.textAlign?.toLowerCase()] || undefined;

        if (headingMap[tag]) {
            children.push(
                new Paragraph({
                    heading: headingMap[tag],
                    alignment,
                    spacing: { before: 220, after: 120 },
                    children: extractRuns(el),
                })
            );
        } else if (tag === 'p') {
            children.push(
                new Paragraph({
                    alignment,
                    spacing: { after: 140 },
                    children: extractRuns(el),
                })
            );
        } else if (tag === 'blockquote') {
            children.push(
                new Paragraph({
                    indent: { left: 480 },
                    border: { left: { color: '999999', space: 8, style: BorderStyle.SINGLE, size: 12 } },
                    spacing: { before: 120, after: 140 },
                    children: extractRuns(el, { color: '52525B' }),
                })
            );
        } else if (tag === 'ul' || tag === 'ol') {
            const isOrdered = tag === 'ol';
            Array.from(el.children).forEach((li, idx) => {
                const prefix = isOrdered ? `${idx + 1}. ` : '• ';
                children.push(
                    new Paragraph({
                        indent: { left: 360 },
                        spacing: { after: 80 },
                        children: [new TextRun({ text: prefix }), ...extractRuns(li)],
                    })
                );
            });
        } else if (tag === 'pre') {
            children.push(
                new Paragraph({
                    spacing: { before: 120, after: 140 },
                    children: [new TextRun({ text: el.textContent || '', font: 'Courier New', size: 20 })],
                })
            );
        } else if (tag === 'hr') {
            children.push(
                new Paragraph({
                    children: [new PageBreak()],
                })
            );
        } else if (tag === 'table') {
            const rows = Array.from(el.querySelectorAll('tr')).map(
                (tr) =>
                    new DocxTableRow({
                        children: Array.from(tr.children).map((cell) => {
                            const isHeader = cell.tagName.toLowerCase() === 'th';
                            return new DocxTableCell({
                                shading: isHeader ? { fill: 'F4F4F5' } : undefined,
                                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                                children: [
                                    new Paragraph({
                                        children: extractRuns(cell, isHeader ? { bold: true } : {}),
                                    }),
                                ],
                            });
                        }),
                    })
            );
            if (rows.length) {
                children.push(
                    new DocxTable({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows,
                    })
                );
                children.push(new Paragraph({ text: '' }));
            }
        }
    };

    Array.from(root?.children || []).forEach(walkBlock);
    if (!children.length) {
        children.push(new Paragraph({ text: '' }));
    }

    const fmt = state.formats?.[state.pageFormat] || { widthCm: 21.0, heightCm: 29.7 };
    const isLandscape = state.orientation === 'landscape';
    const wMm = (isLandscape ? fmt.heightCm : fmt.widthCm) * 10;
    const hMm = (isLandscape ? fmt.widthCm : fmt.heightCm) * 10;

    const headerText = [state.headerLeft, state.headerRight].filter(Boolean).join('   —   ');
    const footerText = [state.footerLeft, state.footerCenter, state.footerRight].filter(Boolean).join('   |   ');

    const doc = new Document({
        sections: [
            {
                properties: {
                    page: {
                        size: {
                            width: convertMillimetersToTwip(wMm),
                            height: convertMillimetersToTwip(hMm),
                        },
                        margin: {
                            top: convertMillimetersToTwip((state.margins.top || 2.54) * 10),
                            right: convertMillimetersToTwip((state.margins.right || 2.54) * 10),
                            bottom: convertMillimetersToTwip((state.margins.bottom || 2.54) * 10),
                            left: convertMillimetersToTwip((state.margins.left || 2.54) * 10),
                        },
                    },
                },
                headers: headerText
                    ? {
                        default: new Header({
                            children: [
                                new Paragraph({
                                    children: [new TextRun({ text: headerText, color: '71717A', size: 18 })],
                                }),
                            ],
                        }),
                    }
                    : undefined,
                footers: footerText
                    ? {
                        default: new Footer({
                            children: [
                                new Paragraph({
                                    alignment: AlignmentType.CENTER,
                                    children: [new TextRun({ text: footerText, color: '71717A', size: 18 })],
                                }),
                            ],
                        }),
                    }
                    : undefined,
                children,
            },
        ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(filename || 'document').replace(/\.docx$/i, '')}.docx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

class TiptapDocumentComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.tiptap-doc';
    static EVENT_PREFIX = 'lazy-tiptap-doc-';

    constructor(element) {
        super(element);
        this.contentEl = element.querySelector('[data-doc-content]');
        this.inputEl = element.querySelector('[data-lazy-doc-input]');
        this.workspaceEl = element.querySelector('[data-doc-workspace]');
        this.tableBarEl = element.querySelector('[data-doc-table-bar]');
        this.config = this.parseConfig();
        this.initialHtml = this.inputEl?.value || '';
        this.state = {
            zoom: 100,
            pageFormat: this.config.pageFormat || 'A4',
            orientation: this.config.orientation || 'portrait',
            unit: this.config.unit || 'cm',
            margins: { ...(this.config.margins || { top: 2.54, right: 2.54, bottom: 2.54, left: 2.54 }) },
            marginLocked: true,
            paperColor: this.config.paperColor || '#ffffff',
            headerLeft: this.config.headerLeft || '',
            headerRight: this.config.headerRight || '',
            footerLeft: this.config.footerLeft || '',
            footerCenter: this.config.footerCenter || '',
            footerRight: this.config.footerRight || '',
            headerDistance: Number(this.config.headerDistance) || 1.25,
            footerDistance: Number(this.config.footerDistance) || 1.25,
            differentFirstPage: Boolean(this.config.differentFirstPage),
            differentOddEven: Boolean(this.config.differentOddEven),
            editRegion: null, // null | 'header' | 'footer'
            lastHfSlot: null,
            formats: this.config.formats || {},
        };
        this.editor = null;
        this.openOverlay = null;
        this.overlayAnims = new Map();
        this.repositionBound = () => this.repositionOpenOverlay();

        if (this.contentEl && this.inputEl) {
            this.mount();
        }
    }

    parseConfig() {
        try {
            return JSON.parse(this.element.dataset.docConfig || '{}');
        } catch {
            return {};
        }
    }

    mount() {
        this.destroy();
        this.contentEl.innerHTML = '';

        this.editor = new Editor({
            element: this.contentEl,
            extensions: [
                StarterKit.configure({
                    heading: { levels: [1, 2, 3, 4] },
                    link: {
                        openOnClick: false,
                        autolink: true,
                        HTMLAttributes: { rel: 'noopener noreferrer' },
                    },
                }),
                Placeholder.configure({
                    placeholder: this.config.placeholder || 'Start writing your document...',
                }),
                TextStyle,
                Color,
                FontFamily,
                FontSize,
                Highlight.configure({ multicolor: true }),
                TextAlign.configure({ types: ['paragraph', 'heading', 'image'] }),
                TaskList,
                TaskItem.configure({ nested: true }),
                Image.configure({ allowBase64: true }),
                Table.configure({ resizable: false }),
                TableRow,
                TableHeader,
                TableCell,
                PageBreakNode,
                createDocImageUploadNode(this.config),
            ],
            content: this.initialHtml,
            editable: this.config.editable !== false,
            onUpdate: ({ editor }) => {
                if (editor.isDestroyed) return;
                const html = editor.isEmpty ? '' : stripUploadPlaceholders(editor.getHTML());
                if (this.inputEl.value !== html) {
                    this.inputEl.value = html;
                    this.inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                    this.inputEl.dispatchEvent(new Event('change', { bubbles: true }));
                    this.emit('lazy-tiptap-doc-change', { id: this.element.id, html, text: editor.getText() });
                }
                this.syncUI();
                this.syncPreview();
            },
            onSelectionUpdate: () => {
                if (this.editor?.isDestroyed) return;
                this.syncUI();
            },
        });

        this.applyPageLayout();
        this.syncUI();
        this.syncPreview();
        activeDocs.add(this);
    }

    syncPreview() {
        const previewBody = this.element.querySelector('[data-doc-preview-body]');
        if (!previewBody || !this.editor) return;
        previewBody.innerHTML = stripUploadPlaceholders(this.editor.getHTML());
    }

    syncUI() {
        if (!this.editor) return;

        // Toolbar command active states
        this.element.querySelectorAll('[data-doc-cmd]').forEach((btn) => {
            const cmd = btn.getAttribute('data-doc-cmd');
            let active = false;
            if (cmd === 'paragraph') active = this.editor.isActive('paragraph');
            else if (cmd?.startsWith('heading:')) active = this.editor.isActive('heading', { level: Number(cmd.split(':')[1]) });
            else if (cmd?.startsWith('align:')) active = this.editor.isActive({ textAlign: cmd.split(':')[1] });
            else if (cmd === 'fullscreen') active = this.element.getAttribute('data-fullscreen') === 'true';
            else if (cmd && !['image', 'pageBreak'].includes(cmd)) active = this.editor.isActive(cmd);

            btn.setAttribute('data-active', active ? 'true' : 'false');
        });

        // Heading label
        const headingLabel = this.element.querySelector('[data-doc-heading-label]');
        if (headingLabel) {
            let label = 'Text';
            for (const level of [1, 2, 3, 4]) {
                if (this.editor.isActive('heading', { level })) {
                    label = `Heading ${level}`;
                    break;
                }
            }
            headingLabel.textContent = label;
        }

        // Font family & size labels
        const attrs = this.editor.getAttributes('textStyle') || {};
        const fontLabel = this.element.querySelector('[data-doc-font-label]');
        if (fontLabel) {
            const rawFont = attrs.fontFamily ? attrs.fontFamily.split(',')[0].replace(/["']/g, '').trim() : 'Default';
            fontLabel.textContent = rawFont || 'Default';
        }
        const sizeLabel = this.element.querySelector('[data-doc-size-label]');
        if (sizeLabel) {
            const rawSize = attrs.fontSize ? String(attrs.fontSize).replace(/px$/i, '') : '16';
            sizeLabel.textContent = rawSize;
        }
        const colorBar = this.element.querySelector('[data-doc-color-bar]');
        if (colorBar) {
            colorBar.style.backgroundColor = attrs.color || 'currentColor';
        }

        // Link & Table active indicators
        const linkTrigger = this.element.querySelector('[data-doc-dropdown-trigger="link"]');
        linkTrigger?.setAttribute('data-active', this.editor.isActive('link') ? 'true' : 'false');

        const tableTrigger = this.element.querySelector('[data-doc-dropdown-trigger="table"]');
        tableTrigger?.setAttribute('data-active', this.editor.isActive('table') ? 'true' : 'false');

        if (this.tableBarEl) {
            this.tableBarEl.hidden = !this.editor.isActive('table');
        }
    }

    applyPageLayout() {
        if (!this.workspaceEl) return;

        const fmt = this.state.formats[this.state.pageFormat] || { widthCm: 21.0, heightCm: 29.7 };
        const isLandscape = this.state.orientation === 'landscape';
        const wCm = isLandscape ? fmt.heightCm : fmt.widthCm;
        const hCm = isLandscape ? fmt.widthCm : fmt.heightCm;
        const factor = this.state.unit === 'mm' ? 10 : 1;

        this.workspaceEl.style.setProperty('--doc-w-cm', String(wCm));
        this.workspaceEl.style.setProperty('--doc-h-cm', String(hCm));
        this.workspaceEl.style.setProperty('--doc-mt', `${this.state.margins.top}cm`);
        this.workspaceEl.style.setProperty('--doc-mr', `${this.state.margins.right}cm`);
        this.workspaceEl.style.setProperty('--doc-mb', `${this.state.margins.bottom}cm`);
        this.workspaceEl.style.setProperty('--doc-ml', `${this.state.margins.left}cm`);
        this.workspaceEl.style.setProperty('--doc-header-dist', `${this.state.headerDistance}cm`);
        this.workspaceEl.style.setProperty('--doc-footer-dist', `${this.state.footerDistance}cm`);
        this.workspaceEl.style.setProperty('--doc-zoom', String(this.state.zoom / 100));
        this.workspaceEl.style.setProperty('--doc-paper-bg', this.state.paperColor);

        const zoomLabel = this.element.querySelector('[data-doc-zoom-label]');
        if (zoomLabel) zoomLabel.textContent = `${this.state.zoom}%`;

        const wInput = this.element.querySelector('[data-doc-width-display]');
        const hInput = this.element.querySelector('[data-doc-height-display]');
        if (wInput) wInput.value = String(Number((wCm * factor).toFixed(2)));
        if (hInput) hInput.value = String(Number((hCm * factor).toFixed(2)));

        this.element.querySelectorAll('[data-doc-unit-label]').forEach((el) => {
            el.textContent = this.state.unit;
        });

        ['top', 'right', 'bottom', 'left'].forEach((side) => {
            const input = this.element.querySelector(`[data-doc-margin="${side}"]`);
            if (input && document.activeElement !== input) {
                input.value = String(Number((this.state.margins[side] * factor).toFixed(2)));
            }
        });

        ['headerDistance', 'footerDistance'].forEach((key) => {
            const input = this.element.querySelector(`[data-doc-hf-dist="${key}"]`);
            if (input && document.activeElement !== input) {
                input.value = String(Number((this.state[key] * factor).toFixed(2)));
            }
        });

        this.element.querySelectorAll('[data-doc-orientation]').forEach((btn) => {
            btn.setAttribute('data-active', btn.getAttribute('data-doc-orientation') === this.state.orientation ? 'true' : 'false');
        });

        // Sync headers & footers (preview pane)
        const hasHeader = Boolean(this.state.headerLeft || this.state.headerRight);
        const hasFooter = Boolean(this.state.footerLeft || this.state.footerCenter || this.state.footerRight);

        this.element.querySelectorAll('[data-doc-preview-header]').forEach((el) => {
            el.hidden = !hasHeader;
        });
        this.element.querySelectorAll('[data-doc-preview-footer]').forEach((el) => {
            el.hidden = !hasFooter;
        });

        const totalPages = this.getTotalPages();
        const renderTokens = (txt) =>
            String(txt || '')
                .replace(/\{page\}/gi, '1')
                .replace(/\{pages\}/gi, String(totalPages));

        const setText = (sel, val) => {
            this.element.querySelectorAll(sel).forEach((el) => {
                if (document.activeElement !== el) {
                    el.textContent = renderTokens(val);
                }
            });
        };
        setText('[data-doc-preview-header-left]', this.state.headerLeft);
        setText('[data-doc-preview-header-right]', this.state.headerRight);
        setText('[data-doc-preview-footer-left]', this.state.footerLeft);
        setText('[data-doc-preview-footer-center]', this.state.footerCenter);
        setText('[data-doc-preview-footer-right]', this.state.footerRight);
    }

    getTotalPages() {
        if (!this.editor) return 1;
        let breaks = 0;
        this.editor.state.doc.descendants((node) => {
            if (node.type.name === 'pageBreak') breaks++;
        });
        return breaks + 1;
    }

    setEditRegion(region, focusSlotKey = null, refocusEditor = true) {
        const paper = this.element.querySelector('[data-doc-paper]');
        if (!paper) return;

        this.state.editRegion = region;
        if (region) {
            paper.setAttribute('data-edit-region', region);
        } else {
            paper.removeAttribute('data-edit-region');
        }

        // Toggle contenteditable on header / footer slots
        this.element.querySelectorAll('[data-doc-hf-editable]').forEach((slot) => {
            const key = slot.getAttribute('data-doc-hf-editable');
            const isHeader = key?.startsWith('header');
            const editable = (region === 'header' && isHeader) || (region === 'footer' && !isHeader);
            slot.contentEditable = editable ? 'true' : 'false';
        });

        // Update bottom Header / Footer switcher active states
        this.element.querySelectorAll('[data-doc-edit-region]').forEach((btn) => {
            btn.setAttribute('data-active', btn.getAttribute('data-doc-edit-region') === region ? 'true' : 'false');
        });

        if (region) {
            const drawer = this.element.querySelector('[data-doc-settings]');
            if (drawer && !drawer.hidden) {
                this.switchSettingsTab('headers');
            }

            const defaultKey = region === 'header' ? 'headerLeft' : 'footerLeft';
            const targetSlot = this.element.querySelector(`[data-doc-hf-editable="${focusSlotKey || defaultKey}"]`);
            if (targetSlot) {
                this.state.lastHfSlot = targetSlot.getAttribute('data-doc-hf-editable');
                targetSlot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                queueMicrotask(() => targetSlot.focus());
            }
        } else if (refocusEditor && this.editor && !this.editor.isDestroyed) {
            this.editor.commands.focus();
        }
    }

    insertPageToken(token) {
        const region = this.state.editRegion || 'footer';
        const fallbackKey = region === 'header' ? 'headerRight' : 'footerRight';
        const slotKey =
            this.state.lastHfSlot &&
            ((region === 'header' && this.state.lastHfSlot.startsWith('header')) ||
                (region === 'footer' && this.state.lastHfSlot.startsWith('footer')))
                ? this.state.lastHfSlot
                : fallbackKey;

        if (this.state.editRegion !== region) {
            this.setEditRegion(region, slotKey);
        }

        const slot = this.element.querySelector(`[data-doc-hf-editable="${slotKey}"]`);
        if (!slot) return;

        const text = token === 'pages' ? String(this.getTotalPages()) : '1';
        const current = slot.textContent || '';
        const separator = current && !current.endsWith(' ') ? ' ' : '';
        slot.textContent = `${current}${separator}${text}`;
        this.state[slotKey] = slot.textContent;
        this.applyPageLayout();
        slot.focus();
    }

    setZoom(val) {
        if (val === 'reset') {
            this.state.zoom = 100;
        } else if (typeof val === 'string' && (val.startsWith('+') || val.startsWith('-'))) {
            this.state.zoom = Math.max(50, Math.min(150, this.state.zoom + Number(val)));
        } else {
            this.state.zoom = Math.max(50, Math.min(150, Number(val) || 100));
        }
        this.applyPageLayout();
    }

    getHTML() {
        return this.editor ? (this.editor.isEmpty ? '' : stripUploadPlaceholders(this.editor.getHTML())) : '';
    }

    getText() {
        return this.editor?.getText() ?? '';
    }

    setContent(html) {
        this.editor?.commands.setContent(html || '', { emitUpdate: true });
    }

    clear() {
        this.editor?.commands.clearContent(true);
    }

    focus(position) {
        this.editor?.commands.focus(position);
    }

    positionOverlay(name, trigger, menu) {
        const rect = trigger.getBoundingClientRect();
        const pad = 8;
        const gap = 8;

        menu.style.transform = 'none';
        menu.style.top = '0px';
        menu.style.left = '0px';

        const menuRect = menu.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        let left;
        if (name === 'file') {
            left = rect.right - menuRect.width;
        } else if (['color', 'link', 'table'].includes(name)) {
            left = rect.left + rect.width / 2 - menuRect.width / 2;
        } else {
            left = rect.left;
        }

        left = Math.max(pad, Math.min(left, vw - menuRect.width - pad));

        let top = rect.bottom + gap;
        let originY = 'top';
        if (top + menuRect.height > vh - pad && rect.top - gap - menuRect.height >= pad) {
            top = rect.top - gap - menuRect.height;
            originY = 'bottom';
        }

        menu.style.left = `${Math.round(left - menuRect.left)}px`;
        menu.style.top = `${Math.round(top - menuRect.top)}px`;
        menu.style.transform = '';
        menu.style.transformOrigin = `${originY} ${name === 'file' ? 'right' : 'left'}`;
        menu.dataset.placement = originY;
    }

    repositionOpenOverlay() {
        if (!this.openOverlay) return;
        const menu = this.element.querySelector(`[data-doc-dropdown-menu="${this.openOverlay}"]`);
        const trigger = this.element.querySelector(`[data-doc-dropdown-trigger="${this.openOverlay}"]`);
        if (menu && trigger && !menu.hidden) {
            this.positionOverlay(this.openOverlay, trigger, menu);
        }
    }

    closeOverlay(name, immediate = false) {
        const menu = this.element.querySelector(`[data-doc-dropdown-menu="${name}"]`);
        const trigger = this.element.querySelector(`[data-doc-dropdown-trigger="${name}"]`);
        if (!menu || menu.hidden) return;

        if (this.openOverlay === name) {
            this.openOverlay = null;
            window.removeEventListener('scroll', this.repositionBound, true);
            window.removeEventListener('resize', this.repositionBound);
        }
        trigger?.setAttribute('aria-expanded', 'false');
        LazyUI.floating?.markClosing(menu);
        this.overlayAnims.get(name)?.stop?.();

        const finalize = () => {
            if (this.openOverlay === name) return;
            LazyUI.floating?.demote(menu);
            menu.hidden = true;
            menu.style.opacity = '';
            menu.style.transform = '';
            menu.style.transformOrigin = '';
        };

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const anim = animate(
            menu,
            { opacity: [1, 0], y: [0, -4], scale: [1, 0.97] },
            { duration: 0.11, ease: [0.32, 0.72, 0, 1] },
        );
        this.overlayAnims.set(name, anim);
        anim.then(finalize);
    }

    closeDropdowns(immediate = false) {
        this.element.querySelectorAll('[data-doc-dropdown-menu]').forEach((menu) => {
            const name = menu.getAttribute('data-doc-dropdown-menu');
            if (name && !menu.hidden) this.closeOverlay(name, immediate);
        });
        this.openOverlay = null;
        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);
    }

    toggleDropdown(name) {
        const menu = this.element.querySelector(`[data-doc-dropdown-menu="${name}"]`);
        const trigger = this.element.querySelector(`[data-doc-dropdown-trigger="${name}"]`);
        if (!menu || !trigger) return;

        const shouldOpen = this.openOverlay !== name;
        this.closeDropdowns(shouldOpen);
        if (!shouldOpen) return;

        this.overlayAnims.get(name)?.stop?.();
        this.openOverlay = name;
        if (!prefersReducedMotion()) {
            menu.style.opacity = '0';
        }
        menu.hidden = false;
        LazyUI.floating?.promote(menu, {
            onClose: (imm) => this.closeOverlay(name, imm),
        });
        trigger.setAttribute('aria-expanded', 'true');
        this.positionOverlay(name, trigger, menu);
        window.addEventListener('scroll', this.repositionBound, true);
        window.addEventListener('resize', this.repositionBound);

        if (!prefersReducedMotion()) {
            const anim = animate(
                menu,
                { opacity: [0, 1], y: [-6, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 },
            );
            this.overlayAnims.set(name, anim);
        }

        if (name === 'link') {
            const input = menu.querySelector('[data-doc-link-input]');
            const openBtn = menu.querySelector('[data-doc-link-open]');
            const href = this.editor?.getAttributes('link')?.href || '';
            if (input) {
                input.value = href;
                queueMicrotask(() => {
                    input.focus();
                    input.select();
                });
            }
            if (openBtn) {
                const valid = Boolean(href && isSafeUrl(href, true));
                openBtn.href = valid ? href : '#';
                openBtn.setAttribute('data-disabled', valid ? 'false' : 'true');
            }
        } else if (name === 'font') {
            const search = menu.querySelector('[data-doc-font-search]');
            if (search) {
                search.value = '';
                this.filterFonts('');
                queueMicrotask(() => search.focus());
            }
        } else if (name === 'table') {
            this.previewTableGrid(3, 3);
        }
    }

    filterFonts(term) {
        const q = term.trim().toLowerCase();
        this.element.querySelectorAll('[data-doc-font-group]').forEach((group) => {
            let visible = 0;
            group.querySelectorAll('[data-doc-font]').forEach((btn) => {
                const text = btn.textContent.toLowerCase();
                const match = !q || text.includes(q);
                btn.hidden = !match;
                if (match) visible++;
            });
            group.hidden = visible === 0;
        });
    }

    runCommand(cmd) {
        if (!this.editor || this.editor.isDestroyed) return;

        if (cmd === 'fullscreen') {
            this.toggleFullscreen();
            return;
        }
        if (this.state.editRegion) {
            this.setEditRegion(null, null, false);
        }
        if (cmd === 'image') {
            this.closeDropdowns();
            this.editor.chain().focus().insertContent({ type: 'docImageUpload' }).run();
            return;
        }
        if (cmd === 'pageBreak') {
            this.closeDropdowns();
            this.editor.chain().focus().insertContent({ type: 'pageBreak' }).run();
            return;
        }

        const chain = this.editor.chain().focus();
        if (cmd === 'paragraph') chain.setParagraph().run();
        else if (cmd.startsWith('heading:')) chain.toggleHeading({ level: Number(cmd.split(':')[1]) }).run();
        else if (cmd === 'bold') chain.toggleBold().run();
        else if (cmd === 'italic') chain.toggleItalic().run();
        else if (cmd === 'underline') chain.toggleUnderline().run();
        else if (cmd === 'strike') chain.toggleStrike().run();
        else if (cmd === 'code') chain.toggleCode().run();
        else if (cmd === 'blockquote') chain.toggleBlockquote().run();
        else if (cmd === 'bulletList') chain.toggleBulletList().run();
        else if (cmd === 'orderedList') chain.toggleOrderedList().run();
        else if (cmd.startsWith('align:')) chain.setTextAlign(cmd.split(':')[1]).run();

        this.closeDropdowns();
    }

    applyFont(value) {
        if (!this.editor || this.editor.isDestroyed) return;
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        if (!value) this.editor.chain().focus().unsetFontFamily().run();
        else this.editor.chain().focus().setFontFamily(value).run();
        this.closeDropdowns();
    }

    applyFontSize(value) {
        if (!this.editor || this.editor.isDestroyed) return;
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        if (!value) this.editor.chain().focus().unsetFontSize().run();
        else this.editor.chain().focus().setFontSize(value).run();
        this.closeDropdowns();
    }

    applyColor(color) {
        if (!this.editor || this.editor.isDestroyed) return;
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        if (color === 'unset') this.editor.chain().focus().unsetColor().run();
        else this.editor.chain().focus().setColor(color).run();
        this.closeDropdowns();
    }

    applyLink() {
        const input = this.element.querySelector('[data-doc-link-input]');
        if (!input || !this.editor || this.editor.isDestroyed) return;
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        const url = input.value.trim();
        if (!url) {
            this.editor.chain().focus().extendMarkRange('link').unsetLink().run();
            this.closeDropdowns();
            return;
        }
        const normalized = /^https?:\/\/|^mailto:|^\/|^#/i.test(url) ? url : `https://${url}`;
        if (!isSafeUrl(normalized, true)) return;
        this.editor.chain().focus().extendMarkRange('link').setLink({ href: normalized, target: '_blank' }).run();
        this.closeDropdowns();
    }

    unsetLink() {
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        this.editor?.chain().focus().extendMarkRange('link').unsetLink().run();
        this.closeDropdowns();
    }

    previewTableGrid(rows, cols) {
        const label = this.element.querySelector('[data-doc-table-label]');
        if (label) label.textContent = `${rows} × ${cols}`;
        this.element.querySelectorAll('[data-doc-table-cell]').forEach((cell) => {
            const r = Number(cell.getAttribute('data-row'));
            const c = Number(cell.getAttribute('data-col'));
            cell.setAttribute('data-active', r <= rows && c <= cols ? 'true' : 'false');
        });
    }

    insertTableSize(rows, cols) {
        if (this.state.editRegion) this.setEditRegion(null, null, false);
        this.editor?.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
        this.closeDropdowns();
    }

    runTableCommand(cmd) {
        const chain = this.editor?.chain().focus();
        if (chain && typeof chain[cmd] === 'function') chain[cmd]().run();
    }

    toggleSettings() {
        const drawer = this.element.querySelector('[data-doc-settings]');
        const trigger = this.element.querySelector('[data-doc-toggle-settings]');
        if (!drawer) return;
        const opening = drawer.hidden;
        drawer.hidden = !opening;
        trigger?.setAttribute('data-active', opening ? 'true' : 'false');
        if (opening && !prefersReducedMotion()) {
            animate(drawer, { opacity: [0, 1], x: [14, 0] }, { duration: 0.16, ease: [0.22, 1, 0.36, 1] });
        }
    }

    switchSettingsTab(tab) {
        this.element.querySelectorAll('[data-doc-settings-tab]').forEach((btn) => {
            btn.setAttribute('data-active', btn.getAttribute('data-doc-settings-tab') === tab ? 'true' : 'false');
        });
        this.element.querySelectorAll('[data-doc-settings-panel]').forEach((panel) => {
            panel.hidden = panel.getAttribute('data-doc-settings-panel') !== tab;
        });
    }

    toggleSplit() {
        const isSplit = this.element.getAttribute('data-split') !== 'true';
        this.element.setAttribute('data-split', isSplit ? 'true' : 'false');
        const previewPane = this.element.querySelector('[data-doc-preview-pane]');
        const splitBadge = this.element.querySelector('[data-doc-split-badge]');
        const trigger = this.element.querySelector('[data-doc-toggle-split]');
        if (previewPane) previewPane.hidden = !isSplit;
        if (splitBadge) splitBadge.hidden = !isSplit;
        trigger?.setAttribute('data-active', isSplit ? 'true' : 'false');

        // Auto-adjust zoom slightly when entering split mode on typical desktop screens
        if (isSplit && this.state.zoom > 80 && this.element.clientWidth < 1380) {
            this.state.zoom = 70;
            this.applyPageLayout();
        } else if (!isSplit && this.state.zoom === 70) {
            this.state.zoom = 100;
            this.applyPageLayout();
        }

        if (isSplit) this.syncPreview();
    }

    setFullscreen(enabled) {
        const isFs = Boolean(enabled);
        this.element.setAttribute('data-fullscreen', isFs ? 'true' : 'false');
        this.element.querySelector('[data-doc-fs-enter]')?.classList.toggle('hidden', isFs);
        this.element.querySelector('[data-doc-fs-exit]')?.classList.toggle('hidden', !isFs);

        const anyFs = Array.from(activeDocs).some((inst) => inst.element.getAttribute('data-fullscreen') === 'true');
        document.body.style.overflow = anyFs ? 'hidden' : '';
        this.syncUI();
    }

    toggleFullscreen() {
        this.setFullscreen(this.element.getAttribute('data-fullscreen') !== 'true');
    }

    showNotice(message, isError = false) {
        const banner = this.element.querySelector('[data-doc-notice]');
        if (!banner) return;
        banner.textContent = message;
        banner.dataset.error = isError ? 'true' : 'false';
        banner.hidden = !message;
        clearTimeout(this.noticeTimer);
        if (message) {
            this.noticeTimer = setTimeout(() => {
                banner.hidden = true;
            }, 4000);
        }
    }

    async importDocxFile(file) {
        if (!file || !this.editor || this.editor.isDestroyed) return;
        if (!file.name.toLowerCase().endsWith('.docx')) {
            this.showNotice('Please select a valid .docx Word file (legacy .doc files are not supported).', true);
            return;
        }
        try {
            const mammothMod = await import('mammoth/mammoth.browser.js');
            const mammoth = mammothMod.default || mammothMod;
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.convertToHtml({ arrayBuffer });
            this.editor.commands.setContent(result.value || '', { emitUpdate: true });
            this.syncPreview();
            this.showNotice(`Imported "${file.name}" successfully.`, false);
        } catch (err) {
            this.showNotice('Could not read file. Make sure it is a valid .docx document.', true);
        }
    }

    async exportDocx(customFilename) {
        if (!this.editor || this.editor.isDestroyed) return;
        try {
            const html = stripUploadPlaceholders(this.editor.getHTML());
            await exportHtmlToDocx(html, this.state, customFilename || this.config.filename || 'document');
        } catch (err) {
            this.showNotice('Failed to export DOCX document.', true);
        }
    }

    printPdf() {
        this.closeDropdowns(true);
        this.setEditRegion(null);
        this.element.setAttribute('data-printing', 'true');
        const cleanup = () => {
            this.element.removeAttribute('data-printing');
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        window.print();
    }

    destroy() {
        clearTimeout(this.noticeTimer);
        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);
        this.overlayAnims.forEach((a) => a?.stop?.());
        this.overlayAnims.clear();
        if (this.element.getAttribute('data-fullscreen') === 'true') {
            this.element.setAttribute('data-fullscreen', 'false');
            document.body.style.overflow = '';
        }
        activeDocs.delete(this);
        if (this.editor) {
            this.editor.destroy();
            this.editor = null;
        }
        if (this.contentEl) {
            this.contentEl.innerHTML = '';
        }
    }
}

function initAllDocs() {
    document.querySelectorAll('[data-lazy-tiptap-doc]').forEach((el) => {
        TiptapDocumentComponent.getOrCreateInstance(el);
    });
}

function destroyAllDocs() {
    Array.from(activeDocs).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

const offHandlers = [];
const bindDoc = (eventType, selector, handler) => {
    offHandlers.push(LazyUI.on(eventType, selector, handler));
};

// Preserve ProseMirror selection when clicking toolbar buttons
bindDoc('mousedown', '[data-lazy-tiptap-doc] [data-doc-toolbar] button', (btn, e) => {
    e.preventDefault();
});

// Delegated event handlers — LazyUI.on signature: (matchedEl, event)
bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-zoom]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).setZoom(btn.getAttribute('data-doc-zoom'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-dropdown-trigger]', (trigger, e) => {
    e.stopPropagation();
    const root = trigger.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).toggleDropdown(trigger.getAttribute('data-doc-dropdown-trigger'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-cmd]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).runCommand(btn.getAttribute('data-doc-cmd'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-font]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).applyFont(btn.getAttribute('data-doc-font'));
});

bindDoc('input', '[data-lazy-tiptap-doc] [data-doc-font-search]', (input) => {
    const root = input.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).filterFonts(input.value);
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-size]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).applyFontSize(btn.getAttribute('data-doc-size'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-color]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).applyColor(btn.getAttribute('data-doc-color'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-link-apply]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).applyLink();
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-link-unset]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).unsetLink();
});

bindDoc('keydown', '[data-lazy-tiptap-doc] [data-doc-link-input]', (input, e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap-doc]');
        if (root) TiptapDocumentComponent.getOrCreateInstance(root).applyLink();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap-doc]');
        if (root) TiptapDocumentComponent.getOrCreateInstance(root).closeDropdowns();
    }
});

bindDoc('mouseover', '[data-lazy-tiptap-doc] [data-doc-table-cell]', (cell) => {
    const root = cell.closest('[data-lazy-tiptap-doc]');
    if (root) {
        TiptapDocumentComponent.getOrCreateInstance(root).previewTableGrid(
            Number(cell.getAttribute('data-row')) || 1,
            Number(cell.getAttribute('data-col')) || 1
        );
    }
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-table-cell]', (cell) => {
    const root = cell.closest('[data-lazy-tiptap-doc]');
    if (root) {
        TiptapDocumentComponent.getOrCreateInstance(root).insertTableSize(
            Number(cell.getAttribute('data-row')) || 3,
            Number(cell.getAttribute('data-col')) || 3
        );
    }
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-table-cmd]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).runTableCommand(btn.getAttribute('data-doc-table-cmd'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-toggle-settings]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).toggleSettings();
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-settings-tab]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).switchSettingsTab(btn.getAttribute('data-doc-settings-tab'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-toggle-split]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).toggleSplit();
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-orientation]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    inst.state.orientation = btn.getAttribute('data-doc-orientation') || 'portrait';
    inst.applyPageLayout();
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-margin-lock]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    inst.state.marginLocked = !inst.state.marginLocked;
    btn.setAttribute('data-active', inst.state.marginLocked ? 'true' : 'false');
});

bindDoc('change', '[data-lazy-tiptap-doc] [data-doc-setting]', (select) => {
    const root = select.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const key = select.getAttribute('data-doc-setting');
    if (key) {
        inst.state[key] = select.value;
        inst.applyPageLayout();
    }
});

bindDoc('input', '[data-lazy-tiptap-doc] [data-doc-margin]', (input) => {
    const root = input.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const raw = parseFloat(input.value);
    if (!Number.isFinite(raw) || raw < 0) return;
    const cm = inst.state.unit === 'mm' ? raw / 10 : raw;
    const clamped = Math.max(0.5, Math.min(8, cm));
    const side = input.getAttribute('data-doc-margin');
    if (inst.state.marginLocked) {
        inst.state.margins = { top: clamped, right: clamped, bottom: clamped, left: clamped };
    } else if (side) {
        inst.state.margins[side] = clamped;
    }
    inst.applyPageLayout();
});

// Inline Header & Footer editing on paper + Headers & footers sidebar controls
bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-header-zone]', (zone, e) => {
    if (e.target.closest?.('[data-doc-exit-hf]')) return;
    const root = zone.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const clickedSlot = e.target.closest?.('[data-doc-hf-editable]');
    const slotKey = clickedSlot?.getAttribute('data-doc-hf-editable') || 'headerLeft';
    if (inst.state.editRegion === 'header' && clickedSlot) {
        inst.state.lastHfSlot = slotKey;
        return;
    }
    inst.setEditRegion('header', slotKey);
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-footer-zone]', (zone, e) => {
    if (e.target.closest?.('[data-doc-exit-hf]')) return;
    const root = zone.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const clickedSlot = e.target.closest?.('[data-doc-hf-editable]');
    const slotKey = clickedSlot?.getAttribute('data-doc-hf-editable') || 'footerLeft';
    if (inst.state.editRegion === 'footer' && clickedSlot) {
        inst.state.lastHfSlot = slotKey;
        return;
    }
    inst.setEditRegion('footer', slotKey);
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-exit-hf]', (btn, e) => {
    e.stopPropagation();
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).setEditRegion(null);
});

bindDoc('mousedown', '[data-lazy-tiptap-doc] .lazy-doc-body-zone', (bodyZone) => {
    const root = bodyZone.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    if (inst.state.editRegion) {
        inst.setEditRegion(null, null, false);
    }
});

bindDoc('click', '[data-lazy-tiptap-doc] .lazy-doc-body-zone', (bodyZone, e) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const root = bodyZone.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    if (e.target === bodyZone || e.target === inst.contentEl) {
        inst.editor?.commands.focus('end');
    }
});

bindDoc('input', '[data-lazy-tiptap-doc] [data-doc-hf-editable]', (slot) => {
    const root = slot.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const key = slot.getAttribute('data-doc-hf-editable');
    if (key) {
        inst.state[key] = slot.textContent || '';
        inst.state.lastHfSlot = key;
        inst.applyPageLayout();
    }
});

bindDoc('focusin', '[data-lazy-tiptap-doc] [data-doc-hf-editable]', (slot) => {
    const root = slot.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const key = slot.getAttribute('data-doc-hf-editable');
    if (key) TiptapDocumentComponent.getOrCreateInstance(root).state.lastHfSlot = key;
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-edit-region]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const region = btn.getAttribute('data-doc-edit-region');
    inst.setEditRegion(inst.state.editRegion === region ? null : region);
});

bindDoc('input', '[data-lazy-tiptap-doc] [data-doc-hf-dist]', (input) => {
    const root = input.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const raw = parseFloat(input.value);
    if (!Number.isFinite(raw) || raw < 0) return;
    const cm = inst.state.unit === 'mm' ? raw / 10 : raw;
    const key = input.getAttribute('data-doc-hf-dist');
    if (key) {
        inst.state[key] = Math.max(0.4, Math.min(5, cm));
        inst.applyPageLayout();
    }
});

bindDoc('change', '[data-lazy-tiptap-doc] [data-doc-hf-opt]', (checkbox) => {
    const root = checkbox.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const key = checkbox.getAttribute('data-doc-hf-opt');
    if (key) TiptapDocumentComponent.getOrCreateInstance(root).state[key] = checkbox.checked;
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-insert-token]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (root) TiptapDocumentComponent.getOrCreateInstance(root).insertPageToken(btn.getAttribute('data-doc-insert-token'));
});

bindDoc('click', '[data-lazy-tiptap-doc] [data-doc-action]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap-doc]');
    if (!root) return;
    const inst = TiptapDocumentComponent.getOrCreateInstance(root);
    const action = btn.getAttribute('data-doc-action');
    inst.closeDropdowns();

    if (action === 'import-docx') {
        root.querySelector('[data-doc-import-input]')?.click();
    } else if (action === 'reset-demo') {
        inst.editor?.commands.setContent(inst.initialHtml, { emitUpdate: true });
    } else if (action === 'export-docx') {
        inst.exportDocx();
    } else if (action === 'export-pdf') {
        inst.printPdf();
    }
});

bindDoc('change', '[data-lazy-tiptap-doc] [data-doc-import-input]', (input) => {
    const root = input.closest('[data-lazy-tiptap-doc]');
    const file = input.files?.[0];
    if (!root || !file) return;
    TiptapDocumentComponent.getOrCreateInstance(root).importDocxFile(file);
    input.value = '';
});

// Close dropdowns on outside click
bindDoc('click', null, (target) => {
    if (target instanceof Element && target.closest('[data-doc-dropdown]')) return;
    activeDocs.forEach((inst) => inst.closeDropdowns());
});

// Escape closes dropdowns / exits header-footer mode / exits fullscreen
bindDoc('keydown', null, (target, e) => {
    if (e.key !== 'Escape') return;
    activeDocs.forEach((inst) => {
        inst.closeDropdowns();
        if (inst.state.editRegion) {
            inst.setEditRegion(null);
            return;
        }
        if (inst.element.getAttribute('data-fullscreen') === 'true') {
            inst.setFullscreen(false);
        }
    });
});

const offNavigate = LazyUI.onNavigate(destroyAllDocs);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllDocs);
} else {
    initAllDocs();
}
document.addEventListener('livewire:navigated', initAllDocs);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllDocs();
        offHandlers.forEach((off) => off?.());
        offHandlers.length = 0;
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', initAllDocs);
        document.removeEventListener('livewire:navigated', initAllDocs);
    });
}

function resolveDoc(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-tiptap-doc]') ?? (el.hasAttribute?.('data-lazy-tiptap-doc') ? el : null);
    return root ? TiptapDocumentComponent.getOrCreateInstance(root) : null;
}

export const LazyTiptapDocument = {
    get: resolveDoc,
};

window.LazyTiptapDocument = LazyTiptapDocument;
