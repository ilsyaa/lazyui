import { Editor, Extension, Node } from '@tiptap/core';
import { DOMSerializer } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import StarterKit from '@tiptap/starter-kit';
import CharacterCount from '@tiptap/extension-character-count';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import TextAlign from '@tiptap/extension-text-align';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeInstances = new Set();
const searchHighlightKey = new PluginKey('lazyTiptapSearchHighlight');
const aiDiffKey = new PluginKey('lazyTiptapAiDiff');

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SearchHighlight = Extension.create({
    name: 'lazySearchHighlight',

    addStorage() {
        return {
            matches: [],
            activeIndex: -1,
        };
    },

    addProseMirrorPlugins() {
        const storage = this.storage;

        return [
            new Plugin({
                key: searchHighlightKey,
                props: {
                    decorations(state) {
                        if (!storage.matches.length) {
                            return DecorationSet.empty;
                        }
                        const decos = storage.matches
                            .filter((m) => m.from >= 0 && m.to <= state.doc.content.size && m.from < m.to)
                            .map((m, idx) =>
                                Decoration.inline(m.from, m.to, {
                                    class:
                                        idx === storage.activeIndex
                                            ? 'lazy-tiptap-search-match lazy-tiptap-search-match-active'
                                            : 'lazy-tiptap-search-match',
                                })
                            );
                        return DecorationSet.create(state.doc, decos);
                    },
                },
            }),
        ];
    },
});

function isSafeUrl(url, allowMailto = true) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
        return true;
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return true;
        return allowMailto && parsed.protocol === 'mailto:';
    } catch {
        return false;
    }
}

function stripUploadPlaceholders(html) {
    if (!html) return '';
    return html.replace(/<div[^>]*data-tiptap-image-upload[^>]*>.*?<\/div>/gis, '').trim();
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function plainTextToHtml(text) {
    const normalized = String(text ?? '').replace(/\r\n?/g, '\n').trim();
    if (!normalized) return '';
    return normalized
        .split(/\n{2,}/)
        .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
        .join('');
}

function stripMarkdownFences(raw) {
    const trimmed = String(raw ?? '').trim();
    const match = trimmed.match(/^```(?:html)?\s*\n?([\s\S]*?)\n?```$/i);
    return match ? match[1].trim() : trimmed;
}

function sanitizePreviewHtml(html) {
    if (!html) return '';
    const template = document.createElement('template');
    template.innerHTML = html;

    const blockedTags = new Set([
        'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'APPLET',
        'FORM', 'TEXTAREA', 'SELECT', 'TEMPLATE', 'NOSCRIPT', 'META', 'LINK', 'BASE',
    ]);

    const walk = (parent) => {
        Array.from(parent.childNodes).forEach((node) => {
            if (node.nodeType !== 1) return;
            const el = /** @type {Element} */ (node);
            if (blockedTags.has(el.tagName)) {
                el.remove();
                return;
            }
            Array.from(el.attributes).forEach((attr) => {
                const name = attr.name.toLowerCase();
                if (name.startsWith('on')) {
                    el.removeAttribute(attr.name);
                    return;
                }
                if ((name === 'href' || name === 'src') && !isSafeUrl(attr.value, name === 'href')) {
                    el.removeAttribute(attr.name);
                }
            });
            walk(el);
        });
    };

    walk(template.content);
    return template.innerHTML.trim();
}

function serializeSelectionHtml(editor, from, to) {
    if (!editor || from >= to) return null;
    try {
        const slice = editor.state.doc.slice(from, to);
        const serializer = DOMSerializer.fromSchema(editor.schema);
        const fragment = serializer.serializeFragment(slice.content);
        const div = document.createElement('div');
        div.appendChild(fragment);
        const html = div.innerHTML.trim();
        return html || editor.state.doc.textBetween(from, to, '\n').trim() || null;
    } catch {
        return editor.state.doc.textBetween(from, to, '\n').trim() || null;
    }
}

function diffWordTokens(oldStr, newStr) {
    if (oldStr === newStr) {
        return oldStr ? [{ type: 'eq', text: oldStr }] : [];
    }

    const oldTokens = oldStr.match(/\S+|\s+/g) || [];
    const newTokens = newStr.match(/\S+|\s+/g) || [];
    const m = oldTokens.length;
    const n = newTokens.length;

    if (m === 0) return newStr ? [{ type: 'add', text: newStr }] : [];
    if (n === 0) return oldStr ? [{ type: 'del', text: oldStr }] : [];

    // Guard against huge quadratic DP on very long single paragraphs
    if (m * n > 90000) {
        return [
            { type: 'del', text: oldStr },
            { type: 'add', text: newStr },
        ];
    }

    const cols = n + 1;
    const dp = new Uint16Array((m + 1) * cols);

    for (let i = m - 1; i >= 0; i--) {
        const row = i * cols;
        const nextRow = (i + 1) * cols;
        for (let j = n - 1; j >= 0; j--) {
            if (oldTokens[i] === newTokens[j]) {
                dp[row + j] = dp[nextRow + j + 1] + 1;
            } else {
                const a = dp[nextRow + j];
                const b = dp[row + j + 1];
                dp[row + j] = a >= b ? a : b;
            }
        }
    }

    const rawOps = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (oldTokens[i] === newTokens[j]) {
            rawOps.push({ type: 'eq', text: oldTokens[i] });
            i++;
            j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
            rawOps.push({ type: 'del', text: oldTokens[i] });
            i++;
        } else {
            rawOps.push({ type: 'add', text: newTokens[j] });
            j++;
        }
    }
    while (i < m) rawOps.push({ type: 'del', text: oldTokens[i++] });
    while (j < n) rawOps.push({ type: 'add', text: newTokens[j++] });

    const merged = [];
    for (const op of rawOps) {
        const last = merged[merged.length - 1];
        if (last && last.type === op.type) {
            last.text += op.text;
        } else {
            merged.push({ ...op });
        }
    }
    return merged;
}

function createInlineAddSpan(text) {
    const span = document.createElement('span');
    span.className = 'lazy-tiptap-diff-add';
    span.textContent = text;
    return span;
}

function createDiffBlockWidget(html) {
    const div = document.createElement('div');
    div.className = 'lazy-tiptap-diff-block-add';
    div.contentEditable = 'false';
    div.innerHTML = html;
    return div;
}

function pushWordDiffDecorations(doc, from, to, newText, decos) {
    const chars = [];
    doc.nodesBetween(from, to, (node, pos) => {
        if (!node.isText || !node.text) return;
        const start = Math.max(pos, from);
        const end = Math.min(pos + node.text.length, to);
        for (let p = start; p < end; p++) {
            chars.push({ pos: p, ch: node.text[p - pos] });
        }
    });

    const oldText = chars.map((c) => c.ch).join('');
    if (oldText === newText) return;

    const ops = diffWordTokens(oldText, newText);
    let idx = 0;

    for (const op of ops) {
        if (op.type === 'eq') {
            idx += op.text.length;
        } else if (op.type === 'del') {
            const len = op.text.length;
            if (len > 0 && idx < chars.length) {
                let segStart = chars[idx].pos;
                let prevPos = segStart;
                const limit = Math.min(idx + len, chars.length);
                for (let k = idx + 1; k < limit; k++) {
                    if (chars[k].pos !== prevPos + 1) {
                        decos.push(Decoration.inline(segStart, prevPos + 1, { class: 'lazy-tiptap-diff-del' }));
                        segStart = chars[k].pos;
                    }
                    prevPos = chars[k].pos;
                }
                decos.push(Decoration.inline(segStart, prevPos + 1, { class: 'lazy-tiptap-diff-del' }));
            }
            idx += len;
        } else if (op.type === 'add') {
            let insertPos = to;
            if (idx < chars.length) {
                insertPos = chars[idx].pos;
            } else if (chars.length > 0) {
                insertPos = chars[chars.length - 1].pos + 1;
            }
            const addedText = op.text;
            decos.push(
                Decoration.widget(insertPos, () => createInlineAddSpan(addedText), {
                    side: 1,
                })
            );
        }
    }
}

const SIMPLE_BLOCK_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4']);
const COMPLEX_CHILD_SELECTOR = 'ul, ol, table, pre, blockquote, h1, h2, h3, h4, img, hr';

function nodeToExpectedTag(node) {
    if (node.type.name === 'paragraph') return 'P';
    if (node.type.name === 'heading') return `H${node.attrs?.level || 1}`;
    return null;
}

