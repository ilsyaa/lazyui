// LazyUI Avatar Upload Component — Zero-dependency avatar picker (Standard Form, Livewire wire:model, S3/R2 Presigned PUT)

import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 14; // r="14" => ~87.96
const SPRING_POP = { type: 'spring', stiffness: 420, damping: 28, mass: 0.65 };
const EASE_OUT = [0.22, 1, 0.36, 1];

function parseMaxSize(raw) {
    if (!raw) return null;
    const match = String(raw)
        .trim()
        .match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i);
    if (!match) return null;
    const value = parseFloat(match[1]);
    const unit = (match[2] || 'b').toLowerCase();
    const mult = { b: 1, kb: 1024, mb: 1024 * 1024, gb: 1024 * 1024 * 1024 }[unit] || 1;
    return value * mult;
}

function matchesAccept(file, acceptStr) {
    if (!acceptStr || !file) return true;
    const rules = acceptStr
        .split(',')
        .map((r) => r.trim().toLowerCase())
        .filter(Boolean);
    if (rules.length === 0) return true;

    const mime = (file.type || '').toLowerCase();
    const name = (file.name || '').toLowerCase();

    return rules.some((rule) => {
        if (rule === '*/*') return true;
        if (rule.endsWith('/*')) {
            return mime.startsWith(rule.slice(0, -1));
        }
        if (rule.startsWith('.')) {
            return name.endsWith(rule);
        }
        return mime === rule;
    });
}

