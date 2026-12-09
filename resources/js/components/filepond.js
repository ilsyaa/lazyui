// LazyUI File Upload Component — Powered by FilePond (Standard Form, Livewire wire:model, R2/S3 Presigned PUT, Existing + baseUrl & Reordering)

import * as FilePond from 'filepond';
import FilePondPluginFileValidateSize from 'filepond-plugin-file-validate-size';
import FilePondPluginFileValidateType from 'filepond-plugin-file-validate-type';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import { LazyBaseComponent, LazyUI } from '../core/index.js';

let pluginsRegistered = false;
function ensurePlugins() {
    if (pluginsRegistered) return;
    FilePond.registerPlugin(
        FilePondPluginImagePreview,
        FilePondPluginFileValidateType,
        FilePondPluginFileValidateSize,
    );
    pluginsRegistered = true;
}

function parseJsonScript(root, selector) {
    const script = root.querySelector(selector);
    if (!script) return [];
    try {
        const parsed = JSON.parse(script.textContent || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function resolvePreviewUrl(pathOrUrl, baseUrl = '') {
    if (!pathOrUrl) return '';
    if (/^(?:https?:)?\/\/|^data:|^\//i.test(pathOrUrl)) {
        return pathOrUrl;
    }
    const cleanBase = baseUrl.replace(/\/+$/, '');
    return cleanBase ? `${cleanBase}/${pathOrUrl.replace(/^\/+/, '')}` : pathOrUrl;
}

function buildLocalFiles(existingList = []) {
    return existingList.map((source) => ({
        source: String(source),
        options: {
            type: 'local',
        },
    }));
}

class FileUploadComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.fileupload';
    static EVENT_PREFIX = 'lazy-fileupload-';

    constructor(element) {
        super(element);
        ensurePlugins();

        this.input = element.querySelector('[data-lazy-fileupload-input]');
        if (!this.input) return;

        this.isMultiple = element.hasAttribute('data-multiple');
        this.accept = element.dataset.accept || null;
        this.maxSize = element.dataset.maxSize || null;
        this.maxFiles = element.dataset.maxFiles ? parseInt(element.dataset.maxFiles, 10) : null;
        this.reorderable = element.hasAttribute('data-reorderable');
        this.baseUrl = element.dataset.baseUrl || '';
        this.presignUrl = element.dataset.presignUrl || null;
        this.placeholder = element.dataset.placeholder || null;
        this.wireModel = element.dataset.wireModel || null;
        this.disabled = element.hasAttribute('data-disabled');

        const existingList = parseJsonScript(element, '[data-lazy-fileupload-existing]');
        this.pond = this.createPond(existingList);
    }

    findLivewireComponent() {
        if (!window.Livewire) return null;
        const wireRoot = this.element.closest('[wire\\:id]');
        if (!wireRoot) return null;
        return window.Livewire.find(wireRoot.getAttribute('wire:id'));
    }

    buildServerConfig() {
        const server = {};

        // Load handler for existing (local) files using baseUrl
        server.load = (source, load, error, progress, abort) => {
            const url = resolvePreviewUrl(source, this.baseUrl);
            const controller = new AbortController();

            fetch(url, { signal: controller.signal })
                .then((res) => {
                    if (!res.ok) throw new Error(`Load failed (${res.status})`);
                    return res.blob();
                })
                .then((blob) => {
                    const guessedName = source.startsWith('data:')
                        ? `preview.${(blob.type.split('/')[1] || 'png').replace('+xml', '')}`
                        : source.split('/').pop()?.split('?')[0] || 'file';
                    const file = new File([blob], guessedName, { type: blob.type });
                    load(file);
                })
                .catch((err) => {
                    if (err?.name !== 'AbortError') {
                        error(err?.message || 'Failed to load file');
                    }
                });

            return {
                abort: () => {
                    controller.abort();
                    abort();
                },
            };
        };

        // Mode 1: Direct R2 / S3 Presigned PUT
        if (this.presignUrl) {
            server.process = (_fieldName, file, _metadata, load, error, progress, abort) => {
                let activeXhr = null;
                let aborted = false;

                fetch(this.presignUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                    },
                    body: JSON.stringify({
                        filename: file.name,
                        content_type: file.type || 'application/octet-stream',
                        size: file.size,
                    }),
                })
                    .then((res) => {
                        if (!res.ok) throw new Error(`Presign failed (${res.status})`);
                        return res.json();
                    })
                    .then((data) => {
                        if (aborted) return;
                        if (!data.url) throw new Error('Presign response is missing the "url" field.');

                        const xhr = new XMLHttpRequest();
                        activeXhr = xhr;
                        xhr.open('PUT', data.url, true);
                        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
                        if (data.headers && typeof data.headers === 'object') {
                            Object.entries(data.headers).forEach(([k, v]) => {
                                xhr.setRequestHeader(k, String(v));
                            });
                        }

                        xhr.upload.addEventListener('progress', (e) => {
                            progress(e.lengthComputable, e.loaded, e.total);
                        });

                        xhr.addEventListener('load', () => {
                            if (xhr.status >= 200 && xhr.status < 300) {
                                const serverId = data.key || data.public_url || data.url;
                                load(serverId);
                                this.emit('lazy-fileupload-uploaded', { key: serverId, file });
                            } else {
                                error(`Upload failed (${xhr.status})`);
                            }
                        });

                        xhr.addEventListener('error', () => error('Connection lost during upload'));
                        xhr.send(file);
                    })
                    .catch((err) => {
                        if (!aborted) error(err?.message || 'Upload failed');
                    });

                return {
                    abort: () => {
                        aborted = true;
                        activeXhr?.abort?.();
                        abort();
                    },
                };
            };

            server.revert = (uniqueFileId, load) => {
                this.emit('lazy-fileupload-revert', { key: uniqueFileId });
                load();
            };

            return server;
        }

        // Mode 2: Livewire wire:model integration
        if (this.wireModel) {
            const lw = this.findLivewireComponent();
            if (lw) {
                server.process = (_fieldName, file, _metadata, load, error, progress, abort) => {
                    lw.upload(
                        this.wireModel,
                        file,
                        (uploadedFilename) => load(uploadedFilename),
                        () => error('Livewire upload failed'),
                        (event) => progress(true, event.detail?.progress ?? 0, 100),
                    );

                    return {
                        abort: () => abort(),
                    };
                };

                server.revert = (uniqueFileId, load) => {
                    lw.removeUpload(this.wireModel, uniqueFileId, load);
                };

                return server;
            }
        }

        // Mode 3: Standard Laravel Form (storeAsFile: true) — only load needed for existing
        return server;
    }

    createPond(existingList = []) {
        const useStoreAsFile = !this.presignUrl && !this.wireModel;
        const acceptedTypes = this.accept
            ? this.accept
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
            : null;

        const config = {
            allowMultiple: this.isMultiple,
            allowReorder: this.reorderable && this.isMultiple,
            storeAsFile: useStoreAsFile,
            disabled: this.disabled,
            credits: false,
            imagePreviewHeight: 140,
            imagePreviewMaxFileSize: '5MB',
            imagePreviewUpscale: false,
            server: this.buildServerConfig(),
            files: buildLocalFiles(existingList),
        };

        if (this.placeholder) {
            config.labelIdle = this.placeholder;
        } else {
            const metaParts = [];
            if (this.accept) {
                const formattedAccept = this.accept
                    .split(',')
                    .map((t) => t.trim().replace(/^image\//i, '').replace(/^application\//i, '').replace(/^\./, '').toUpperCase())
                    .filter(Boolean)
                    .join(', ');
                if (formattedAccept) metaParts.push(formattedAccept);
            }
            if (this.maxSize) {
                metaParts.push(`Max ${this.maxSize}`);
            }
            if (this.isMultiple && this.maxFiles) {
                metaParts.push(`Max ${this.maxFiles} files`);
            }
            const subHtml = metaParts.length > 0 ? `<span class="lazy-fp-sub">${metaParts.join(' · ')}</span>` : '';

            config.labelIdle = `
                <span class="lazy-fp-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                </span>
                <span class="lazy-fp-title"><span>Drop files here or</span><span class="filepond--label-action">Browse</span></span>
                ${subHtml}
            `;
        }

        if (this.maxFiles) {
            config.maxFiles = this.maxFiles;
        }
        if (this.maxSize) {
            config.maxFileSize = this.maxSize;
        }
        if (acceptedTypes && acceptedTypes.length > 0) {
            config.acceptedFileTypes = acceptedTypes;
        }

        const pond = FilePond.create(this.input, config);

        pond.on('updatefiles', (files) => {
            this.emit('lazy-fileupload-change', {
                files: files.map((f) => ({
                    id: f.id,
                    serverId: f.serverId,
                    source: f.source,
                    file: f.file,
                    filename: f.filename,
                    fileSize: f.fileSize,
                })),
            });
        });

        pond.on('reorderfiles', (files) => {
            this.emit('lazy-fileupload-reorder', {
                files: files.map((f) => f.serverId || f.filename),
            });
        });

        pond.on('removefile', (_err, fileItem) => {
            if (fileItem?.origin === FilePond.FileOrigin?.LOCAL) {
                this.emit('lazy-fileupload-remove-existing', { source: fileItem.source });
            }
        });

        return pond;
    }

    setExisting(files = []) {
        if (!this.pond) return;
        const arr = typeof files === 'string' ? [files] : Array.isArray(files) ? files : [];
        this.pond.setOptions({ files: buildLocalFiles(arr) });
    }

    clear() {
        this.pond?.removeFiles();
    }

    getPond() {
        return this.pond;
    }

    getFiles() {
        return this.pond ? this.pond.getFiles().map((f) => f.file) : [];
    }

    destroyPond() {
        if (this.pond) {
            this.pond.destroy();
            this.pond = null;
        }
    }
}

function resolveFileUpload(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-fileupload]') ?? (el.hasAttribute?.('data-lazy-fileupload') ? el : null);
    return root ? FileUploadComponent.getOrCreateInstance(root) : null;
}

export const LazyFileUpload = {
    get(target) {
        return resolveFileUpload(target);
    },
};

window.LazyFileUpload = LazyFileUpload;

window.addEventListener('lazy-fileupload-sync', (event) => {
    const detail = event.detail || {};
    if (detail.id && Array.isArray(detail.existing)) {
        LazyFileUpload.get(detail.id)?.setExisting(detail.existing);
    }
});

function initAllFileUploads() {
    document.querySelectorAll('[data-lazy-fileupload]').forEach((el) => {
        FileUploadComponent.getOrCreateInstance(el);
    });
}

document.addEventListener('livewire:navigated', initAllFileUploads);
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllFileUploads);
} else {
    initAllFileUploads();
}

LazyUI.onNavigate(() => {
    document.querySelectorAll('[data-lazy-fileupload]').forEach((el) => {
        const inst = FileUploadComponent.getInstance(el);
        inst?.destroyPond();
        inst?.dispose();
    });
});

export default FileUploadComponent;