function buildAiDiffDecorations(state, pending) {
    if (!pending || !pending.newHtml) return DecorationSet.empty;

    const { doc } = state;
    const decos = [];
    const template = document.createElement('template');
    template.innerHTML = pending.newHtml;
    const newElements = Array.from(template.content.children);

    if (pending.scope === 'insert') {
        const pos = Math.min(1, doc.content.size);
        decos.push(Decoration.widget(pos, () => createDiffBlockWidget(pending.newHtml), { side: 1 }));
        return DecorationSet.create(doc, decos);
    }

    if (pending.scope === 'selection') {
        const from = Math.max(0, Math.min(pending.from, doc.content.size));
        const to = Math.max(from, Math.min(pending.to, doc.content.size));
        const isSingleBlock =
            newElements.length <= 1 &&
            !template.content.querySelector(COMPLEX_CHILD_SELECTOR) &&
            doc.resolve(from).sameParent(doc.resolve(to));

        if (isSingleBlock && from < to) {
            pushWordDiffDecorations(doc, from, to, template.content.textContent || '', decos);
        } else {
            if (from < to) {
                decos.push(Decoration.inline(from, to, { class: 'lazy-tiptap-diff-del' }));
            }
            decos.push(Decoration.widget(to, () => createDiffBlockWidget(pending.newHtml), { side: 1 }));
        }
        return DecorationSet.create(doc, decos);
    }

    // scope === 'document'
    const existingBlocks = [];
    doc.forEach((node, offset) => {
        existingBlocks.push({
            node,
            pos: offset,
            end: offset + node.nodeSize,
            tag: nodeToExpectedTag(node),
        });
    });

    const canInlineBlockMatch =
        existingBlocks.length > 0 &&
        newElements.length === existingBlocks.length &&
        existingBlocks.every((blk, i) => {
            const el = newElements[i];
            return (
                blk.tag !== null &&
                SIMPLE_BLOCK_TAGS.has(el.tagName) &&
                el.tagName === blk.tag &&
                !el.querySelector(COMPLEX_CHILD_SELECTOR)
            );
        });

    if (canInlineBlockMatch) {
        existingBlocks.forEach((blk, i) => {
            const innerFrom = blk.pos + 1;
            const innerTo = blk.end - 1;
            const nextText = newElements[i].textContent || '';
            if (innerFrom <= innerTo) {
                pushWordDiffDecorations(doc, innerFrom, innerTo, nextText, decos);
            }
        });
        return DecorationSet.create(doc, decos);
    }

    // If existing leading blocks are untouched and AI only appended new blocks below
    const leadingMatch =
        existingBlocks.length > 0 &&
        newElements.length > existingBlocks.length &&
        existingBlocks.every((blk, i) => blk.node.textContent.trim() === (newElements[i].textContent || '').trim());

    if (leadingMatch) {
        const appendedHtml = newElements
            .slice(existingBlocks.length)
            .map((el) => el.outerHTML)
            .join('');
        decos.push(Decoration.widget(doc.content.size, () => createDiffBlockWidget(appendedHtml), { side: 1 }));
        return DecorationSet.create(doc, decos);
    }

    // Full structural rewrite: mark old blocks dimmed/strikethrough & render new HTML block below
    existingBlocks.forEach((blk) => {
        decos.push(Decoration.node(blk.pos, blk.end, { class: 'lazy-tiptap-diff-node-del' }));
    });
    decos.push(Decoration.widget(doc.content.size, () => createDiffBlockWidget(pending.newHtml), { side: 1 }));

    return DecorationSet.create(doc, decos);
}

const AiDiffExtension = Extension.create({
    name: 'lazyAiDiff',

    addStorage() {
        return {
            pending: null,
        };
    },

    addProseMirrorPlugins() {
        const storage = this.storage;

        return [
            new Plugin({
                key: aiDiffKey,
                props: {
                    decorations(state) {
                        if (!storage.pending) {
                            return DecorationSet.empty;
                        }
                        return buildAiDiffDecorations(state, storage.pending);
                    },
                },
            }),
        ];
    },
});

function createImageUploadNode(cfg) {
    const mode = cfg.imageMode || (cfg.uploadUrl ? 'both' : 'url');
    const allowUpload = mode === 'upload' || mode === 'both';
    const allowUrl = mode === 'url' || mode === 'both';
    const maxSizeMb = Number(cfg.maxImageSize) || 5;
    const uploadUrl = cfg.uploadUrl || null;
    const uploadField = cfg.uploadField || 'image';

    return Node.create({
        name: 'imageUpload',
        group: 'block',
        atom: true,
        selectable: true,
        draggable: false,

        parseHTML() {
            return [{ tag: 'div[data-tiptap-image-upload]' }];
        },

        renderHTML() {
            return ['div', { 'data-tiptap-image-upload': '' }];
        },

        addNodeView() {
            return ({ editor, getPos }) => {
                const dom = document.createElement('div');
                dom.className = 'lazy-tiptap-upload-card';
                dom.setAttribute('data-tiptap-image-upload', '');
                dom.contentEditable = 'false';

                const replaceWithImage = (src, alt = '') => {
                    const pos = typeof getPos === 'function' ? getPos() : null;
                    if (pos === null || pos === undefined) return;
                    editor
                        .chain()
                        .focus()
                        .deleteRange({ from: pos, to: pos + 1 })
                        .insertContentAt(pos, {
                            type: 'image',
                            attrs: { src, alt },
                        })
                        .run();
                };

                const removeSelf = () => {
                    const pos = typeof getPos === 'function' ? getPos() : null;
                    if (pos === null || pos === undefined) return;
                    editor.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
                };

                // Close button
                const closeBtn = document.createElement('button');
                closeBtn.type = 'button';
                closeBtn.className = 'lazy-tiptap-upload-close';
                closeBtn.title = 'Remove block';
                closeBtn.setAttribute('aria-label', 'Remove image block');
                closeBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
                closeBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeSelf();
                });
                dom.appendChild(closeBtn);

                const statusEl = document.createElement('p');
                statusEl.className = 'lazy-tiptap-upload-status';
                statusEl.hidden = true;

                const showStatus = (message, isError = false) => {
                    statusEl.textContent = message;
                    statusEl.dataset.error = isError ? 'true' : 'false';
                    statusEl.hidden = !message;
                };

                // Upload Dropzone section
                if (allowUpload) {
                    const dropzone = document.createElement('div');
                    dropzone.className = 'lazy-tiptap-dropzone';

                    if (!uploadUrl) {
                        dropzone.innerHTML = `
                            <div class="lazy-tiptap-upload-icon">
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                                <span class="lazy-tiptap-upload-badge">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                                </span>
                            </div>
                            <p class="lazy-tiptap-upload-title">Upload endpoint not configured</p>
                            <p class="lazy-tiptap-upload-sub">Set <code>upload-url="/your-upload-endpoint"</code> on <code>&lt;x-lazy::tiptap&gt;</code> to enable file uploads.</p>
                        `;
                    } else {
                        const fileInput = document.createElement('input');
                        fileInput.type = 'file';
                        fileInput.accept = 'image/*';
                        fileInput.hidden = true;

                        dropzone.innerHTML = `
                            <div class="lazy-tiptap-upload-icon">
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                                <span class="lazy-tiptap-upload-badge">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                                </span>
                            </div>
                            <p class="lazy-tiptap-upload-title"><span class="underline underline-offset-2">Click to upload</span> or drag and drop</p>
                            <p class="lazy-tiptap-upload-sub">PNG, JPG, GIF, WEBP up to ${maxSizeMb}MB.</p>
                        `;
                        dropzone.appendChild(fileInput);

                        const progressCard = document.createElement('div');
                        progressCard.className = 'lazy-tiptap-progress-card';
                        progressCard.hidden = true;
                        progressCard.innerHTML = `
                            <div class="lazy-tiptap-progress-fill" data-progress-fill style="width: 0%"></div>
                            <div class="lazy-tiptap-progress-inner">
                                <div class="lazy-tiptap-progress-left">
                                    <span class="lazy-tiptap-progress-icon">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/></svg>
                                    </span>
                                    <div class="lazy-tiptap-progress-meta">
                                        <span class="lazy-tiptap-progress-name" data-progress-name></span>
                                        <span class="lazy-tiptap-progress-size" data-progress-size></span>
                                    </div>
                                </div>
                                <div class="lazy-tiptap-progress-right">
                                    <span class="lazy-tiptap-progress-pct" data-progress-pct>0%</span>
                                    <button type="button" class="lazy-tiptap-progress-cancel" data-progress-cancel title="Cancel upload" aria-label="Cancel upload">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                                    </button>
                                </div>
                            </div>
                        `;

                        let activeXhr = null;

                        const setUploadingUI = (active) => {
                            dom.dataset.uploading = active ? 'true' : 'false';
                            progressCard.hidden = !active;
                            dropzone.hidden = active;
                            closeBtn.hidden = active;
                            dom.querySelectorAll('.lazy-tiptap-upload-divider, .lazy-tiptap-upload-url-row').forEach((el) => {
                                el.hidden = active;
                            });
                        };

                        progressCard.querySelector('[data-progress-cancel]')?.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (activeXhr) {
                                activeXhr.abort();
                                activeXhr = null;
                            }
                            setUploadingUI(false);
                            showStatus('Upload cancelled.', false);
                        });

                        const handleFile = (file) => {
                            if (!file) return;
                            if (!file.type.startsWith('image/')) {
                                showStatus('Only image files are allowed.', true);
                                return;
                            }
                            if (file.size > maxSizeMb * 1024 * 1024) {
                                showStatus(`File exceeds ${maxSizeMb}MB limit.`, true);
                                return;
                            }

                            showStatus('', false);
                            const fillEl = progressCard.querySelector('[data-progress-fill]');
                            const nameEl = progressCard.querySelector('[data-progress-name]');
                            const sizeEl = progressCard.querySelector('[data-progress-size]');
                            const pctEl = progressCard.querySelector('[data-progress-pct]');

                            if (nameEl) nameEl.textContent = file.name;
                            if (sizeEl) sizeEl.textContent = formatFileSize(file.size);

                            const setProgress = (pct) => {
                                const clamped = Math.max(0, Math.min(100, Math.round(pct)));
                                if (fillEl) fillEl.style.width = `${clamped}%`;
                                if (pctEl) pctEl.textContent = `${clamped}%`;
                            };

                            setProgress(6);
                            setUploadingUI(true);

                            const formData = new FormData();
                            formData.append(uploadField, file);

                            const xhr = new XMLHttpRequest();
                            activeXhr = xhr;
                            xhr.open('POST', uploadUrl, true);
                            xhr.withCredentials = true;
                            xhr.setRequestHeader('Accept', 'application/json');
                            const csrf = getCsrfToken();
                            if (csrf) xhr.setRequestHeader('X-CSRF-TOKEN', csrf);

                            xhr.upload.addEventListener('progress', (event) => {
                                if (event.lengthComputable && event.total > 0) {
                                    const pct = Math.min(95, (event.loaded / event.total) * 100);
                                    setProgress(pct);
                                }
                            });

                            xhr.addEventListener('load', () => {
                                activeXhr = null;
                                fileInput.value = '';

                                if (xhr.status < 200 || xhr.status >= 300) {
                                    let message = `Upload failed (${xhr.status})`;
                                    try {
                                        const errJson = JSON.parse(xhr.responseText || '{}');
                                        if (errJson?.message) message = errJson.message;
                                    } catch {}
                                    setUploadingUI(false);
                                    showStatus(message, true);
                                    return;
                                }

                                try {
                                    const data = JSON.parse(xhr.responseText || '{}');
                                    const uploadedUrl = data?.url || data?.src || data?.path || '';
                                    if (!isSafeUrl(uploadedUrl, false)) {
                                        throw new Error('Server did not return a valid image URL.');
                                    }

                                    setProgress(100);
                                    setTimeout(() => {
                                        replaceWithImage(uploadedUrl, file.name.replace(/\.[^.]+$/, ''));
                                    }, 220);
                                } catch (err) {
                                    setUploadingUI(false);
                                    showStatus(err?.message || 'Upload failed. Please try again.', true);
                                }
                            });

                            xhr.addEventListener('error', () => {
                                activeXhr = null;
                                fileInput.value = '';
                                setUploadingUI(false);
                                showStatus('Network error during upload. Please try again.', true);
                            });

                            xhr.send(formData);
                        };

                        dropzone.addEventListener('click', () => fileInput.click());
                        fileInput.addEventListener('change', () => handleFile(fileInput.files?.[0]));

                        dropzone.addEventListener('dragover', (e) => {
                            e.preventDefault();
                            dropzone.dataset.dragging = 'true';
                        });
                        dropzone.addEventListener('dragleave', () => {
                            dropzone.dataset.dragging = 'false';
                        });
                        dropzone.addEventListener('drop', (e) => {
                            e.preventDefault();
                            dropzone.dataset.dragging = 'false';
                            handleFile(e.dataTransfer?.files?.[0]);
                        });

                        dom.appendChild(progressCard);
                    }

                    dom.appendChild(dropzone);
                }

                // URL insert section
                if (allowUrl) {
                    if (allowUpload) {
                        const divider = document.createElement('div');
                        divider.className = 'lazy-tiptap-upload-divider';
                        divider.innerHTML = '<span>or paste image URL</span>';
                        dom.appendChild(divider);
                    }

                    const form = document.createElement('div');
                    form.className = 'lazy-tiptap-upload-url-row';

                    const urlInput = document.createElement('input');
                    urlInput.type = 'url';
                    urlInput.placeholder = 'https://example.com/image.png';
                    urlInput.className = 'lazy-tiptap-upload-input';

                    const altInput = document.createElement('input');
                    altInput.type = 'text';
                    altInput.placeholder = 'Alt text (optional)';
                    altInput.className = 'lazy-tiptap-upload-input lazy-tiptap-upload-alt';

                    const submitBtn = document.createElement('button');
                    submitBtn.type = 'button';
                    submitBtn.className = 'lazy-tiptap-upload-submit';
                    submitBtn.textContent = 'Insert';

                    const submitUrl = () => {
                        const raw = urlInput.value.trim();
                        if (!raw) {
                            showStatus('Please enter an image URL.', true);
                            urlInput.focus();
                            return;
                        }
                        if (!isSafeUrl(raw, false)) {
                            showStatus('Invalid URL. Use https://, http://, or a relative /path.', true);
                            urlInput.focus();
                            return;
                        }
                        replaceWithImage(raw, altInput.value.trim());
                    };

                    submitBtn.addEventListener('click', (e) => {
                        e.preventDefault();
                        submitUrl();
                    });

                    const onKey = (e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            submitUrl();
                        } else if (e.key === 'Escape') {
                            e.preventDefault();
                            removeSelf();
                        }
                    };
                    urlInput.addEventListener('keydown', onKey);
                    altInput.addEventListener('keydown', onKey);

                    form.append(urlInput, altInput, submitBtn);
                    dom.appendChild(form);

                    if (!allowUpload) {
                        queueMicrotask(() => urlInput.focus());
                    }
                }

                dom.appendChild(statusEl);

                if (!prefersReducedMotion()) {
                    queueMicrotask(() => {
                        animate(
                            dom,
                            { opacity: [0, 1], y: [-6, 0], scale: [0.98, 1] },
                            { type: 'spring', stiffness: 420, damping: 24, mass: 0.6 },
                        );
                    });
                }

                return {
                    dom,
                    stopEvent: () => true,
                    ignoreMutation: () => true,
                };
            };
        },
    });
}