function getCsrfToken() {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function resetInlineTransform(el) {
    if (!el) return;
    el.style.opacity = '';
    el.style.transform = '';
}

class AvatarUploadComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.avatar-upload';
    static EVENT_PREFIX = 'lazy-avatar-upload-';

    constructor(element) {
        super(element);
        this.input = element.querySelector('[data-lazy-avatar-input]');
        this.hiddenInput = element.querySelector('[data-lazy-avatar-hidden]');
        this.removeInput = element.querySelector('[data-lazy-avatar-remove-input]');
        this.img = element.querySelector('[data-lazy-avatar-img]');
        this.fallback = element.querySelector('[data-lazy-avatar-fallback]');
        this.hoverOverlay = element.querySelector('[data-lazy-avatar-hover]');
        this.progressWrap = element.querySelector('[data-lazy-avatar-progress]');
        this.progressSvg = element.querySelector('[data-lazy-avatar-progress-svg]');
        this.progressRing = element.querySelector('[data-lazy-avatar-ring]');
        this.progressPercent = element.querySelector('[data-lazy-avatar-percent]');
        this.actionBtn = element.querySelector('[data-lazy-avatar-action-btn]');
        this.uploadIcon = element.querySelector('[data-lazy-avatar-upload-icon]');
        this.btnSpinner = element.querySelector('[data-lazy-avatar-btn-spinner]');
        this.uploadText = element.querySelector('[data-lazy-avatar-upload-text]');
        this.removeBtn = element.querySelector('[data-lazy-avatar-remove]');
        this.errorWrap = element.querySelector('[data-lazy-avatar-error]');
        this.errorText = element.querySelector('[data-lazy-avatar-error-text]');
        this.hintEl = element.querySelector('[data-lazy-avatar-hint]');
        this.frameTrigger = element.querySelector('button[data-lazy-avatar-trigger]');

        this.accept = element.dataset.accept || '';
        this.maxSizeRaw = element.dataset.maxSize || '';
        this.maxSizeBytes = parseMaxSize(this.maxSizeRaw);
        this.presignUrl = element.dataset.presignUrl || '';
        this.wireModel = element.dataset.wireModel || '';
        this.disabled = element.hasAttribute('data-disabled');
        this.uploadLabelEmpty = element.dataset.uploadLabelEmpty || 'Upload';
        this.uploadLabelFilled = element.dataset.uploadLabelFilled || 'Change';
        this.uploadLabelLoading = element.dataset.uploadLabelLoading || 'Uploading...';

        this.currentUrl = element.dataset.initialSrc || '';
        this.objectUrl = null;
        this.activeXhr = null;
        this.activeAbort = null;
        this.livewireUploadedName = null;
        this.isUploading = false;
        this.animations = new Map();

        this.bindInputEvents();
    }

    runAnim(key, el, keyframes, options, onComplete = null) {
        if (!el) return;
        this.animations.get(key)?.stop?.();
        if (prefersReducedMotion()) {
            onComplete?.();
            return;
        }
        const ctrl = animate(el, keyframes, options);
        this.animations.set(key, ctrl);
        ctrl.then(() => {
            if (this.animations.get(key) === ctrl) {
                this.animations.delete(key);
            }
            resetInlineTransform(el);
            onComplete?.();
        }).catch(() => {
            if (this.animations.get(key) === ctrl) {
                this.animations.delete(key);
            }
        });
    }

    stopAllAnims() {
        this.animations.forEach((ctrl) => ctrl?.stop?.());
        this.animations.clear();
    }

    bindInputEvents() {
        if (!this.input) return;

        this.input.addEventListener('change', () => {
            this.clearFrameInteractionState();
            const file = this.input.files?.[0];
            if (file) {
                this.handleFile(file, false);
            }
        });

        this.input.addEventListener('cancel', () => {
            this.clearFrameInteractionState();
        });

        if (this.frameTrigger && !this.disabled) {
            const setHovered = (hovered) => {
                if (hovered && !this.isUploading) {
                    this.frameTrigger.setAttribute('data-hovered', 'true');
                } else {
                    this.frameTrigger.removeAttribute('data-hovered');
                }
            };

            this.frameTrigger.addEventListener('pointerenter', (e) => {
                if (e.pointerType !== 'touch') {
                    setHovered(true);
                }
            });

            this.frameTrigger.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'touch' && !this.frameTrigger.hasAttribute('data-hovered')) {
                    setHovered(true);
                }
            });

            this.frameTrigger.addEventListener('pointerleave', () => {
                setHovered(false);
            });

            const setDragActive = (active) => {
                if (active) {
                    this.frameTrigger.setAttribute('data-dragging', 'true');
                } else {
                    this.frameTrigger.removeAttribute('data-dragging');
                }
            };

            this.frameTrigger.addEventListener('dragenter', (e) => {
                e.preventDefault();
                setDragActive(true);
            });

            this.frameTrigger.addEventListener('dragover', (e) => {
                e.preventDefault();
                setDragActive(true);
            });

            this.frameTrigger.addEventListener('dragleave', (e) => {
                if (!this.frameTrigger.contains(e.relatedTarget)) {
                    setDragActive(false);
                }
            });

            this.frameTrigger.addEventListener('drop', (e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) {
                    this.handleFile(file, true);
                }
            });
        }
    }

    clearFrameInteractionState() {
        if (!this.frameTrigger) return;
        this.frameTrigger.removeAttribute('data-hovered');
        this.frameTrigger.removeAttribute('data-dragging');
        if (document.activeElement === this.frameTrigger) {
            this.frameTrigger.blur();
        }
    }

    findLivewireComponent() {
        const wireEl = this.element.closest('[wire\\:id]');
        if (!wireEl || typeof window.Livewire === 'undefined') return null;
        const id = wireEl.getAttribute('wire:id');
        return id ? window.Livewire.find(id) : null;
    }

    revokeObjectUrl() {
        if (this.objectUrl) {
            URL.revokeObjectURL(this.objectUrl);
            this.objectUrl = null;
        }
    }

    abortInFlight() {
        if (this.activeAbort) {
            this.activeAbort();
            this.activeAbort = null;
        }
        if (this.activeXhr) {
            this.activeXhr.abort();
            this.activeXhr = null;
        }
        this.setUploading(false, 0);
    }

    setError(message, shouldShake = true) {
        const hasError = Boolean(message);
        if (this.errorText) {
            this.errorText.textContent = message || '';
        }

        if (hasError) {
            this.element.setAttribute('data-invalid', '');
            if (this.hintEl) this.hintEl.hidden = true;

            if (this.errorWrap) {
                const wasHidden = this.errorWrap.hidden;
                this.errorWrap.hidden = false;
                if (wasHidden || shouldShake) {
                    this.runAnim(
                        'error',
                        this.errorWrap,
                        { opacity: [0, 1], y: [-4, 0] },
                        { duration: 0.2, ease: EASE_OUT },
                    );
                }
            }

            if (shouldShake && this.frameTrigger) {
                this.runAnim(
                    'shake',
                    this.frameTrigger,
                    { x: [0, -5, 5, -3, 3, 0] },
                    { duration: 0.3, ease: 'easeInOut' },
                );
            }
        } else {
            this.element.removeAttribute('data-invalid');
            if (this.errorWrap && !this.errorWrap.hidden) {
                this.runAnim(
                    'error',
                    this.errorWrap,
                    { opacity: [1, 0], y: [0, -3] },
                    { duration: 0.14, ease: EASE_OUT },
                    () => {
                        if (this.errorWrap) this.errorWrap.hidden = true;
                        if (this.hintEl) this.hintEl.hidden = false;
                    },
                );
            } else {
                if (this.errorWrap) this.errorWrap.hidden = true;
                if (this.hintEl) this.hintEl.hidden = false;
            }
        }
    }

    setUploading(uploading, percent = null, pulseSuccess = false) {
        const wasUploading = this.isUploading;
        this.isUploading = uploading;

        if (uploading) {
            this.clearFrameInteractionState();
            this.element.setAttribute('data-uploading', 'true');
        } else {
            this.clearFrameInteractionState();
            this.element.removeAttribute('data-uploading');
        }

        if (this.frameTrigger) {
            this.frameTrigger.setAttribute('aria-busy', uploading ? 'true' : 'false');
        }
        if (this.actionBtn) {
            this.actionBtn.disabled = uploading || this.disabled;
            this.actionBtn.setAttribute('aria-busy', uploading ? 'true' : 'false');
        }
        if (this.uploadIcon) {
            this.uploadIcon.hidden = uploading;
        }
        if (this.btnSpinner) {
            this.btnSpinner.hidden = !uploading;
        }
        if (this.uploadText) {
            this.uploadText.textContent = uploading
                ? this.uploadLabelLoading
                : this.currentUrl
                  ? this.uploadLabelFilled
                  : this.uploadLabelEmpty;
        }
        if (this.hoverOverlay) {
            this.hoverOverlay.classList.toggle('hidden', uploading);
        }
        if (this.removeBtn) {
            this.removeBtn.disabled = uploading || this.disabled;
        }

        this.updateProgress(percent);

        if (this.progressWrap) {
            if (uploading && !wasUploading) {
                this.progressWrap.hidden = false;
                this.runAnim(
                    'progress',
                    this.progressWrap,
                    { opacity: [0, 1] },
                    { duration: 0.18, ease: EASE_OUT },
                );
            } else if (!uploading && wasUploading) {
                this.runAnim(
                    'progress',
                    this.progressWrap,
                    { opacity: [1, 0] },
                    { duration: 0.18, ease: EASE_OUT },
                    () => {
                        if (this.progressWrap && !this.isUploading) {
                            this.progressWrap.hidden = true;
                        }
                    },
                );
            } else if (!uploading) {
                this.progressWrap.hidden = true;
            }
        }

        if (pulseSuccess && this.frameTrigger) {
            this.runAnim(
                'pulse',
                this.frameTrigger,
                { scale: [1, 1.05, 1] },
                { duration: 0.32, ease: EASE_OUT },
            );
        }
    }

    updateProgress(percent) {
        const isIndeterminate = percent === null || percent === undefined || percent <= 0 || percent >= 100;

        if (this.progressSvg) {
            if (isIndeterminate) {
                this.progressSvg.setAttribute('data-indeterminate', 'true');
            } else {
                this.progressSvg.removeAttribute('data-indeterminate');
            }
        }

        if (this.progressRing) {
            if (isIndeterminate) {
                this.progressRing.style.strokeDashoffset = `${(RING_CIRCUMFERENCE * 0.72).toFixed(2)}`;
            } else {
                const clamped = Math.max(1, Math.min(99, Math.round(percent)));
                const offset = RING_CIRCUMFERENCE * (1 - clamped / 100);
                this.progressRing.style.strokeDashoffset = `${offset.toFixed(2)}`;
            }
        }

        if (this.progressPercent) {
            this.progressPercent.textContent = isIndeterminate ? '' : `${Math.max(1, Math.min(99, Math.round(percent)))}%`;
        }
    }

    toggleRemoveButton(show, animateTransition = true) {
        if (!this.removeBtn) return;
        const isCompact = this.removeBtn.hasAttribute('data-compact-remove');
        const wasHidden = this.removeBtn.hidden;

        if (show) {
            this.removeBtn.hidden = false;
            if (wasHidden && animateTransition) {
                this.runAnim(
                    'remove-btn',
                    this.removeBtn,
                    isCompact
                        ? { opacity: [0, 1], scale: [0.55, 1] }
                        : { opacity: [0, 1], x: [-6, 0], scale: [0.94, 1] },
                    SPRING_POP,
                );
            }
        } else if (!wasHidden) {
            if (animateTransition && !prefersReducedMotion()) {
                this.runAnim(
                    'remove-btn',
                    this.removeBtn,
                    isCompact
                        ? { opacity: [1, 0], scale: [1, 0.55] }
                        : { opacity: [1, 0], x: [0, -6], scale: [1, 0.94] },
                    { duration: 0.15, ease: EASE_OUT },
                    () => {
                        if (this.removeBtn && !this.currentUrl) {
                            this.removeBtn.hidden = true;
                        }
                    },
                );
            } else {
                this.removeBtn.hidden = true;
            }
        }
    }

    applyPreview(url, animateTransition = true) {
        const hasUrl = Boolean(url);

        if (hasUrl) {
            if (this.fallback) {
                this.fallback.hidden = true;
            }
            if (this.img) {
                this.img.src = url;
                this.img.hidden = false;
                if (animateTransition) {
                    this.runAnim(
                        'media',
                        this.img,
                        { opacity: [0, 1], scale: [0.9, 1] },
                        SPRING_POP,
                    );
                }
            }
        } else {
            const revealFallback = () => {
                if (this.img) {
                    this.img.removeAttribute('src');
                    this.img.hidden = true;
                }
                if (this.fallback) {
                    this.fallback.hidden = false;
                    if (animateTransition) {
                        this.runAnim(
                            'media',
                            this.fallback,
                            { opacity: [0, 1], scale: [0.85, 1] },
                            SPRING_POP,
                        );
                    }
                }
            };

            if (this.img && !this.img.hidden && animateTransition && !prefersReducedMotion()) {
                this.runAnim(
                    'media',
                    this.img,
                    { opacity: [1, 0], scale: [1, 0.9] },
                    { duration: 0.14, ease: EASE_OUT },
                    revealFallback,
                );
            } else {
                revealFallback();
            }
        }

        this.toggleRemoveButton(hasUrl, animateTransition);

        if (this.uploadText) {
            this.uploadText.textContent = hasUrl ? this.uploadLabelFilled : this.uploadLabelEmpty;
        }
        if (this.frameTrigger) {
            const label = hasUrl ? this.uploadLabelFilled : this.uploadLabelEmpty;
            this.frameTrigger.setAttribute('aria-label', `${label} avatar`);
        }
    }

    validateFile(file) {
        if (!matchesAccept(file, this.accept)) {
            return `Unsupported file type. Allowed: ${this.accept}.`;
        }
        if (this.maxSizeBytes !== null && file.size > this.maxSizeBytes) {
            return `File is too large. Maximum size is ${this.maxSizeRaw}.`;
        }
        return null;
    }

    syncHiddenValue(val) {
        if (!this.hiddenInput) return;
        this.hiddenInput.value = val || '';
        this.hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
        this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    handleFile(file, fromDrop = false) {
        if (this.disabled) return;

        const validationError = this.validateFile(file);
        if (validationError) {
            if (this.input) this.input.value = '';
            this.setError(validationError, true);
            this.emit('lazy-avatar-upload-error', { message: validationError, file });
            return;
        }

        this.setError(null, false);
        this.abortInFlight();

        const previousUrl = this.currentUrl;
        this.revokeObjectUrl();
        this.objectUrl = URL.createObjectURL(file);
        this.currentUrl = this.objectUrl;
        this.applyPreview(this.objectUrl, true);

        // Mode 1: Direct S3 / R2 Presigned PUT
        if (this.presignUrl) {
            if (this.input) this.input.value = '';
            this.uploadPresigned(file, previousUrl);
            return;
        }

        // Mode 2: Livewire wire:model
        if (this.wireModel) {
            if (this.input) this.input.value = '';
            const lw = this.findLivewireComponent();
            if (lw) {
                this.uploadLivewire(lw, file, previousUrl);
                return;
            }
        }

        // Mode 3: Standard Laravel Form
        if (fromDrop && this.input && typeof DataTransfer !== 'undefined') {
            try {
                const dt = new DataTransfer();
                dt.items.add(file);
                this.input.files = dt.files;
            } catch {
                // Ignore if browser restricts programmatic FileList assignment
            }
        }

        if (this.removeInput) {
            this.removeInput.value = '0';
        }
        this.emit('lazy-avatar-upload-change', { file, url: this.currentUrl, mode: 'standard' });
    }

    uploadPresigned(file, previousUrl) {
        let aborted = false;
        const controller = new AbortController();
        this.activeAbort = () => {
            aborted = true;
            controller.abort();
        };

        this.setUploading(true, null);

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
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) throw new Error(`Presign failed (${res.status})`);
                return res.json();
            })
            .then((data) => {
                if (aborted) return;
                if (!data?.url) throw new Error('Presign response is missing the "url" field.');

                const xhr = new XMLHttpRequest();
                this.activeXhr = xhr;
                xhr.open('PUT', data.url, true);
                xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

                if (data.headers && typeof data.headers === 'object') {
                    Object.entries(data.headers).forEach(([k, v]) => {
                        xhr.setRequestHeader(k, String(v));
                    });
                }

                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable && e.total > 0) {
                        this.updateProgress((e.loaded / e.total) * 100);
                    }
                });

                xhr.addEventListener('load', () => {
                    this.activeXhr = null;
                    this.activeAbort = null;
                    if (aborted) return;

                    if (xhr.status >= 200 && xhr.status < 300) {
                        const key = data.key || data.public_url || data.url;
                        const resolvedPreview = data.public_url || this.objectUrl;
                        this.currentUrl = resolvedPreview;
                        this.syncHiddenValue(key);
                        this.setUploading(false, 100, true);
                        this.emit('lazy-avatar-upload-uploaded', { key, url: resolvedPreview, file });
                        this.emit('lazy-avatar-upload-change', { file, url: resolvedPreview, key, mode: 'presign' });
                    } else {
                        this.handleUploadFailure(`Upload failed (${xhr.status})`, previousUrl, file);
                    }
                });

                xhr.addEventListener('error', () => {
                    this.activeXhr = null;
                    this.activeAbort = null;
                    if (!aborted) {
                        this.handleUploadFailure('Connection lost during upload.', previousUrl, file);
                    }
                });

                xhr.send(file);
            })
            .catch((err) => {
                this.activeAbort = null;
                if (!aborted) {
                    this.handleUploadFailure(err?.message || 'Upload failed.', previousUrl, file);
                }
            });
    }

    uploadLivewire(lw, file, previousUrl) {
        let aborted = false;
        this.activeAbort = () => {
            aborted = true;
        };

        this.setUploading(true, null);

        lw.upload(
            this.wireModel,
            file,
            (uploadedFilename) => {
                this.activeAbort = null;
                if (aborted) return;
                this.livewireUploadedName = uploadedFilename;
                this.currentUrl = this.objectUrl;
                this.setUploading(false, 100, true);
                this.emit('lazy-avatar-upload-uploaded', { key: uploadedFilename, url: this.currentUrl, file });
                this.emit('lazy-avatar-upload-change', { file, url: this.currentUrl, key: uploadedFilename, mode: 'livewire' });
            },
            () => {
                this.activeAbort = null;
                if (!aborted) {
                    this.handleUploadFailure('Livewire upload failed.', previousUrl, file);
                }
            },
            (event) => {
                if (!aborted) {
                    this.updateProgress(event.detail?.progress ?? 0);
                }
            },
        );
    }

    handleUploadFailure(message, previousUrl, file) {
        this.revokeObjectUrl();
        this.currentUrl = previousUrl;
        this.applyPreview(previousUrl, true);
        this.setUploading(false, 0, false);
        this.setError(message, true);
        this.emit('lazy-avatar-upload-error', { message, file });
    }

    open() {
        if (this.disabled || this.isUploading || !this.input) return;
        this.clearFrameInteractionState();
        this.input.click();
    }

    clear() {
        if (this.disabled) return;
        const previousValue = this.hiddenInput?.value || this.currentUrl || null;

        this.abortInFlight();
        this.setError(null, false);
        this.revokeObjectUrl();

        if (this.input) {
            this.input.value = '';
        }

        if (this.presignUrl) {
            this.syncHiddenValue('');
        } else if (this.wireModel) {
            const lw = this.findLivewireComponent();
            if (lw) {
                if (this.livewireUploadedName) {
                    lw.removeUpload(this.wireModel, this.livewireUploadedName);
                    this.livewireUploadedName = null;
                } else {
                    lw.set(this.wireModel, null);
                }
            }
        } else if (this.removeInput) {
            this.removeInput.value = '1';
        }

        this.currentUrl = '';
        this.applyPreview('', true);
        this.emit('lazy-avatar-upload-remove', { previousValue });
        this.emit('lazy-avatar-upload-change', { file: null, url: null, mode: this.presignUrl ? 'presign' : this.wireModel ? 'livewire' : 'standard' });
    }

    setUrl(url) {
        this.abortInFlight();
        this.setError(null, false);
        this.revokeObjectUrl();
        this.currentUrl = url || '';
        this.applyPreview(this.currentUrl, true);
        if (this.presignUrl) {
            this.syncHiddenValue(this.currentUrl);
        }
        if (this.removeInput) {
            this.removeInput.value = this.currentUrl ? '0' : '1';
        }
    }

    dispose() {
        this.stopAllAnims();
        this.abortInFlight();
        this.revokeObjectUrl();
        super.dispose();
    }
}