function buildExtensions(cfg) {
    const tools = new Set(Array.isArray(cfg.tools) ? cfg.tools : []);
    const has = (name) => tools.has(name);

    const extensions = [
        StarterKit.configure({
            heading: has('heading') ? { levels: [1, 2, 3, 4] } : false,
            bold: has('bold') ? {} : false,
            italic: has('italic') ? {} : false,
            underline: has('underline') ? {} : false,
            strike: has('strike') ? {} : false,
            code: has('code') || has('codeBlock') ? {} : false,
            codeBlock: has('codeBlock') ? {} : false,
            blockquote: has('blockquote') ? {} : false,
            bulletList: has('bulletList') ? {} : false,
            orderedList: has('orderedList') ? {} : false,
            horizontalRule: has('horizontalRule') ? {} : false,
            undoRedo: has('undo') || has('redo') ? {} : false,
            link: has('link')
                ? {
                    openOnClick: false,
                    autolink: true,
                    HTMLAttributes: {
                        rel: 'noopener noreferrer',
                    },
                }
                : false,
        }),
        Placeholder.configure({
            placeholder: cfg.placeholder || 'Start writing...',
        }),
    ];

    if (cfg.showCount || cfg.maxlength) {
        extensions.push(
            CharacterCount.configure({
                limit: cfg.maxlength || null,
            })
        );
    }

    if (has('highlight')) {
        extensions.push(Highlight.configure({ multicolor: true }));
    }

    if (has('subscript')) {
        extensions.push(Subscript);
    }

    if (has('superscript')) {
        extensions.push(Superscript);
    }

    if (has('align')) {
        const alignTypes = ['paragraph'];
        if (has('heading')) alignTypes.push('heading');
        if (has('image')) alignTypes.push('image');

        extensions.push(
            TextAlign.configure({
                types: alignTypes,
            })
        );
    }

    if (has('taskList')) {
        extensions.push(TaskList, TaskItem.configure({ nested: true }));
    }

    if (has('image')) {
        extensions.push(
            Image.configure({
                allowBase64: false,
            }),
            createImageUploadNode(cfg)
        );
    }

    if (has('table')) {
        extensions.push(
            Table.configure({ resizable: false }),
            TableRow,
            TableHeader,
            TableCell
        );
    }

    if (has('color')) {
        extensions.push(TextStyle, Color);
    }

    if (has('search')) {
        extensions.push(SearchHighlight);
    }

    if (has('ai') || cfg.aiUrl) {
        extensions.push(AiDiffExtension);
    }

    return extensions;
}

class TiptapComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.tiptap';
    static EVENT_PREFIX = 'lazy-tiptap-';

    constructor(element) {
        super(element);
        this.contentEl = element.querySelector('[data-lazy-tiptap-content]');
        this.inputEl = element.querySelector('[data-lazy-tiptap-input]');
        this.countEl = element.querySelector('[data-lazy-tiptap-count]');
        this.tableBarEl = element.querySelector('[data-tiptap-table-bar]');
        this.headingLabelEl = element.querySelector('[data-tiptap-heading-label]');
        this.config = this.parseConfig();
        this.editor = null;
        this.searchMatches = [];
        this.searchIndex = -1;
        this.aiAbort = null;
        this.aiPending = null;
        this.aiState = 'idle';
        this.aiSelectionRange = null;
        this.aiSurfaceAnim = null;
        this.aiMenuAnim = null;
        this.aiMenuOpen = false;
        this.aiErrorAnim = null;
        this.openOverlay = null;
        this.overlayAnims = new Map();
        this.repositionBound = () => this.repositionOpenOverlay();

        if (this.contentEl && this.inputEl) {
            this.mount();
        }
    }

    parseConfig() {
        try {
            return JSON.parse(this.element.dataset.tiptapConfig || '{}');
        } catch {
            return {};
        }
    }

    mount() {
        this.destroy();
        this.contentEl.innerHTML = '';

        const initialHtml = this.inputEl.value || '';

        this.editor = new Editor({
            element: this.contentEl,
            extensions: buildExtensions(this.config),
            content: initialHtml,
            editable: this.config.editable !== false,
            onUpdate: ({ editor }) => {
                if (editor.isDestroyed) return;
                if (this.aiPending) {
                    this.clearAiDiff(false);
                }
                const html = editor.isEmpty ? '' : stripUploadPlaceholders(editor.getHTML());
                if (this.inputEl.value !== html) {
                    this.inputEl.value = html;
                    this.inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                    this.inputEl.dispatchEvent(new Event('change', { bubbles: true }));
                    this.emit('lazy-tiptap-change', { id: this.element.id, html, text: editor.getText() });
                }
                this.syncUI();
                const searchMenu = this.element.querySelector('[data-tiptap-dropdown-menu="search"]');
                if (searchMenu && !searchMenu.hidden) {
                    this.runSearch(false);
                }
            },
            onSelectionUpdate: () => {
                if (this.editor?.isDestroyed) return;
                this.syncUI();
            },
        });

        this.syncUI();
        activeInstances.add(this);
    }

    syncUI() {
        if (!this.editor) return;

        this.updateToolbarStates();
        this.updateCounter();
        this.updateTableBar();
    }

    updateToolbarStates() {
        const buttons = this.element.querySelectorAll('[data-tiptap-cmd]');
        buttons.forEach((btn) => {
            const cmd = btn.getAttribute('data-tiptap-cmd');
            let active = false;
            let disabled = false;

            if (cmd === 'paragraph') {
                active = this.editor.isActive('paragraph');
            } else if (cmd?.startsWith('heading:')) {
                const level = Number(cmd.split(':')[1]);
                active = this.editor.isActive('heading', { level });
            } else if (cmd?.startsWith('align:')) {
                const align = cmd.split(':')[1];
                active = this.editor.isActive({ textAlign: align });
            } else if (cmd === 'undo') {
                disabled = !this.editor.can().undo();
            } else if (cmd === 'redo') {
                disabled = !this.editor.can().redo();
            } else if (cmd === 'table') {
                active = this.editor.isActive('table');
            } else if (cmd === 'fullscreen') {
                active = this.element.getAttribute('data-fullscreen') === 'true';
            } else if (cmd === 'codeBlock:off') {
                active = false;
                disabled = !this.editor.isActive('codeBlock');
            } else if (cmd.startsWith('codeBlock:')) {
                const lang = cmd.slice('codeBlock:'.length);
                active = this.editor.isActive('codeBlock') && (this.editor.getAttributes('codeBlock').language || '') === lang;
            } else if (cmd === 'horizontalRule' || cmd === 'clearFormat' || cmd === 'image') {
                active = false;
            } else if (cmd) {
                active = this.editor.isActive(cmd);
            }

            btn.setAttribute('data-active', active ? 'true' : 'false');
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.disabled = disabled;
        });

        // Heading dropdown active label & state
        const headingTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="heading"]');
        if (headingTrigger && this.headingLabelEl) {
            let activeHeading = null;
            for (const level of [1, 2, 3, 4]) {
                if (this.editor.isActive('heading', { level })) {
                    activeHeading = `H${level}`;
                    break;
                }
            }
            this.headingLabelEl.textContent = activeHeading || 'H';
            headingTrigger.setAttribute('data-active', activeHeading ? 'true' : 'false');
        }

        // List dropdown active state
        const listTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="list"]');
        if (listTrigger) {
            const listActive =
                this.editor.isActive('bulletList') ||
                this.editor.isActive('orderedList') ||
                this.editor.isActive('taskList');
            listTrigger.setAttribute('data-active', listActive ? 'true' : 'false');
        }

        // Code block dropdown active state
        const codeBlockTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="codeBlock"]');
        if (codeBlockTrigger) {
            codeBlockTrigger.setAttribute('data-active', this.editor.isActive('codeBlock') ? 'true' : 'false');
        }

        // Highlight dropdown active state
        const highlightTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="highlight"]');
        if (highlightTrigger) {
            highlightTrigger.setAttribute('data-active', this.editor.isActive('highlight') ? 'true' : 'false');
        }

        // Link dropdown active state
        const linkTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="link"]');
        if (linkTrigger) {
            linkTrigger.setAttribute('data-active', this.editor.isActive('link') ? 'true' : 'false');
        }

        // Search dropdown active state
        const searchTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="search"]');
        if (searchTrigger) {
            searchTrigger.setAttribute('data-active', this.openOverlay === 'search' ? 'true' : 'false');
        }

        // Table dropdown active state
        const tableTrigger = this.element.querySelector('[data-tiptap-dropdown-trigger="table"]');
        if (tableTrigger) {
            tableTrigger.setAttribute('data-active', this.editor.isActive('table') ? 'true' : 'false');
        }
    }

    updateCounter() {
        if (!this.countEl || !this.editor?.storage?.characterCount) return;

        const chars = this.editor.storage.characterCount.characters();
        const words = this.editor.storage.characterCount.words();
        const limit = this.config.maxlength;

        this.countEl.textContent = limit
            ? `${words} words · ${chars} / ${limit} chars`
            : `${words} words · ${chars} chars`;
    }

    updateTableBar() {
        if (!this.tableBarEl || !this.editor) return;
        this.tableBarEl.hidden = !this.editor.isActive('table');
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
        if (name === 'search') {
            left = rect.right - menuRect.width;
        } else if (name === 'highlight' || name === 'link' || name === 'table') {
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

        const originX = name === 'search' ? 'right' : (name === 'highlight' || name === 'link' || name === 'table' ? 'center' : 'left');
        menu.style.transformOrigin = `${originY} ${originX}`;
        menu.dataset.placement = originY;
    }

    repositionOpenOverlay() {
        if (!this.openOverlay) return;
        const menu = this.element.querySelector(`[data-tiptap-dropdown-menu="${this.openOverlay}"]`);
        const trigger = this.element.querySelector(`[data-tiptap-dropdown-trigger="${this.openOverlay}"]`);
        if (menu && trigger && !menu.hidden) {
            this.positionOverlay(this.openOverlay, trigger, menu);
        }
    }

    closeOverlay(name, immediate = false) {
        const menu = this.element.querySelector(`[data-tiptap-dropdown-menu="${name}"]`);
        const trigger = this.element.querySelector(`[data-tiptap-dropdown-trigger="${name}"]`);
        if (!menu || menu.hidden) return;

        if (this.openOverlay === name) {
            this.openOverlay = null;
            window.removeEventListener('scroll', this.repositionBound, true);
            window.removeEventListener('resize', this.repositionBound);
        }
        trigger?.setAttribute('aria-expanded', 'false');
        LazyUI.floating?.markClosing(menu);

        if (name === 'search') {
            this.clearSearchHighlights();
        }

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

        const isTop = menu.dataset.placement === 'bottom';
        const anim = animate(
            menu,
            { opacity: [1, 0], y: [0, isTop ? 4 : -4], scale: [1, 0.97] },
            { duration: 0.11, ease: [0.32, 0.72, 0, 1] },
        );
        this.overlayAnims.set(name, anim);
        anim.then(finalize);
    }

    closeDropdowns(immediate = false) {
        this.element.querySelectorAll('[data-tiptap-dropdown-menu]').forEach((menu) => {
            const name = menu.getAttribute('data-tiptap-dropdown-menu');
            if (name && !menu.hidden) {
                this.closeOverlay(name, immediate);
            }
        });
        this.openOverlay = null;
        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);
        this.updateToolbarStates();
    }

    toggleDropdown(name) {
        const menu = this.element.querySelector(`[data-tiptap-dropdown-menu="${name}"]`);
        const trigger = this.element.querySelector(`[data-tiptap-dropdown-trigger="${name}"]`);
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
        this.updateToolbarStates();

        if (!prefersReducedMotion()) {
            const isTop = menu.dataset.placement === 'bottom';
            const anim = animate(
                menu,
                { opacity: [0, 1], y: [isTop ? 6 : -6, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 },
            );
            this.overlayAnims.set(name, anim);
        }

        if (name === 'link') {
            const input = menu.querySelector('[data-tiptap-link-input]');
            const openBtn = menu.querySelector('[data-tiptap-link-open]');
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
        } else if (name === 'search') {
            const input = menu.querySelector('[data-tiptap-search-input]');
            this.runSearch(false);
            if (input) {
                queueMicrotask(() => {
                    input.focus();
                    input.select();
                });
            }
        } else if (name === 'codeBlock') {
            const input = menu.querySelector('[data-tiptap-code-input]');
            const currentLang = this.editor?.isActive('codeBlock')
                ? (this.editor.getAttributes('codeBlock').language || '')
                : '';
            this.codeSuggestionIndex = -1;
            if (input) {
                input.value = currentLang;
                this.filterCodeSuggestions('');
                queueMicrotask(() => {
                    input.focus();
                    input.select();
                });
            }
        } else if (name === 'table') {
            this.previewTableGrid(3, 3);
        }
    }

    closePanels() {
        this.element.querySelectorAll('[data-tiptap-panel]').forEach((panel) => {
            panel.hidden = true;
        });
        this.updateToolbarStates();
    }

    togglePanel(name) {
        const target = this.element.querySelector(`[data-tiptap-panel="${name}"]`);
        if (!target) return;

        const shouldOpen = target.hidden;
        this.closeDropdowns();
        this.closePanels();

        if (!shouldOpen) return;

        target.hidden = false;
        this.updateToolbarStates();

        if (name === 'search') {
            const searchInput = target.querySelector('[data-tiptap-search-input]');
            const status = target.querySelector('[data-tiptap-search-status]');
            if (status) status.textContent = '';
            this.searchCursor = 0;
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
        }
    }

    setFullscreen(enabled) {
        const isFs = Boolean(enabled);
        this.element.setAttribute('data-fullscreen', isFs ? 'true' : 'false');

        const enterIcon = this.element.querySelector('[data-tiptap-fs-enter]');
        const exitIcon = this.element.querySelector('[data-tiptap-fs-exit]');
        enterIcon?.classList.toggle('hidden', isFs);
        exitIcon?.classList.toggle('hidden', !isFs);

        const anyFs = Array.from(activeInstances).some(
            (inst) => inst.element.getAttribute('data-fullscreen') === 'true'
        );
        document.body.style.overflow = anyFs ? 'hidden' : '';

        this.updateToolbarStates();
        if (isFs && this.editor && !this.editor.isDestroyed) {
            this.editor.commands.focus();
        }
    }

    toggleFullscreen() {
        const current = this.element.getAttribute('data-fullscreen') === 'true';
        this.setFullscreen(!current);
    }

    runCommand(cmd) {
        if (!this.editor) return;

        if (cmd === 'search') {
            this.togglePanel('search');
            return;
        }
        if (cmd === 'fullscreen') {
            this.toggleFullscreen();
            return;
        }
        if (cmd === 'image') {
            this.closeDropdowns();
            this.editor.chain().focus().insertContent({ type: 'imageUpload' }).run();
            return;
        }

        const chain = this.editor.chain().focus();

        if (cmd === 'paragraph') chain.setParagraph().run();
        else if (cmd.startsWith('heading:')) chain.toggleHeading({ level: Number(cmd.split(':')[1]) }).run();
        else if (cmd === 'bold') chain.toggleBold().run();
        else if (cmd === 'italic') chain.toggleItalic().run();
        else if (cmd === 'underline') chain.toggleUnderline().run();
        else if (cmd === 'strike') chain.toggleStrike().run();
        else if (cmd === 'subscript') chain.toggleSubscript().run();
        else if (cmd === 'superscript') chain.toggleSuperscript().run();
        else if (cmd === 'code') chain.toggleCode().run();
        else if (cmd.startsWith('align:')) chain.setTextAlign(cmd.split(':')[1]).run();
        else if (cmd === 'bulletList') chain.toggleBulletList().run();
        else if (cmd === 'orderedList') chain.toggleOrderedList().run();
        else if (cmd === 'taskList') chain.toggleTaskList().run();
        else if (cmd === 'blockquote') chain.toggleBlockquote().run();
        else if (cmd === 'codeBlock:off') {
            if (this.editor.isActive('codeBlock')) chain.toggleCodeBlock().run();
        } else if (cmd.startsWith('codeBlock:')) {
            const lang = cmd.slice('codeBlock:'.length) || null;
            if (this.editor.isActive('codeBlock')) chain.updateAttributes('codeBlock', { language: lang }).run();
            else chain.setCodeBlock({ language: lang }).run();
        } else if (cmd === 'codeBlock') chain.toggleCodeBlock().run();
        else if (cmd === 'horizontalRule') chain.setHorizontalRule().run();
        else if (cmd === 'table') chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        else if (cmd === 'clearFormat') chain.unsetAllMarks().clearNodes().run();
        else if (cmd === 'undo') chain.undo().run();
        else if (cmd === 'redo') chain.redo().run();

        this.closeDropdowns();
    }

    applyHighlight(color) {
        if (!this.editor) return;
        if (color === 'unset') {
            this.editor.chain().focus().unsetHighlight().run();
        } else {
            this.editor.chain().focus().setHighlight({ color }).run();
        }
        this.closeDropdowns();
    }

    previewTableGrid(rows, cols) {
        const label = this.element.querySelector('[data-tiptap-table-label]');
        if (label) {
            label.textContent = `${rows} × ${cols}`;
        }
        this.element.querySelectorAll('[data-tiptap-table-cell]').forEach((cell) => {
            const r = Number(cell.getAttribute('data-row'));
            const c = Number(cell.getAttribute('data-col'));
            cell.setAttribute('data-active', r <= rows && c <= cols ? 'true' : 'false');
        });
    }

    insertTableSize(rows, cols) {
        if (!this.editor) return;
        const withHeaderRow = Boolean(this.element.querySelector('[data-tiptap-table-header]')?.checked ?? true);
        this.editor.chain().focus().insertTable({ rows, cols, withHeaderRow }).run();
        this.closeDropdowns();
    }

    runTableCommand(cmd) {
        if (!this.editor) return;
        const chain = this.editor.chain().focus();
        if (typeof chain[cmd] === 'function') {
            chain[cmd]().run();
        }
    }

    applyLink() {
        const input = this.element.querySelector('[data-tiptap-link-input]');
        if (!input || !this.editor) return;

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
        this.editor?.chain().focus().extendMarkRange('link').unsetLink().run();
        this.closeDropdowns();
    }

    filterCodeSuggestions(query = '') {
        const list = this.element.querySelector('[data-tiptap-code-suggestions]');
        if (!list) return;

        const q = String(query).trim().toLowerCase();
        const items = Array.from(list.querySelectorAll('[data-tiptap-code-suggestion]'));
        const currentLang = this.editor?.isActive('codeBlock')
            ? (this.editor.getAttributes('codeBlock').language || '')
            : null;

        let visibleCount = 0;
        let firstVisible = null;

        items.forEach((item) => {
            const slug = (item.getAttribute('data-tiptap-code-suggestion') || '').toLowerCase();
            const label = (item.getAttribute('data-label') || '').toLowerCase();
            const matched = !q || slug.includes(q) || label.includes(q);
            item.hidden = !matched;
            item.setAttribute('data-active', 'false');
            if (matched) {
                visibleCount++;
                if (!firstVisible) firstVisible = item;
                if (!q && currentLang !== null && slug === currentLang) {
                    item.setAttribute('data-active', 'true');
                }
            }
        });

        this.codeSuggestionIndex = -1;
        if (q && firstVisible) {
            firstVisible.setAttribute('data-active', 'true');
        }
        list.hidden = visibleCount === 0;
    }

    stepCodeSuggestion(delta) {
        const list = this.element.querySelector('[data-tiptap-code-suggestions]');
        if (!list || list.hidden) return;

        const visible = Array.from(list.querySelectorAll('[data-tiptap-code-suggestion]')).filter((el) => !el.hidden);
        if (visible.length === 0) return;

        this.codeSuggestionIndex = (this.codeSuggestionIndex + delta + visible.length) % visible.length;
        visible.forEach((el, idx) => {
            const active = idx === this.codeSuggestionIndex;
            el.setAttribute('data-active', active ? 'true' : 'false');
            if (active) el.scrollIntoView({ block: 'nearest' });
        });
    }

    applyCodeBlock(explicitLang = null) {
        if (!this.editor) return;

        let lang = explicitLang;
        if (lang === null) {
            const list = this.element.querySelector('[data-tiptap-code-suggestions]');
            const visible = list && !list.hidden
                ? Array.from(list.querySelectorAll('[data-tiptap-code-suggestion]')).filter((el) => !el.hidden)
                : [];
            if (this.codeSuggestionIndex >= 0 && visible[this.codeSuggestionIndex]) {
                lang = visible[this.codeSuggestionIndex].getAttribute('data-tiptap-code-suggestion') || '';
            } else {
                const input = this.element.querySelector('[data-tiptap-code-input]');
                const raw = (input?.value || '').trim().toLowerCase();
                lang = raw.replace(/[^a-z0-9_+-]/g, '');
            }
        }

        const attr = lang || null;
        const chain = this.editor.chain().focus();
        if (this.editor.isActive('codeBlock')) {
            chain.updateAttributes('codeBlock', { language: attr }).run();
        } else {
            chain.setCodeBlock({ language: attr }).run();
        }
        this.closeDropdowns();
    }

    unsetCodeBlock() {
        if (this.editor?.isActive('codeBlock')) {
            this.editor.chain().focus().toggleCodeBlock().run();
        }
        this.closeDropdowns();
    }

    getVisibleAiSurface(dock) {
        return (
            [
                dock.querySelector('[data-tiptap-ai-composer]'),
                dock.querySelector('[data-tiptap-ai-loading]'),
                dock.querySelector('[data-tiptap-ai-review]'),
                dock.querySelector('[data-tiptap-ai-restore]'),
            ].find((el) => el && !el.hidden) || null
        );
    }

    resetAiSurfaceStyles(dock) {
        this.aiSurfaceAnim?.stop?.();
        this.aiSurfaceAnim = null;
        dock.querySelectorAll('[data-tiptap-ai-composer], [data-tiptap-ai-loading], [data-tiptap-ai-review], [data-tiptap-ai-restore]').forEach((el) => {
            el.style.width = '';
            el.style.height = '';
            el.style.overflow = '';
            el.style.opacity = '';
            el.style.transform = '';
        });
    }

    setAiMenuOpen(open) {
        const menu = this.element.querySelector('[data-tiptap-ai-menu]');
        if (!menu) return;

        const shouldOpen = Boolean(open);
        if (shouldOpen === this.aiMenuOpen && menu.hidden === !shouldOpen) return;
        this.aiMenuOpen = shouldOpen;
        this.aiMenuAnim?.stop?.();

        if (shouldOpen) {
            menu.hidden = false;
            if (prefersReducedMotion()) {
                menu.style.opacity = '';
                menu.style.transform = '';
                return;
            }
            menu.style.transformOrigin = 'bottom left';
            const anim = animate(
                menu,
                { opacity: [0, 1], y: [8, 0], scale: [0.96, 1] },
                { type: 'spring', stiffness: 460, damping: 28, mass: 0.58 },
            );
            this.aiMenuAnim = anim;
            anim.then(() => {
                if (this.aiMenuAnim !== anim) return;
                menu.style.opacity = '';
                menu.style.transform = '';
            });
        } else {
            if (menu.hidden) return;
            if (prefersReducedMotion()) {
                menu.hidden = true;
                return;
            }
            menu.style.transformOrigin = 'bottom left';
            const anim = animate(
                menu,
                { opacity: [1, 0], y: [0, 6], scale: [1, 0.97] },
                { duration: 0.13, ease: [0.32, 0.72, 0, 1] },
            );
            this.aiMenuAnim = anim;
            anim.then(() => {
                if (this.aiMenuAnim !== anim || this.aiMenuOpen) return;
                menu.hidden = true;
                menu.style.opacity = '';
                menu.style.transform = '';
            });
        }
    }

    setAiState(nextState) {
        const dock = this.element.querySelector('[data-tiptap-ai-dock]');
        if (!dock) return;

        const prevState = this.aiState;
        const shouldAnimate = !prefersReducedMotion() && prevState !== nextState;

        this.resetAiSurfaceStyles(dock);
        const prevEl = shouldAnimate ? this.getVisibleAiSurface(dock) : null;
        const prevRect = prevEl ? prevEl.getBoundingClientRect() : null;

        this.aiState = nextState;
        dock.dataset.state = nextState;
        this.element.setAttribute('data-ai-review', nextState === 'review' ? 'true' : 'false');

        const composer = dock.querySelector('[data-tiptap-ai-composer]');
        const loading = dock.querySelector('[data-tiptap-ai-loading]');
        const review = dock.querySelector('[data-tiptap-ai-review]');
        const restore = dock.querySelector('[data-tiptap-ai-restore]');
        const handle = dock.querySelector('[data-tiptap-ai-handle]');
        const input = dock.querySelector('[data-tiptap-ai-input]');

        const showComposer = nextState === 'idle' || nextState === 'focused';
        if (composer) composer.hidden = !showComposer;
        if (loading) loading.hidden = nextState !== 'loading';
        if (review) review.hidden = nextState !== 'review';
        if (restore) restore.hidden = nextState !== 'minimized';
        if (handle) handle.hidden = nextState === 'minimized';

        if (input) {
            if (nextState === 'idle') {
                input.placeholder = 'Ask about this document or request a change...';
                input.style.height = '';
            } else if (nextState === 'focused') {
                const hasSelection = Boolean(this.aiSelectionRange && !this.aiSelectionRange.empty);
                input.placeholder = hasSelection
                    ? 'Edit selected text with AI...'
                    : (this.editor?.isEmpty ? 'Ask AI to write something...' : 'Edit this document with AI...');
                this.syncAiTextarea();
            }
        }

        const badge = dock.querySelector('[data-tiptap-ai-scope-badge]');
        if (badge) {
            const hasSelection = Boolean(this.aiSelectionRange && !this.aiSelectionRange.empty);
            badge.hidden = !(nextState === 'focused' && hasSelection);
        }

        this.setAiMenuOpen(nextState === 'focused' && !(input?.value?.trim()));

        if (shouldAnimate && prevRect) {
            const nextEl = this.getVisibleAiSurface(dock);
            if (nextEl) {
                const nextRect = nextEl.getBoundingClientRect();
                const isSameSurface = prevEl === nextEl;
                const widthChanged = Math.abs(prevRect.width - nextRect.width) > 1;
                const heightChanged = Math.abs(prevRect.height - nextRect.height) > 1;

                if (isSameSurface && heightChanged) {
                    nextEl.style.overflow = 'hidden';
                    const anim = animate(
                        nextEl,
                        { height: [`${prevRect.height}px`, `${nextRect.height}px`] },
                        { type: 'spring', stiffness: 440, damping: 32, mass: 0.7 },
                    );
                    this.aiSurfaceAnim = anim;
                    anim.then(() => {
                        if (this.aiSurfaceAnim !== anim) return;
                        nextEl.style.height = '';
                        nextEl.style.overflow = '';
                        this.aiSurfaceAnim = null;
                    });
                } else if (!isSameSurface) {
                    const keyframes = {
                        opacity: [0.45, 1],
                        scale: [0.97, 1],
                    };
                    if (widthChanged) keyframes.width = [`${prevRect.width}px`, `${nextRect.width}px`];
                    if (heightChanged) keyframes.height = [`${prevRect.height}px`, `${nextRect.height}px`];

                    nextEl.style.overflow = 'hidden';
                    const anim = animate(
                        nextEl,
                        keyframes,
                        { type: 'spring', stiffness: 420, damping: 30, mass: 0.65 },
                    );
                    this.aiSurfaceAnim = anim;
                    anim.then(() => {
                        if (this.aiSurfaceAnim !== anim) return;
                        nextEl.style.width = '';
                        nextEl.style.height = '';
                        nextEl.style.overflow = '';
                        nextEl.style.opacity = '';
                        nextEl.style.transform = '';
                        this.aiSurfaceAnim = null;
                    });
                }
            }
        }
    }

    syncAiTextarea() {
        const input = this.element.querySelector('[data-tiptap-ai-input]');
        const sendBtn = this.element.querySelector('[data-tiptap-ai-send]');
        if (!input) return;

        input.style.height = 'auto';
        input.style.height = `${Math.min(input.scrollHeight, 96)}px`;

        const hasText = input.value.trim().length > 0;
        if (sendBtn) {
            sendBtn.dataset.ready = hasText ? 'true' : 'false';
        }
        if (this.aiState === 'focused') {
            this.setAiMenuOpen(!hasText);
        }
    }

    focusAiDock() {
        if (!this.editor || this.aiState === 'loading' || this.aiState === 'review') return;

        if (this.aiState !== 'focused') {
            const sel = this.editor.state.selection;
            this.aiSelectionRange = sel ? { from: sel.from, to: sel.to, empty: sel.empty } : null;
            this.setAiError('');
            this.setAiState('focused');
        }
    }

    collapseAiDock() {
        if (this.aiState !== 'focused') return;
        const input = this.element.querySelector('[data-tiptap-ai-input]');
        if (input) input.blur();
        this.setAiState('idle');
    }

    toggleAiMinimize() {
        if (this.aiState === 'minimized') {
            this.setAiState('idle');
            return;
        }
        if (this.aiState === 'loading') {
            this.cancelAiRequest();
        } else if (this.aiState === 'review') {
            this.rejectAiDiff();
        }
        this.setAiState('minimized');
    }

    setAiError(message) {
        const errorWrap = this.element.querySelector('[data-tiptap-ai-error]');
        const errorText = this.element.querySelector('[data-tiptap-ai-error-text]');
        if (!errorWrap) return;

        this.aiErrorAnim?.stop?.();
        this.aiErrorAnim = null;

        if (message) {
            if (errorText) errorText.textContent = message;
            const wasHidden = errorWrap.hidden;
            errorWrap.hidden = false;
            if (wasHidden && !prefersReducedMotion()) {
                const anim = animate(
                    errorWrap,
                    { opacity: [0, 1], y: [6, 0], scale: [0.96, 1] },
                    { type: 'spring', stiffness: 460, damping: 28, mass: 0.58 },
                );
                this.aiErrorAnim = anim;
            }
        } else if (!errorWrap.hidden) {
            if (prefersReducedMotion()) {
                errorWrap.hidden = true;
                if (errorText) errorText.textContent = '';
                return;
            }
            const anim = animate(
                errorWrap,
                { opacity: [1, 0], y: [0, 4], scale: [1, 0.97] },
                { duration: 0.12, ease: [0.32, 0.72, 0, 1] },
            );
            this.aiErrorAnim = anim;
            anim.then(() => {
                if (this.aiErrorAnim !== anim) return;
                errorWrap.hidden = true;
                errorWrap.style.opacity = '';
                errorWrap.style.transform = '';
                if (errorText) errorText.textContent = '';
                this.aiErrorAnim = null;
            });
        }
    }

    setAiDiff(pending) {
        this.aiPending = pending;
        if (this.editor?.storage?.lazyAiDiff) {
            this.editor.storage.lazyAiDiff.pending = pending;
            this.editor.view.dispatch(this.editor.state.tr.setMeta(aiDiffKey, true));
        }
    }

    clearAiDiff(resetState = true) {
        this.setAiDiff(null);
        if (resetState && this.aiState === 'review') {
            this.setAiState('idle');
        }
    }

    cancelAiRequest(silent = false) {
        if (this.aiAbort) {
            this.aiAbort.abort();
            this.aiAbort = null;
        }
        if (!silent && this.aiState === 'loading') {
            this.setAiError('');
            this.setAiState('idle');
        }
    }

    async runAiPrompt(explicitPrompt = null) {
        if (!this.editor) return;

        const input = this.element.querySelector('[data-tiptap-ai-input]');
        const prompt = String(explicitPrompt ?? input?.value ?? '').trim();
        if (!prompt) {
            this.focusAiDock();
            input?.focus();
            return;
        }

        if (this.aiState !== 'focused') {
            const sel = this.editor.state.selection;
            this.aiSelectionRange = sel ? { from: sel.from, to: sel.to, empty: sel.empty } : null;
        }

        this.cancelAiRequest(true);
        this.clearAiDiff(false);
        this.setAiError('');

        const range = this.aiSelectionRange;
        const hasSelection = Boolean(range && !range.empty && range.from < range.to);
        let scope;
        let content;

        if (hasSelection) {
            scope = 'selection';
            content = serializeSelectionHtml(this.editor, range.from, range.to);
        } else if (!this.editor.isEmpty) {
            scope = 'document';
            content = this.getHTML();
        } else {
            scope = 'insert';
            content = null;
        }

        const tools = Array.isArray(this.config.tools) ? this.config.tools : [];
        const controller = new AbortController();
        this.aiAbort = controller;
        this.setAiState('loading');

        try {
            let rawResult;

            if (this.config.aiUrl) {
                const headers = {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                };
                const csrf = getCsrfToken();
                if (csrf) headers['X-CSRF-TOKEN'] = csrf;

                const response = await fetch(this.config.aiUrl, {
                    method: 'POST',
                    credentials: 'same-origin',
                    signal: controller.signal,
                    headers,
                    body: JSON.stringify({ prompt, scope, content, tools }),
                });

                if (!response.ok) {
                    let message = `AI request failed (${response.status})`;
                    try {
                        const err = await response.json();
                        if (err?.message) message = err.message;
                    } catch {}
                    throw new Error(message);
                }

                rawResult = await response.json();
            } else {
                rawResult = await new Promise((resolve, reject) => {
                    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
                    controller.signal.addEventListener('abort', onAbort, { once: true });

                    const event = new CustomEvent('lazy-tiptap-ai', {
                        bubbles: true,
                        cancelable: true,
                        detail: {
                            id: this.element.id,
                            prompt,
                            scope,
                            content,
                            tools,
                            signal: controller.signal,
                            resolve: (value) => {
                                controller.signal.removeEventListener('abort', onAbort);
                                resolve(value);
                            },
                            reject: (err) => {
                                controller.signal.removeEventListener('abort', onAbort);
                                reject(err instanceof Error ? err : new Error(String(err || 'AI request failed.')));
                            },
                        },
                    });

                    this.element.dispatchEvent(event);
                });
            }

            if (controller.signal.aborted) return;

            let html = '';
            if (typeof rawResult === 'string') {
                html = stripMarkdownFences(rawResult);
            } else if (typeof rawResult?.html === 'string' && rawResult.html.trim() !== '') {
                html = stripMarkdownFences(rawResult.html);
            } else if (typeof rawResult?.text === 'string' && rawResult.text.trim() !== '') {
                html = plainTextToHtml(rawResult.text);
            }

            const cleanHtml = sanitizePreviewHtml(html);
            if (!cleanHtml) {
                throw new Error('AI returned an empty response.');
            }

            this.aiAbort = null;
            this.setAiDiff({
                scope,
                from: hasSelection ? range.from : 0,
                to: hasSelection ? range.to : this.editor.state.doc.content.size,
                newHtml: cleanHtml,
            });
            this.setAiState('review');
        } catch (err) {
            if (err?.name === 'AbortError' || controller.signal.aborted) {
                return;
            }
            this.aiAbort = null;
            this.setAiState('idle');
            this.setAiError(err?.message || 'Unable to generate AI response.');
        }
    }

    acceptAiDiff() {
        if (!this.editor || !this.aiPending) return;

        const pending = this.aiPending;
        this.setAiDiff(null);

        const docSize = this.editor.state.doc.content.size;
        if (pending.scope === 'selection') {
            const from = Math.max(0, Math.min(pending.from, docSize));
            const to = Math.max(from, Math.min(pending.to, docSize));
            this.editor.chain().focus().insertContentAt({ from, to }, pending.newHtml).run();
        } else {
            this.editor.chain().focus().insertContentAt({ from: 0, to: docSize }, pending.newHtml).run();
        }

        const input = this.element.querySelector('[data-tiptap-ai-input]');
        if (input) {
            input.value = '';
            this.syncAiTextarea();
        }
        this.aiSelectionRange = null;
        this.setAiState('idle');
    }

    rejectAiDiff() {
        this.clearAiDiff(true);
        this.setAiState('idle');
    }

    buildSearchRegex() {
        const input = this.element.querySelector('[data-tiptap-search-input]');
        const fieldWrap = this.element.querySelector('[data-tiptap-search-field]');
        const term = input?.value || '';

        if (fieldWrap) fieldWrap.dataset.invalid = 'false';
        if (!term) return null;

        const matchCase = Boolean(this.element.querySelector('[data-tiptap-search-case]')?.checked);
        const wholeWords = Boolean(this.element.querySelector('[data-tiptap-search-whole]')?.checked);
        const useRegex = Boolean(this.element.querySelector('[data-tiptap-search-regex]')?.checked);

        let pattern = useRegex ? term : escapeRegExp(term);
        if (wholeWords) {
            pattern = `\\b(?:${pattern})\\b`;
        }

        try {
            return new RegExp(pattern, matchCase ? 'g' : 'gi');
        } catch {
            if (fieldWrap) fieldWrap.dataset.invalid = 'true';
            return null;
        }
    }

    clearSearchHighlights() {
        this.searchMatches = [];
        this.searchIndex = -1;
        if (this.editor?.storage?.lazySearchHighlight) {
            this.editor.storage.lazySearchHighlight.matches = [];
            this.editor.storage.lazySearchHighlight.activeIndex = -1;
            this.editor.view.dispatch(this.editor.state.tr.setMeta(searchHighlightKey, true));
        }
    }

    syncSearchDecorations(scrollToActive = false) {
        if (!this.editor) return;

        const countEl = this.element.querySelector('[data-tiptap-search-count]');
        const prevBtn = this.element.querySelector('[data-tiptap-search-prev]');
        const nextBtn = this.element.querySelector('[data-tiptap-search-next]');
        const replaceOneBtn = this.element.querySelector('[data-tiptap-search-replace-one]');
        const replaceAllBtn = this.element.querySelector('[data-tiptap-search-replace-all]');

        const total = this.searchMatches.length;
        const hasMatches = total > 0;

        if (countEl) {
            countEl.textContent = hasMatches ? `${this.searchIndex + 1} / ${total}` : '0 / 0';
        }
        if (prevBtn) prevBtn.disabled = !hasMatches;
        if (nextBtn) nextBtn.disabled = !hasMatches;
        if (replaceOneBtn) replaceOneBtn.disabled = !hasMatches;
        if (replaceAllBtn) replaceAllBtn.disabled = !hasMatches;

        if (this.editor.storage?.lazySearchHighlight) {
            this.editor.storage.lazySearchHighlight.matches = this.searchMatches;
            this.editor.storage.lazySearchHighlight.activeIndex = this.searchIndex;
            const tr = this.editor.state.tr.setMeta(searchHighlightKey, true);
            this.editor.view.dispatch(tr);
        }

        if (scrollToActive && hasMatches && this.searchIndex >= 0) {
            const activeMatch = this.searchMatches[this.searchIndex];
            if (activeMatch) {
                const domPos = this.editor.view.domAtPos(activeMatch.from);
                const el = domPos?.node instanceof Element ? domPos.node : domPos?.node?.parentElement;
                el?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
            }
        }
    }

    runSearch(scrollToActive = false) {
        if (!this.editor) return;

        const regex = this.buildSearchRegex();
        const matches = [];

        if (regex) {
            this.editor.state.doc.descendants((node, pos) => {
                if (!node.isText || !node.text) return;
                regex.lastIndex = 0;
                let match;
                while ((match = regex.exec(node.text)) !== null) {
                    if (match[0].length === 0) {
                        regex.lastIndex++;
                        continue;
                    }
                    matches.push({
                        from: pos + match.index,
                        to: pos + match.index + match[0].length,
                    });
                }
            });
        }

        this.searchMatches = matches;
        this.searchIndex = matches.length > 0 ? Math.min(Math.max(this.searchIndex, 0), matches.length - 1) : -1;
        this.syncSearchDecorations(scrollToActive);
    }

    stepSearch(delta) {
        if (!this.searchMatches.length) {
            this.runSearch(true);
            return;
        }
        const total = this.searchMatches.length;
        this.searchIndex = (this.searchIndex + delta + total) % total;
        this.syncSearchDecorations(true);
    }

    replaceCurrent() {
        if (!this.editor || !this.searchMatches.length || this.searchIndex < 0) return;

        const replaceInput = this.element.querySelector('[data-tiptap-replace-input]');
        const replacement = replaceInput?.value ?? '';
        const match = this.searchMatches[this.searchIndex];
        if (!match) return;

        const tr = this.editor.state.tr.insertText(replacement, match.from, match.to);
        this.editor.view.dispatch(tr);
        this.runSearch(true);
    }

    replaceAll() {
        if (!this.editor || !this.searchMatches.length) return;

        const replaceInput = this.element.querySelector('[data-tiptap-replace-input]');
        const replacement = replaceInput?.value ?? '';

        const tr = this.editor.state.tr;
        for (let i = this.searchMatches.length - 1; i >= 0; i--) {
            tr.insertText(replacement, this.searchMatches[i].from, this.searchMatches[i].to);
        }
        this.editor.view.dispatch(tr);
        this.searchIndex = -1;
        this.runSearch(false);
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

    destroy() {
        this.cancelAiRequest(true);
        this.aiSurfaceAnim?.stop?.();
        this.aiMenuAnim?.stop?.();
        this.aiErrorAnim?.stop?.();
        this.aiPending = null;
        this.element.removeAttribute('data-ai-review');
        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);
        this.overlayAnims.forEach((anim) => anim?.stop?.());
        this.overlayAnims.clear();
        this.openOverlay = null;
        if (this.element.getAttribute('data-fullscreen') === 'true') {
            this.element.setAttribute('data-fullscreen', 'false');
            document.body.style.overflow = '';
        }
        activeInstances.delete(this);
        if (this.editor) {
            this.editor.destroy();
            this.editor = null;
        }
        if (this.contentEl) {
            this.contentEl.innerHTML = '';
        }
    }
}