function resolveAvatarUpload(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-avatar-upload]') ?? (el.hasAttribute?.('data-lazy-avatar-upload') ? el : null);
    return root ? AvatarUploadComponent.getOrCreateInstance(root) : null;
}

LazyUI.on('click', '[data-lazy-avatar-trigger]', (btn) => {
    const instance = resolveAvatarUpload(btn);
    instance?.open();
});

LazyUI.on('click', '[data-lazy-avatar-remove]', (btn) => {
    const instance = resolveAvatarUpload(btn);
    instance?.clear();
});

export const LazyAvatarUpload = {
    get(target) {
        return resolveAvatarUpload(target);
    },
};

window.LazyAvatarUpload = LazyAvatarUpload;

function initAllAvatarUploads() {
    document.querySelectorAll('[data-lazy-avatar-upload]').forEach((el) => {
        AvatarUploadComponent.getOrCreateInstance(el);
    });
}

LazyUI.onNavigate(() => {
    document.querySelectorAll('[data-lazy-avatar-upload]').forEach((el) => {
        const instance = AvatarUploadComponent.getInstance(el);
        instance?.dispose();
    });
});

document.addEventListener('livewire:navigated', initAllAvatarUploads);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllAvatarUploads);
} else {
    initAllAvatarUploads();
}

export default AvatarUploadComponent;