function initAllEditors() {
    document.querySelectorAll('[data-lazy-tiptap]').forEach((el) => {
        TiptapComponent.getOrCreateInstance(el);
    });
}

function destroyAllEditors() {
    Array.from(activeInstances).forEach((instance) => {
        instance.destroy();
        instance.dispose();
    });
}

const offHandlers = [];
const bindEditor = (eventType, selector, handler) => {
    offHandlers.push(LazyUI.on(eventType, selector, handler));
};

// Preserve ProseMirror text selection when clicking toolbar buttons
bindEditor('mousedown', '[data-lazy-tiptap] [data-tiptap-toolbar] button', (btn, e) => {
    e.preventDefault();
});

// Delegated toolbar, dropdown & panel interactions — note LazyUI.on signature: (matchedEl, event)
bindEditor('click', '[data-lazy-tiptap] [data-tiptap-dropdown-trigger]', (trigger, e) => {
    e.stopPropagation();
    const root = trigger.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).toggleDropdown(trigger.getAttribute('data-tiptap-dropdown-trigger'));
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-highlight]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).applyHighlight(btn.getAttribute('data-tiptap-highlight'));
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-cmd]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).runCommand(btn.getAttribute('data-tiptap-cmd'));
});

bindEditor('mouseover', '[data-lazy-tiptap] [data-tiptap-table-cell]', (cell) => {
    const root = cell.closest('[data-lazy-tiptap]');
    if (!root) return;
    const rows = Number(cell.getAttribute('data-row')) || 1;
    const cols = Number(cell.getAttribute('data-col')) || 1;
    TiptapComponent.getOrCreateInstance(root).previewTableGrid(rows, cols);
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-table-cell]', (cell) => {
    const root = cell.closest('[data-lazy-tiptap]');
    if (!root) return;
    const rows = Number(cell.getAttribute('data-row')) || 3;
    const cols = Number(cell.getAttribute('data-col')) || 3;
    TiptapComponent.getOrCreateInstance(root).insertTableSize(rows, cols);
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-table-cmd]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).runTableCommand(btn.getAttribute('data-tiptap-table-cmd'));
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-link-apply]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).applyLink();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-link-unset]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).unsetLink();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-code-apply]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).applyCodeBlock();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-code-unset]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).unsetCodeBlock();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-code-suggestion]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).applyCodeBlock(btn.getAttribute('data-tiptap-code-suggestion') ?? '');
});

bindEditor('input', '[data-lazy-tiptap] [data-tiptap-code-input]', (input) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).filterCodeSuggestions(input.value);
});

// Prevent dock action buttons from stealing focus before click handlers run
bindEditor('mousedown', '[data-lazy-tiptap] [data-tiptap-ai-dock] button', (btn, e) => {
    e.preventDefault();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-composer]', (composer, e) => {
    if (e.target instanceof Element && e.target.closest('button')) return;
    const root = composer.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);
    inst.focusAiDock();
    composer.querySelector('[data-tiptap-ai-input]')?.focus();
});

bindEditor('focusin', '[data-lazy-tiptap] [data-tiptap-ai-input]', (input) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).focusAiDock();
});

bindEditor('input', '[data-lazy-tiptap] [data-tiptap-ai-input]', (input) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).syncAiTextarea();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-send]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).runAiPrompt();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-cancel]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).cancelAiRequest();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-action]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).runAiPrompt(btn.getAttribute('data-tiptap-ai-action') || '');
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-accept]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).acceptAiDiff();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-reject], [data-lazy-tiptap] [data-tiptap-ai-dismiss]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).rejectAiDiff();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-handle], [data-lazy-tiptap] [data-tiptap-ai-restore]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);
    const wasMinimized = inst.aiState === 'minimized';
    inst.toggleAiMinimize();
    if (wasMinimized) {
        inst.focusAiDock();
        root.querySelector('[data-tiptap-ai-input]')?.focus();
    }
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-ai-error-close]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).setAiError('');
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-search-prev]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).stepSearch(-1);
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-search-next]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).stepSearch(1);
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-search-close]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).closeDropdowns();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-search-replace-one]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).replaceCurrent();
});

bindEditor('click', '[data-lazy-tiptap] [data-tiptap-search-replace-all]', (btn) => {
    const root = btn.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).replaceAll();
});

bindEditor('input', '[data-lazy-tiptap] [data-tiptap-search-input]', (input) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);
    inst.searchIndex = 0;
    inst.runSearch(true);
});

bindEditor('change', '[data-lazy-tiptap] [data-tiptap-search-case], [data-lazy-tiptap] [data-tiptap-search-whole], [data-lazy-tiptap] [data-tiptap-search-regex]', (input) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);
    inst.searchIndex = 0;
    inst.runSearch(true);
});

bindEditor('keydown', '[data-lazy-tiptap] [data-tiptap-link-input]', (input, e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).applyLink();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).closeDropdowns();
    }
});

bindEditor('keydown', '[data-lazy-tiptap] [data-tiptap-code-input]', (input, e) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        inst.stepCodeSuggestion(1);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        inst.stepCodeSuggestion(-1);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        inst.applyCodeBlock();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        inst.closeDropdowns();
    }
});

bindEditor('keydown', '[data-lazy-tiptap] [data-tiptap-ai-input]', (input, e) => {
    const root = input.closest('[data-lazy-tiptap]');
    if (!root) return;
    const inst = TiptapComponent.getOrCreateInstance(root);

    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        inst.runAiPrompt();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        inst.collapseAiDock();
    }
});

bindEditor('keydown', '[data-lazy-tiptap] [data-tiptap-search-input]', (input, e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).stepSearch(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).closeDropdowns();
    }
});

bindEditor('keydown', '[data-lazy-tiptap] [data-tiptap-replace-input]', (input, e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).replaceCurrent();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        const root = input.closest('[data-lazy-tiptap]');
        if (root) TiptapComponent.getOrCreateInstance(root).closeDropdowns();
    }
});

// Clicking the side margins around a centered container focuses the editor cleanly
bindEditor('click', '[data-lazy-tiptap] [data-lazy-tiptap-content]', (contentEl, e) => {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    if (e.target !== contentEl) return;
    const root = contentEl.closest('[data-lazy-tiptap]');
    if (!root) return;
    TiptapComponent.getOrCreateInstance(root).editor?.commands.focus('end');
});

// Close dropdowns & collapse idle AI dock on outside click
bindEditor('click', null, (target) => {
    const el = target instanceof Element ? target : null;
    if (!el || !el.closest('[data-tiptap-dropdown]')) {
        activeInstances.forEach((inst) => inst.closeDropdowns());
    }
    if (!el || !el.closest('[data-tiptap-ai-dock]')) {
        activeInstances.forEach((inst) => {
            if (inst.aiState === 'focused') {
                const input = inst.element.querySelector('[data-tiptap-ai-input]');
                if (!input?.value?.trim()) {
                    inst.collapseAiDock();
                }
            }
        });
    }
});

// Exit fullscreen, cancel/reject AI, or close dropdowns on Escape
bindEditor('keydown', null, (target, e) => {
    if (e.key !== 'Escape') return;
    activeInstances.forEach((inst) => {
        if (inst.aiState === 'review') {
            inst.rejectAiDiff();
            return;
        }
        if (inst.aiState === 'loading') {
            inst.cancelAiRequest();
            return;
        }
        if (inst.aiState === 'focused') {
            inst.collapseAiDock();
            return;
        }
        inst.closeDropdowns();
        if (inst.element.getAttribute('data-fullscreen') === 'true') {
            inst.setFullscreen(false);
        }
    });
});

const offNavigate = LazyUI.onNavigate(destroyAllEditors);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllEditors);
} else {
    initAllEditors();
}
document.addEventListener('livewire:navigated', initAllEditors);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllEditors();
        offHandlers.forEach((off) => off?.());
        offHandlers.length = 0;
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', initAllEditors);
        document.removeEventListener('livewire:navigated', initAllEditors);
    });
}

function resolveEditor(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-tiptap]') ?? (el.hasAttribute?.('data-lazy-tiptap') ? el : null);
    return root ? TiptapComponent.getOrCreateInstance(root) : null;
}

export const LazyTiptap = {
    get: resolveEditor,
};

window.LazyTiptap = LazyTiptap;
